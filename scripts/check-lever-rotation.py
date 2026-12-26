"""Keep a native flight slider at the pilot's last setting when the screen rotates."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

rotation = runpy.run_path(str(Path(__file__).with_name("check-touch-rotation.py")))
flight = rotation["flight"]


def check(browser, args, mode):
    jet = mode == "jet"
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] +
                         (flight["layout"]["FULL_PANEL"] if args.hangar else ""))
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")

    def touch(event, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+event, "touchPoints": list(points)})
        page.evaluate("settle()")

    def point(slider, fraction):
        box = slider.bounding_box()
        return {"x": box["x"]+box["width"]*fraction, "y": box["y"]+box["height"]/2, "id": 1}

    power = "Thrust" if jet else "Throttle"
    levels = [power]
    if args.hangar:
        if not jet and not args.baseline:
            levels.extend(["Mixture", "Pitch trim"])
    else:
        tap("Fly manually" if jet else "Runway")
        page.locator(".flight-stick").wait_for()
        page.evaluate("stepFrame()")

    for name in levels:
        if name == "Mixture":
            tap("Controls")
        slider = page.get_by_role("slider", name=name, exact=True)

        def value():
            return float(slider.input_value())

        resize(400, 320)
        for w, h in (rotation["TURNS"][:1] if args.hangar or args.baseline else rotation["TURNS"]):
            start = point(slider, .35)
            touch("Start", start)
            touch("Move", dict(start, x=start["x"]+18))
            held = value()
            assert -6 < held < 6 if name == "Pitch trim" else 20 < held < 90, (name, held)
            resize(w, h)
            rotated = value()
            touch("Move", dict(start, x=start["x"]+21))
            moved = value()
            touch("End")
            print(mode, name, w, h, "before, rotated, moved, released", held, rotated, moved, value())
            if args.baseline:
                assert held != value()
                break
            assert held == rotated == moved == value()
            if args.capture:
                page.evaluate("advanceGraphics([5,50,true])")
                page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
            # A fresh gesture and the keyboard must still operate the same control.
            touch("Start", point(slider, .08))
            touch("End")
            low = value()
            assert low < held
            slider.focus()
            page.keyboard.press("ArrowRight")
            assert value() == low + (.25 if name == "Pitch trim" else 1)
            if args.hangar:
                resize(400, 320)
                assert slider.evaluate("e=>document.activeElement===e")
            slider.blur()
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--mode", choices=["aircraft", "jet"])
    cli.add_argument("--hangar", action="store_true")
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["aircraft", "jet"]:
                check(browser, args, mode)
        finally:
            browser.close()
