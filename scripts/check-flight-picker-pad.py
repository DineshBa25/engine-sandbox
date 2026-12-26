"""Return from Choose aircraft with a simulated gamepad still deflected."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args, jet):
    mode = "jet" if jet else "aircraft"
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def step(draw=False):
        page.evaluate("v=>advanceGraphics([4,70,v])", draw)
        return (page.locator(".flight-stick").get_attribute("data-controller"),
                int(page.locator(".rudder-pedal").get_attribute("aria-valuenow")),
                int(page.locator(".hud-power input").input_value()))

    def flaps():
        tap("Flaps and trim")
        value = page.locator(".hud-adjust .step").first.text_content()
        tap("Flaps and trim")
        return value

    tap("Fly manually" if jet else "Runway")
    page.evaluate("stepFrame()")
    tap("Flight menu")
    tap("Flight control settings")
    tap("Connect gamepad")
    tap("Done")
    assert step() == ("active", 0, 0)
    original = flaps()
    page.evaluate("navigator.getGamepads()[0].buttons[7].value=.85")
    assert step()[1] > 55
    tap("Flight menu")
    tap("Aircraft")
    picker = page.get_by_role("dialog", name="Choose aircraft")
    assert picker.get_by_role("status").inner_text() == "Flight paused"
    page.evaluate("""()=>{
        const pad=navigator.getGamepads()[0];
        pad.axes[3]=-.82;
        pad.buttons[5].pressed=true;
    }""")
    # The live pads are unmounted while the selector covers the flight.
    page.evaluate("advanceGraphics([4,70,false])")
    assert picker.is_visible() and not page.locator(".flight-stick").count()
    tap("Close aircraft selector")
    if page.locator(".hud-menu").is_visible():
        tap("Flight menu")
    resumed = step()
    current = flaps()
    print(mode, "resumed", resumed, "flaps", original, current, flush=True)
    if args.baseline:
        assert resumed[0] == "active" and resumed[1] > 55 and resumed[2] > 0 and current != original
    else:
        assert resumed == ("centering", 0, 0) and current == original
        for w, h in flight["SIZES"] if args.capture else [(400, 320)]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            assert step(bool(args.capture)) == resumed
            assert page.locator(".controller-notice").inner_text().lower() == "center pad"
            sight = page.evaluate(flight["SIGHT"], [0]*4)
            assert not sight["errors"] and not sight["horizon"], sight
            if args.capture:
                page.screenshot(path=args.capture / f"{mode}-neutral-{w}x{h}.png")
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.axes[3]=pad.buttons[7].value=0;
        }""")
        assert step() == resumed
        page.evaluate("navigator.getGamepads()[0].buttons[5].pressed=false")
        assert step() == ("active", 0, 0)
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.axes[3]=-.82;
            pad.buttons[6].value=.85;
            pad.buttons[5].pressed=true;
        }""")
        fresh = step()
        assert fresh[0] == "active" and fresh[1] < -55 and fresh[2] > 0, fresh
        assert flaps() != original
        print(mode, "after neutral and fresh input", fresh, flush=True)
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for jet in [False, True]:
                check(browser, args, jet)
        finally:
            browser.close()
