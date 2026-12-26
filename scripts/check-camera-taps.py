"""Change aircraft cameras and cockpit views with a third finger while steering."""
import argparse
from math import dist
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

folder = Path(__file__).parent
flight = runpy.run_path(str(folder / "check-flight-view.py"))
chase = runpy.run_path(str(folder / "check-chase.py"))


def check(browser, args, mode):
    jet = mode == "jet"
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + chase["PROBE"])
    if args.large:
        page.add_init_script("localStorage.setItem('sim.flight-controls.v1',JSON.stringify({large:true}))")
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def frame(photo=None):
        page.evaluate("draw=>advanceGraphics([3,70,draw])", bool(photo and args.capture))
        if photo and args.capture:
            page.screenshot(path=args.capture / f"{mode}-{photo}-{w}x{h}.png")
        return page.evaluate("bearing")

    def point(selector, finger):
        box = page.locator(selector).bounding_box()
        return {"x": box["x"]+box["width"]*.82, "y": box["y"]+box["height"]*.5, "id": finger}

    def held():
        roll = page.locator(".flight-stick i").evaluate("e=>parseFloat(e.style.left)")
        rudder = int(page.locator(".rudder-pedal").get_attribute("aria-valuenow"))
        return roll, rudder

    def extra(name):
        flight["tap_while_holding"](page, cdp, points, button(name))
        roll, rudder = held()
        assert roll > 58 and rudder == yaw, (mode, name, roll, yaw, rudder)

    def choose(name):
        if compact or h <= 580:
            extra("Camera views")
        assert page.locator(".sim-cameras").is_visible(), "Camera picker did not open"
        extra(name)
        if compact or h <= 580:
            assert not page.locator(".sim-cameras").is_visible(), name

    tap("Fly manually" if jet else "Runway")
    page.evaluate("stepFrame()")
    for compact in [True, False]:
        if not compact:
            tap("Flight menu")
            tap("Full panel")
        for w, h in flight["SIZES"] if compact else [(400, 320), (1366, 768)]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            points = [point(".flight-stick", 1), point(".rudder-pedal", 2)]
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})
            page.evaluate("advanceGraphics([5,70,false])")
            roll, yaw = held()
            assert roll > 58 and yaw > 40, (roll, yaw)
            if args.baseline:
                extra("Camera views")
                opened = page.locator(".sim-cameras").is_visible()
                print(mode, "camera picker with two held inputs", opened, flush=True)
                assert not opened and not errors, errors[:3]
                page.close()
                return
            if w == 400 or not compact:
                choose("Cockpit")
                front = frame()
                choose("left" if jet else "Look left")
                side = frame("left" if compact else "panel-left")
                choose("forward" if jet else "Forward")
                restored = frame()
                assert dist(side, front) > 1 and dist(restored, front) < .01, (front, side, restored)
                if jet and w == 400:
                    choose("Cabin")
                    for seat in (["10A","24A","10F","Aisle","24F"] if args.large and compact else ["24F"]):
                        choose(seat)
                        assert page.locator('.glances [aria-pressed=true]').text_content() == seat
            choose("Nose")
            frame("nose" if compact else None)
            assert page.locator('.sim-cameras [aria-pressed=true]').text_content() == "Nose"
            if compact:
                view = page.evaluate(flight["SIGHT"], [0]*4)
                assert view["open"] >= 60 and not view["horizon"] and not view["errors"], view
            after = held()
            assert after[0] > 58 and after[1] == yaw, (mode, after)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            page.evaluate("advanceGraphics([12,50,false])")
            center = held()
            assert abs(center[0]-50) < .5 and center[1] == 0, center
            print(mode, "compact" if compact else "full", w, h, "held", after, "center", center, flush=True)
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--large", action="store_true", help="Check large cockpit directions and all seats")
    parser.add_argument("--baseline", action="store_true")
    parser.add_argument("--mode", choices=["jet", "aircraft"])
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["jet", "aircraft"]:
                check(browser, args, mode)
        finally:
            browser.close()
