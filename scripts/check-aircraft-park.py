"""Check the airborne and rolling Park interlock with keyboard, gamepad and touch."""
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

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        assert button(name).is_visible(), name
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def advance(n=4, draw=False):
        page.evaluate("a=>advanceGraphics(a)", [n, 80, draw])

    def pad(index, value):
        page.evaluate("""([i,v])=>navigator.getGamepads()[0].buttons[i]={pressed:v>0,value:v}""",
                      [index, value])
        advance()

    def press_b():
        pad(1, 1)
        pad(1, 0)

    def keyboard():
        page.evaluate("document.activeElement.blur()")
        page.keyboard.press("b")
        advance()

    def panel():
        tap("Flight menu")
        tap("Full panel")
        advance()
        return button("Park" if jet else "Parking brake")

    def reading(label):
        return page.locator(f'.hud-tape span[aria-label="{label}"]').evaluate("e=>parseInt(e.textContent)")

    def blocked():
        assert page.locator(".flight-stick").get_attribute("data-controller") == "active"
        assert not button("Park").count() and not button("Release park").count()
        park = panel()
        assert park.is_disabled() and park.get_attribute("aria-pressed") == "false"
        keyboard()
        assert park.get_attribute("aria-pressed") == "false", "keyboard latched Park"
        press_b()
        assert park.get_attribute("aria-pressed") == "false", "gamepad latched Park"
        tap("Flight view")
        advance()

    tap("Fly manually" if jet else "Runway")
    page.evaluate("stepFrame()")
    if not jet:
        tap("Start engine")
        advance(20)
    tap("Flight menu")
    tap("Flight control settings")
    tap("Connect gamepad")
    tap("Done")
    advance()
    assert button("Release park").is_visible()
    press_b()
    assert button("Park").is_visible()
    keyboard()
    tap("Release park")
    # Confirm the controller is actually polling after a view change.
    park = panel()
    assert park.is_enabled() and park.get_attribute("aria-pressed") == "false"
    press_b()
    assert park.get_attribute("aria-pressed") == "true"
    park.tap()
    advance()
    assert park.get_attribute("aria-pressed") == "false"
    tap("Flight view")
    advance()
    page.locator(".hud-power input").press("End")
    for _ in range(12):
        advance(12)
        if reading("Airspeed") > 9:
            break
    speed = reading("Airspeed")
    assert 9 < speed < 50 and reading("Altitude") == 0, speed
    blocked()
    print(mode, "blocked Park on ground roll at", speed, "kt", flush=True)
    tap("Flight menu")
    tap("City" if jet else "Fly city")
    advance()
    height = reading("Altitude")
    assert height > 50, height
    blocked()
    pad(0, .72)
    brake = page.locator(".toe-brake")
    pressure = int(brake.get_attribute("aria-valuenow"))
    assert 60 < pressure <= 72, pressure
    print(mode, "blocked Park at", height, "ft and retained", pressure, "% wheel brake", flush=True)
    for w, h in flight["SIZES"] if args.capture else [(400, 320)]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        advance(1, bool(args.capture))
        assert int(brake.get_attribute("aria-valuenow")) == pressure
        sight = page.evaluate(flight["SIGHT"], [0]*4)
        assert not sight["errors"] and not sight["horizon"], sight
        if args.capture:
            page.screenshot(path=args.capture / f"{mode}-park-{w}x{h}.png")
    pad(0, 0)
    assert int(brake.get_attribute("aria-valuenow")) == 0
    if jet:
        tap("Flight menu")
        tap("Final")
        keyboard()
        assert button("Take controls").is_visible()
        print("Invalid Park key kept the guided approach engaged", flush=True)
    tap("Flight menu")
    tap("Runway" if jet else "Reset flight")
    advance()
    park = panel()
    assert park.is_enabled() and park.get_attribute("aria-pressed") == "true"
    keyboard()
    assert park.get_attribute("aria-pressed") == "false"
    park.tap()
    advance()
    assert park.get_attribute("aria-pressed") == "true"
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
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
