"""Keep an active pedal under its original finger or key through focus changes."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args):
    road = args.mode == "road"
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + """
        window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
    """)
    route = "?city&vehicle=integra" if road else args.mode+".html"
    page.goto(f"http://127.0.0.1:{args.port}/{route}")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def advance(render=False):
        page.evaluate("args=>advanceGraphics(args)", [12, 50, render])

    def brake_level(render=False):
        advance(render)
        value = int(brake.get_attribute("aria-valuenow"))
        if road:
            assert page.evaluate("car.brake") == value
        return value

    def ignition():
        advance()
        return page.evaluate("[car.running,car.throttleTarget]")

    def hold():
        rect = brake.bounding_box()
        x = rect["x"] + (rect["width"]/2 if road else rect["width"]-5)
        y = rect["y"] + (5 if road else rect["height"]/2)
        assert brake.evaluate("(e,[x,y])=>e.contains(document.elementFromPoint(x,y))", [x,y])
        cdp.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":[{"id":1,"x":x,"y":y}]})
        assert brake_level() == 100

    def release():
        cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
        assert brake_level() == 0

    if not road:
        tap("Runway" if args.mode == "aircraft" else "Fly manually")
    brake = page.locator(".road-pedal.brake" if road else ".toe-brake")
    brake.wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    advance()
    keys = page.keyboard
    if road:
        tap("Select Neutral")
        gas = page.locator(".road-pedal.throttle")
        gas.focus()
        keys.down("End")
        assert ignition() == [True, 100]
        tap("Stop engine")
        assert ignition() == [False, 0]
        assert gas.evaluate("e=>e===document.activeElement")
        keys.down("End")
        after = ignition()
        print("Engine and throttle after repeating End", after, flush=True)
        assert after == ([True, 100] if args.baseline else [False, 0])
        keys.up("End")
        if not args.baseline:
            keys.down("ArrowUp")
            assert ignition() == [True, 5]
            keys.down("ArrowUp")
            assert ignition() == [True, 10]
            keys.up("ArrowUp")
            assert ignition() == [True, 0]
        tap("Stop engine")
        assert ignition() == [False, 0]

    for w,h in [(400,320)] if args.baseline else flight["SIZES"]:
        page.set_viewport_size({"width":w, "height":h})
        page.evaluate("settle()")
        brake.focus()
        hold()
        keys.press("ArrowLeft")
        arrow = brake_level()
        release()
        brake.focus()
        hold()
        keys.press("Tab")
        assert brake.evaluate("e=>e!==document.activeElement")
        tab = brake_level(bool(args.capture))
        if args.capture:
            page.screenshot(path=args.capture/f"{args.mode}-{w}x{h}.png")
        release()
        print(args.mode, w, h, "brake held through arrow and Tab", arrow, tab, flush=True)
        assert (arrow, tab) == ((0,0) if args.baseline else (100,100))
        if args.baseline:
            break
        # A touch takes over from a held key. Moving focus with only a
        # key held releases the pedal until a fresh key press.
        brake.focus()
        keys.down("ArrowRight")
        assert brake_level() == 5
        hold()
        keys.up("ArrowRight")
        assert brake_level() == 100
        release()
        brake.focus()
        keys.down("End")
        assert brake_level() == 100
        keys.press("Tab")
        assert brake_level() == 0
        brake.focus()
        keys.down("End")
        assert brake_level() == 0
        keys.up("End")
        keys.down("End")
        assert brake_level() == 100
        keys.up("End")
        assert brake_level() == 0
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--mode", choices=["road","aircraft","jet"], required=True)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
