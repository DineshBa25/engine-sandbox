"""Check slider keyboard input and autopilot with production flight bindings."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]


def check_pedals(page, args, jet, button, advance):
    flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
    name = "jet" if jet else "aircraft"
    fine = [34, 34] if jet else [30, 24]
    brake, rudder = page.locator(".toe-brake"), page.locator(".rudder-pedal")

    def readings():
        return [int(p.get_attribute("aria-valuenow")) for p in (brake, rudder)]

    def tap(label):
        button(label).tap()
        page.evaluate("settle()")

    tap("Fly manually" if jet else "Runway")
    page.evaluate("stepFrame()")
    tap("Camera views")
    tap("Cockpit")
    for full in (False, True):
        if full:
            tap("Flight menu")
            tap("Full panel")
        for key in ["Shift", "x", "e", "d"]:
            page.keyboard.down(key)
        advance(10)
        print(name, "full" if full else "compact", "fine brake and right rudder", readings(), flush=True)
        if args.baseline:
            assert readings() == [0, 0]
            return
        assert readings() == fine
        assert rudder.inner_text().strip() == f"R {fine[1]}%"
        if not full and args.capture:
            for w, h in flight["SIZES"]:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                advance(2, True)
                assert readings() == fine
                area = page.evaluate(flight["SIGHT"], [0]*4)
                assert not area["errors"] and not area["horizon"], area
                page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
        page.keyboard.up("Shift")
        advance(10)
        assert readings() == [100, 100], readings()
        # Focused slider steps start at their own setting while a key
        # independently requests maximum braking.
        brake.focus()
        page.keyboard.down("ArrowRight")
        advance(2)
        assert readings()[0] == 100
        for key in ["x", "e", "d"]:
            page.keyboard.up(key)
        advance(6)
        assert readings() == [5, 0], readings()
        page.keyboard.up("ArrowRight")
        brake.blur()
        advance(2)
        assert readings() == [0, 0]
        page.keyboard.down("q")
        advance(10)
        assert readings() == [0, -100]
        assert rudder.inner_text().strip() == "L 100%"
        page.keyboard.up("q")
        advance(6)
        assert readings() == [0, 0]


def check(browser, args, jet):
    page = browser.new_page(viewport={"width": 1366, "height": 768}, is_mobile=True, has_touch=True,
                            reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(300000)
    page.add_init_script(layout["DRIVER"] + ("" if args.pedals else layout["FULL_PANEL"]) + quality["PROBE"])
    mode = "jet" if jet else "aircraft"
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    page.evaluate("""()=>{
      window.addEventListener('keydown',e=>window.handled=e.defaultPrevented);
    }""")

    def advance(n=2, render=False):
        page.evaluate("args=>advanceGraphics(args)", [n, 80, render])

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    def slider(label):
        return page.get_by_role("slider", name=label, exact=True)

    if args.pedals:
        check_pedals(page, args, jet, button, advance)
        page.close()
        assert not errors, errors[:5]
        return
    name = "Thrust" if jet else "Throttle"
    power = slider(name)
    page.keyboard.press("Space")
    hidden_pause = page.evaluate("handled")
    print(mode, "hangar captured Space", hidden_pause, flush=True)
    assert hidden_pause == (jet and args.baseline)
    for w, h in [(1366, 768)] if args.baseline else SIZES:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        power.focus()
        before = float(power.input_value())
        page.keyboard.press("ArrowUp")
        after = float(power.input_value())
        print(mode, w, h, name, before, after, flush=True)
        assert after == before + (0 if jet and args.baseline else 1)
        if args.capture:
            advance(render=True)
            page.screenshot(path=args.capture / f"{mode}-{w}x{h}.png")
        page.keyboard.press("ArrowDown")
        assert float(power.input_value()) == before
        for key, amount in [("ArrowRight", 1), ("ArrowLeft", 0)]:
            page.keyboard.press(key)
            assert float(power.input_value()) == before + amount
    if not jet:
        for label, step in [("Mixture", 1), ("Pitch trim", .25)]:
            lever = slider(label)
            lever.focus()
            before = float(lever.input_value())
            page.keyboard.press("ArrowDown")
            assert float(lever.input_value()) == before - step
            page.keyboard.press("ArrowUp")
            assert float(lever.input_value()) == before
    if jet and not args.capture:
        button("Board flight").tap()
        page.evaluate("settle()")
        page.evaluate("stepFrame()")
        advance()
        assert button("Take controls").is_visible()
        volume = slider("Volume")
        volume.focus()
        before = int(volume.input_value())
        page.keyboard.down("ArrowUp")
        advance(3)
        page.keyboard.up("ArrowUp")
        after = int(volume.input_value())
        guided = button("Take controls").is_visible()
        print("Volume", before, after, "auto flight", guided, flush=True)
        assert guided != args.baseline
        assert after == before + (0 if args.baseline else 1)
        if guided:
            # Outside the slider, a deliberate flight input still takes over.
            volume.blur()
            page.keyboard.down("ArrowUp")
            advance()
            page.keyboard.up("ArrowUp")
            assert not button("Take controls").is_visible()
            button("Runway").tap()
            page.evaluate("settle()")
            advance()
            power.focus()
            page.keyboard.press("ArrowUp")
            assert power.input_value() == "1"
            power.blur()
            page.keyboard.press("Space")
            assert button("Resume").is_visible()
            page.keyboard.press("Space")
            assert button("Pause").is_visible()
            print("Pilot override, manual thrust and in-flight pause passed", flush=True)
    page.close()
    assert not errors, errors[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--pedals", action="store_true")
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for jet in [True, False]:
                check(browser, args, jet)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
