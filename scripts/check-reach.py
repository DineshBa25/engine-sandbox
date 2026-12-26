"""Verify saved side and bottom distances, two-finger driving, rotation and reset."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
shifter = runpy.run_path(str(Path(__file__).with_name("check-shifter.py")))
layout = quality["layout"]


def check(browser, port, capture):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    session = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def check_gaps(ideal=None):
        state = page.evaluate(shifter["MEASURE"])
        left, right = state["gaps"]
        assert not state["errors"] and abs(left-right) < 1 and min(left,right) >= 0, state
        if ideal is not None:
            assert abs(left-ideal) < 1, state
        return state

    def touch(kind, points):
        session.send("Input.dispatchTouchEvent", {"type": "touch" + kind, "touchPoints": points})
        page.evaluate("settle()")

    def point(css, x, y, finger):
        r = page.locator(css).bounding_box()
        return {"x": r["x"] + r["width"]*x, "y": r["y"] + r["height"]*y, "id": finger}

    def draw(name):
        if capture:
            page.evaluate("advanceGraphics([1,50,true])")
            page.screenshot(path=capture / (name+".png"))

    slider = page.get_by_role("slider", name="Distance from edges", exact=True)
    raise_row = page.get_by_role("slider", name="Raise road controls", exact=True)
    pads = page.locator(".road-actions:has(.drive-pad)")

    def lift():
        return pads.evaluate("e=>e.getBoundingClientRect().bottom-e.querySelector('.road-wheel').getBoundingClientRect().bottom")

    check_gaps(0)
    assert abs(lift()) < 1
    tap("Driving controls")
    assert raise_row.input_value() == "0"
    raise_row.tap()
    assert 24 <= int(raise_row.input_value()) <= 40
    raise_row.fill("36")
    assert slider.input_value() == "0"
    slider.tap()
    assert 24 <= int(slider.input_value()) <= 40
    slider.fill("32")
    tap("Done")
    check_gaps(32)
    assert abs(lift()-36) < 1
    page.reload()
    page.locator(".road-wheel").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    check_gaps(32)
    assert abs(lift()-36) < 1
    page.evaluate("stepFrame()")
    tap("Switch to manual")
    page.evaluate("advanceGraphics([6,50,false])")
    assert page.locator(".gear-buttons .clutch").count()
    tap("Driving controls")
    assert slider.input_value() == "32" and raise_row.input_value() == "36"
    raise_row.fill("64")
    slider.fill("64")
    slider.evaluate("e=>e.scrollIntoView({block:'center'})")
    draw("distance-setting")
    tap("Done")
    for swap in [False, True]:
        if swap:
            tap("Driving controls")
            page.get_by_role("checkbox", name="One-thumb driving").check()
            page.get_by_role("checkbox", name="Pedals on left").check()
            tap("Done")
        views = [(320, 480), (400, 320)] + layout["VIEWS"] if not swap else [(390, 844), (844, 390)]
        for w, h in views:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            data = check_gaps(64 if w>=760 else None)
            assert data["left"] == swap and data["gaps"][0] <= 64, data
            assert w == 400 or data["gaps"][0] > 0, data
            raised = lift()
            assert 0 < raised <= 65, (w,h,raised)
            if h >= 760:
                assert abs(raised-64) < 1
            if h <= 480:
                assert raised < 64
            wheel = ".road-wheel"
            gas = point(".road-pedal.throttle", .5, .42, 2)
            touch("Start", [point(wheel,.5,.5,1), gas])
            touch("Move", [point(wheel,.79,.5,1), gas])
            pressure = int(page.locator(".road-pedal.throttle").get_attribute("aria-valuenow"))
            assert 45 < pressure < 80, pressure
            if swap:
                assert page.locator(".road-stick i").evaluate("e=>parseFloat(e.style.left)>60")
            else:
                assert int(page.locator(wheel).get_attribute("aria-valuenow"))>35
            draw(("stick-" if swap else "wheel-")+f"{w}x{h}")
            print("left" if swap else "right", w, h, data, "gas", pressure, "lift", round(raised, 1), flush=True)
            touch("End", [])
            assert page.locator(".road-pedal.throttle").get_attribute("aria-valuenow") == "0"
    tap("Driving controls")
    tap("Reset defaults")
    assert slider.input_value() == "0"
    tap("Done")
    check_gaps(0)
    assert abs(lift()) < 1
    assert not page.locator(".road-stick").count()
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
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args.port, args.capture)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
