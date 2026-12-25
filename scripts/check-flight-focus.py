"""Keep a live flight deck while clearing the flight view on touch screens."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts = Path(__file__).parent
deck = runpy.run_path(str(scripts / "check-flight-deck.py"))
quality = runpy.run_path(str(scripts / "check-quality.py"))
insets = runpy.run_path(str(scripts / "check-insets.py"))
layout = deck["layout"]
VIEWS = [(320, 480), (400, 320)] + layout["VIEWS"]
MARGINS = {(390, 844): [47, 0, 34, 0], (844, 390): [0, 47, 21, 47]}


def check(browser, port, capture):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{port}/aircraft.html?city")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def draw(name):
        if capture:
            page.evaluate("advanceGraphics([2,50,true])")
            page.screenshot(path=capture / (name+".png"))

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        margins = MARGINS.get((w,h), [0,0,0,0])
        cdp.send("Emulation.setSafeAreaInsetsOverride",
                 {"insets": dict(zip(["top","right","bottom","left"], margins))})
        page.evaluate("settle()")
        return margins

    def exercise():
        def point(css, x, y, finger):
            rect = page.locator(css).bounding_box()
            return {"x": rect["x"]+x*rect["width"], "y": rect["y"]+y*rect["height"], "id": finger}

        points = [point(".flight-stick",.8,.8,1), point(".rudder-pedal",.85,.5,2)]
        cdp.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":points})
        page.evaluate("advanceGraphics([5,50,false])")
        axes = page.locator(".flight-stick i").evaluate("e=>[parseFloat(e.style.left),parseFloat(e.style.top)]")
        yaw = int(page.locator(".rudder-pedal").get_attribute("aria-valuenow"))
        assert min(axes)>53 and yaw>50, (axes,yaw)
        cdp.send("Input.dispatchTouchEvent", {"type":"touchCancel", "touchPoints":[]})
        page.evaluate("advanceGraphics([4,50,false])")
        assert page.locator(".rudder-pedal").get_attribute("aria-valuenow") == "0"

    option = page.get_by_role("checkbox", name="Keep flight controls visible", exact=True)
    stick = page.locator(".flight-stick")
    stage = page.locator(".sim-stage")
    for mode in ["skyhawk","jet"]:
        jet = mode == "jet"
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        if jet:
            tap("Fly manually")
        page.evaluate("stepFrame()")
        if not jet:
            tap("Cockpit")
            tap("Hide UI")
            assert not stick.is_visible()
            tap("Show controls")
        tap("Flight control settings")
        assert option.is_checked() == jet  # shared setting after changing simulator
        if not jet:
            option.check()
            draw("flight-focus-setting")
        tap("Done")
        for w,h in VIEWS:
            margins = resize(w,h)
            normal = stage.bounding_box()["height"]
            header = page.locator(".sim-header").bounding_box()["height"]
            stick.evaluate("e=>{window.activeYoke=e}")
            tap("Hide UI")
            assert stick.is_visible() and stick.evaluate("e=>e===window.activeYoke")
            assert page.locator(".sim-console").is_visible()
            for selector in [".sim-header",".sim-camera-row",".routes",".sim-heading",".glances",".look-tools"]:
                assert not page.locator(selector).is_visible(), (mode,w,h,selector)
            expanded = stage.bounding_box()["height"]
            assert expanded-normal >= header-1, (mode,w,h,normal,expanded,header)
            issues = page.evaluate(deck["MEASURE"]) + page.evaluate(insets["MEASURE"],margins)
            if issues:
                print(mode,w,h,issues,flush=True)
                errors.extend(issues)
            if (w,h) in [(320,480),(844,390)]:
                exercise()
            draw(f"{mode}-controls-{w}x{h}")
            print(mode,w,h,"stage height",normal,expanded,flush=True)
            tap("Show tools")
            assert stick.evaluate("e=>e===window.activeYoke")
            if h <= 580:
                assert not page.locator(".sim-camera-row").is_visible()
                layout["show_panel_cameras"](page)
            assert page.locator(".sim-camera-row").is_visible()
            if h <= 580:
                tap("Camera views")
        resize(390,844)
        if jet:
            tap("Flight control settings")
            tap("Reset defaults")
            assert not option.is_checked()
            tap("Done")
            tap("Hide UI")
            assert not stick.is_visible()
            tap("Show controls")
        tap("Hangar")
        tap("Hide UI")
        assert not page.locator(".sim-console").is_visible()
        draw(mode+"-clear-hangar")
        tap("Show controls")
        if not jet:
            page.get_by_role("button", name="Aircraft", exact=True).tap()
            page.get_by_role("link", name="Alder Air 738").tap()
            page.wait_for_url("**/jet.html")
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser, args.port, args.capture)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
