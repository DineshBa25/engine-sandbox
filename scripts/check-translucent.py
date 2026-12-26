"""Check control backgrounds, unchanged hit targets and live multi-touch on the road and runway."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
road_layout = runpy.run_path(str(Path(__file__).with_name("check-shifter.py")))
STYLE = """selector=>{
    const el=document.querySelector(selector), rect=el.getBoundingClientRect();
    const paint=getComputedStyle(el);
    return {bounds:[rect.x,rect.y,rect.width,rect.height],opacity:paint.opacity,
            fill:paint.backgroundColor, image:paint.backgroundImage, color:paint.color};
}"""


def check(browser, args, mode):
    road = mode == "road"
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    path = "?city&vehicle=integra" if road else mode+".html"
    page.goto(f"http://127.0.0.1:{args.port}/{path}")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    if not road:
        tap("Runway" if mode == "aircraft" else "Fly manually")
    pad = page.locator(".drive-pad" if road else ".hud-inputs")
    pad.wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    key = "sim.road-controls.v1" if road else "sim.flight-controls.v1"
    selectors = ([".road-wheel", ".road-pedal.throttle", ".road-pedal.brake"] if road else
                 [".flight-stick", ".hud-power .sim-slider", ".toe-brake", ".rudder-pedal"])

    def adjust(reset=False):
        if not road:
            tap("Flight menu")
        tap("Driving controls" if road else "Flight control settings")
        option = page.get_by_role("checkbox", name="Translucent controls", exact=True)
        assert option.is_checked() == reset
        if reset:
            tap("Reset defaults")
        else:
            option.tap()
        assert option.is_checked() != reset
        tap("Done")
        assert pad.get_attribute("data-translucent") == str(not reset).lower()
        assert page.evaluate("key=>JSON.parse(localStorage.getItem(key)).translucent", key) != reset

    def paint():
        return [page.evaluate(STYLE, selector) for selector in selectors]

    def touch(action, points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+action, "touchPoints": points})
        page.evaluate("settle()")
        page.evaluate("advanceGraphics([6,50,false])")

    def contact(selector, i, x, y):
        b = page.locator(selector).bounding_box()
        return {"id": i, "x": b["x"]+x*b["width"], "y": b["y"]+y*b["height"]}

    assert pad.get_attribute("data-translucent") == "false"
    original = paint()
    if args.capture:
        page.evaluate("advanceGraphics([3,50,true])")
        page.screenshot(path=args.capture/f"default-{mode}-400x320.png")
    adjust()
    enabled = paint()
    for before, after in zip(original, enabled):
        assert before["bounds"] == after["bounds"], (before, after)
        assert before["color"] == after["color"] and after["opacity"] == "1"
        assert "4, 17, 30, 0.5" in after["fill"] and before["fill"] != after["fill"], after
    print(mode, "unchanged target bounds", [(s["fill"], s["image"][:20]) for s in original], [s["fill"] for s in enabled])
    for w, h in flight["SIZES"]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        page.evaluate("v=>advanceGraphics([5,50,v])", bool(args.capture))
        view = page.evaluate(road_layout["MEASURE"]) if road else page.evaluate(flight["SIGHT"], [0]*4)
        assert not view["errors"] and not view.get("horizon"), (w, h, view)
        for style in paint():
            assert "4, 17, 30, 0.5" in style["fill"] and style["opacity"] == "1", (mode, w, h, style)
        if args.capture:
            page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
        wheel = contact(selectors[0], 1, .8, .67)
        if road:
            points = [wheel, contact(".road-pedal.brake", 2, .5, .12)]
            other = ".road-wheel"
        else:
            points = [wheel, contact(".toe-brake", 2, .8, .5), contact(".rudder-pedal", 3, .8, .5)]
            other = ".rudder-pedal"
        touch("Start", points)
        assert int(page.locator(other).get_attribute("aria-valuenow")) > 30
        assert int(page.locator(selectors[2]).get_attribute("aria-valuenow")) > 40
        if not road:
            assert page.locator(".flight-stick i").evaluate("e=>parseFloat(e.style.left)>55")
        touch("End", [])
        assert page.locator(other).get_attribute("aria-valuenow") == "0"
        print(mode, w, h, "held and released")
    page.set_viewport_size({"width": 400, "height": 320})
    page.evaluate("settle()")
    if road:
        tap("Driving controls")
        page.get_by_role("checkbox", name="One-thumb driving", exact=True).tap()
        tap("Done")
        stick = page.evaluate(STYLE, ".road-stick")
        assert stick["bounds"] == original[0]["bounds"] and "4, 17, 30, 0.5" in stick["fill"], stick
        assert "radial-gradient" in stick["image"], stick
        # This stick uses the initial contact as neutral. Push it upward to accelerate.
        touch("Start", [contact(".road-stick", 1, .5, .5)])
        assert page.locator(".road-pedal.throttle").get_attribute("aria-valuenow") == "0"
        touch("Move", [contact(".road-stick", 1, .8, .14)])
        assert int(page.locator(".road-pedal.throttle").get_attribute("aria-valuenow")) > 40
        touch("End", [])
        assert page.locator(".road-pedal.throttle").get_attribute("aria-valuenow") == "0"
        print("One-thumb driving retained its markings and returned to idle")
    adjust(True)
    assert paint() == original
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--mode", choices=["road", "aircraft", "jet"])
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["road", "aircraft", "jet"]:
                check(browser, args, mode)
        finally:
            browser.close()
