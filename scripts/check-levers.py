"""Check relative flight power, mixture and trim with simultaneous yoke input."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"])
    cdp = page.context.new_cdp_session(page)
    page.goto(f"http://127.0.0.1:{args.port}/aircraft.html")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")

    def lever(name):
        return page.get_by_role("slider", name=name, exact=True)

    def contact(item, fraction, finger):
        box = item.bounding_box()
        return dict(x=box["x"]+fraction*box["width"], y=box["y"]+box["height"]/2, id=finger)

    def slide(point, distance):
        return {**point, "x": point["x"]+distance}

    def touch(event, *points, render=False):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+event, "touchPoints": list(points)})
        page.evaluate("settle()")
        page.evaluate("draw=>advanceGraphics([5,50,draw])", render)

    def native(power):
        origin = contact(power, .5, 2)
        touch("Start", origin)
        initial = int(power.input_value())
        touch("Move", slide(origin, 24))
        adjusted = int(power.input_value())
        touch("Move", slide(origin, 12))
        back = int(power.input_value())
        touch("End")
        print("native", round(power.bounding_box()["width"]), "px", initial, adjusted, back, flush=True)
        assert 47 <= initial <= 53 and adjusted > back > initial
        touch("Start", contact(power, .01, 2))
        touch("End")
        assert int(power.input_value()) == 0

    def hangar_thrust(power):
        for camera in ("Orbit", "Engine"):
            tap(camera)
            for w, h in [(400, 320), (320, 480)]:
                resize(w, h)
                before = int(power.input_value())
                grip = contact(power, .66, 1)
                touch("Start", grip)
                assert int(power.input_value()) == before, (camera, w, h, "thrust jumped", before, power.input_value())
                touch("Move", slide(grip, 24), render=bool(args.capture))
                assert int(power.input_value()) == before + 10
                if args.capture:
                    page.screenshot(path=args.capture/f"hangar-{camera.lower()}-{w}x{h}.png")
                touch("Move", grip)
                touch("End")
                assert int(power.input_value()) == before
                power.focus()
                page.keyboard.press("ArrowRight")
                assert int(power.input_value()) == before + 1
                page.keyboard.press("ArrowLeft")
                assert int(power.input_value()) == before
                print(camera, w, h, "thrust", before, before + 10, before, flush=True)
        tap("Orbit")
        resize(400, 320)
        origin = contact(power, .42, 1)
        touch("Start", origin)
        resize(320, 480)
        touch("Move", slide(origin, 24))
        touch("End")
        assert int(power.input_value()) == before
        tap("Flight control settings")
        assert option.is_checked()
        option.uncheck()
        tap("Done")
        native(power)
        tap("Flight control settings")
        option.check()
        tap("Done")

    option = page.get_by_role("checkbox", name="Fine lever control", exact=True)
    yoke = page.locator(".flight-stick")
    for jet in [False] if args.skyhawk_only else [False, True]:
        mode = "jet" if jet else "skyhawk"
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        if jet:
            hangar_thrust(lever("Thrust"))
            tap("Fly manually")
            page.evaluate("stepFrame()")
        power = lever("Thrust" if jet else "Throttle")
        if not jet:
            resize(400, 320)
            native(power)
            if args.baseline:
                break
            tap("Controls")
            assert yoke.is_visible()
            native(power)
        tap("Flight control settings")
        assert option.is_checked() == jet
        if not jet:
            option.check()
        tap("Done")
        if not jet and args.capture:
            # The unpowered Skyhawk can go idle during the unrendered input
            # steps, leaving the last requested frame with no draw calls.
            tap("Start engine")
        for i, (w, h) in enumerate(SIZES):
            resize(w, h)
            assert not page.evaluate(deck["MEASURE"]), (mode, w, h, page.evaluate(deck["MEASURE"]))
            first = contact(power, .36, 2)
            bank = contact(yoke, .8, 1)
            touch("Start", first if i % 2 else bank)
            touch("Start", bank, first)
            assert power.input_value() == "0", power.input_value()
            touch("Move", bank, slide(first, 24))
            assert power.input_value() == "10", power.input_value()
            touch("Move", bank, slide(first, 12))
            assert power.input_value() == "5", power.input_value()
            touch("Move", bank, slide(first, 48), render=bool(args.capture))
            assert power.input_value() == "20", power.input_value()
            roll = yoke.locator("i").evaluate("e=>parseFloat(e.style.left)")
            assert roll > 60
            if args.capture:
                page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
            touch("Cancel" if i%2 else "End")
            assert power.input_value() == "20"
            # Re-grip further along the track without changing power.
            new = contact(power, .81, 2)
            touch("Start", new)
            assert power.input_value() == "20"
            touch("Move", slide(new, -48))
            touch("End")
            assert power.input_value() == "0", power.input_value()
            print(mode, w, h, round(power.bounding_box()["width"]), "px, roll", round(roll),
                  "power 0 10 5 20 20 0", flush=True)
        if jet:
            tap("Rev")
            assert power.is_disabled()
            tap("Rev")
            power.focus()
            page.keyboard.press("ArrowRight")
            assert power.input_value() == "1"
            tap("Flight control settings")
            tap("Reset defaults")
            assert not option.is_checked()
            tap("Done")
            native(power)
        else:
            resize(400, 320)
            mix, trim = lever("Mixture"), lever("Pitch trim")
            a, b = contact(mix, .72, 1), contact(trim, .33, 2)
            touch("Start", a, b)
            assert [mix.input_value(), trim.input_value()] == ["100", "0"]
            touch("Move", slide(a, -24), slide(b, 15))
            assert [mix.input_value(), trim.input_value()] == ["90", "1.25"]
            touch("Move", slide(a, -48), slide(b, 18))
            touch("End")
            assert [mix.input_value(), trim.input_value()] == ["80", "1.5"]
            start = contact(power, .5, 1)
            touch("Start", start)
            resize(390, 844)
            touch("Move", slide(start, 36))
            touch("End")
            assert power.input_value() == "0"
            print("Mixture 100 90 80, trim 0 1.25 1.5, interrupted by rotation", flush=True)
            if args.skyhawk_only:
                break
            page.get_by_role("button", name="Aircraft", exact=True).tap()
            page.get_by_role("link", name="Alder Air 738").tap()
            page.wait_for_url("**/jet.html*")
    page.close()
    assert not errors, errors[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--skyhawk-only", action="store_true")
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
