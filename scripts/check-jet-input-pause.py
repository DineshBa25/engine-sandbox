"""Return to the manual 738 with the selected device and no stale commands."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
motion = runpy.run_path(str(Path(__file__).with_name("check-motion.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + motion["SENSORS"])
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    stick = page.locator(".flight-stick")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def advance(draw=False):
        page.evaluate("draw=>advanceGraphics([12,70,draw])", draw)

    def axes():
        return stick.locator("i").evaluate("e=>[parseFloat(e.style.left),parseFloat(e.style.top)]")

    def rudder():
        return int(page.locator(".rudder-pedal").get_attribute("aria-valuenow"))

    def flaps():
        tap("Flaps and trim")
        value = page.locator(".hud-adjust .step").first.text_content()
        tap("Flaps and trim")
        return value

    def interrupt(action, tilt):
        if action != "Pause":
            tap("Flight menu")
        tap(action)
        assert not stick.count()
        if tilt:
            page.evaluate("pose(15,17)")
        else:
            page.evaluate("""()=>{
                const p=navigator.getGamepads()[0];
                p.axes[3]=-.82;
                p.buttons[5].pressed=true;
            }""")
        advance()
        tap({"Open city map": "Close city map", "Guide": "Close", "Pause": "Resume"}[action])
        if page.locator(".hud-menu").is_visible():
            tap("Flight menu")
        advance()

    tap("Fly manually")
    page.evaluate("stepFrame()")
    page.evaluate("permission='granted'")
    for tilt in (False, True):
        for action in ("Open city map", "Guide", "Pause"):
            page.set_viewport_size({"width": 400, "height": 320})
            page.evaluate("settle()")
            name = "tilt" if tilt else "controller"
            active = "true" if tilt else "active"
            if stick.get_attribute("data-"+name) != active:
                tap("Flight menu")
                tap("Flight control settings")
                if tilt:
                    tap("Enable tilt")
                    page.get_by_role("slider", name="Tilt smoothing").press("Home")
                    page.evaluate("pose(0,0)")
                    tap("Recenter")
                else:
                    tap("Connect gamepad")
                tap("Done")
                advance()
            assert stick.get_attribute("data-"+name) == active
            before = flaps()
            if tilt:
                page.evaluate("pose(-13,-16)")
                advance()
                assert max(axes()) < 40
            else:
                page.evaluate("navigator.getGamepads()[0].buttons[7].value=.85")
                advance()
                assert rudder() > 55
            interrupt(action, tilt)
            state = stick.get_attribute("data-"+name)
            print(action, name, state, axes(), rudder(), flush=True)
            if args.baseline:
                assert state == ("false" if tilt else "off")
            else:
                assert state == ("true" if tilt else "centering")
                assert all(abs(v-50)<1 for v in axes())
                assert rudder() == 0 and int(page.locator(".hud-power input").input_value()) == 0
                assert flaps() == before
                if args.capture and action == "Open city map":
                    for w, h in flight["SIZES"]:
                        page.set_viewport_size({"width": w, "height": h})
                        page.evaluate("settle()")
                        advance(True)
                        assert stick.get_attribute("data-"+name) == state
                        assert all(abs(v-50)<1 for v in axes()) and rudder() == 0
                        sight = page.evaluate(flight["SIGHT"], [0]*4)
                        assert not sight["errors"] and not sight["horizon"], sight
                        page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
            if tilt:
                page.evaluate("pose(2,1)")
                advance()
                if not args.baseline:
                    assert max(axes()) < 40
            else:
                page.evaluate("""()=>{
                    const p=navigator.getGamepads()[0];
                    p.buttons[7].value=p.axes[3]=0;
                    p.buttons[5].pressed=false;
                }""")
                advance()
                if not args.baseline:
                    assert stick.get_attribute("data-controller") == "active"
                    page.evaluate("navigator.getGamepads()[0].buttons[6].value=.85")
                    advance()
                    assert rudder() < -55
                    page.evaluate("navigator.getGamepads()[0].buttons[6].value=0")
                    advance()
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
