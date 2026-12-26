"""Keep the vehicle visible and stopped during mobile engineering adjustments."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
studio = runpy.run_path(str(Path(__file__).with_name("check-studio-panel.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["ROAD_PANEL"] + quality["PROBE"] + """
      window.addEventListener('engine:drivetrain',e=>window.car=e.detail);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for(state="visible")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    drawer = page.locator(".drawer-rail-toggle")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def scroll():
        page.locator(".controls-primary").evaluate("e=>e.scrollIntoView({block:'center'})")
        page.evaluate("settle()")

    def toggle():
        drawer.tap()
        page.wait_for_timeout(270)
        if drawer.get_attribute("aria-expanded") == "true":
            scroll()

    def advance(n, render=False):
        page.evaluate("args=>advanceGraphics(args)", [n, 300 if render else 50, render])
        return page.evaluate("[car.vehicleSpeed,car.throttleTarget,car.brake,car.transmission]")

    def close_and_check():
        toggle()
        assert page.locator(".road-wheel").is_visible()
        # The drivetrain releases a 100% brake at 260 percentage points/s.
        partial = advance(4)
        released = advance(10)
        print("releasing", partial, released, flush=True)
        assert partial[1] == 0 and 0 < partial[2] < 100 and released[1:3] == [0, 0]

    if args.contacts:
        tap_held = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))["tap_while_holding"]
        cdp = page.context.new_cdp_session(page)

        def touch(kind, *points):
            cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": list(points)})
            page.evaluate("settle()")

        def hold(selector, y):
            target = page.locator(selector)
            rect = target.bounding_box()
            x, y = rect["x"] + rect["width"]*.5, rect["y"] + rect["height"]*y
            assert target.evaluate("(e,[x,y])=>e.contains(document.elementFromPoint(x,y))", [x, y]), rect
            point = {"x": x, "y": y, "id": 1}
            touch("Start", point)
            return point

        for w, h in studio["SIZES"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            gas = hold(".road-pedal.throttle", .25)
            before = advance(8)
            assert before[1] > 60, before
            tap_held(page, cdp, [gas], drawer)
            page.wait_for_timeout(300)
            opened = drawer.get_attribute("aria-expanded")
            state = advance(35)
            print("road throttle", w, h, before, "panel", opened, state, flush=True)
            if args.baseline:
                assert opened == "false" and state[1] > 60 and not errors, (state, errors[:4])
                page.close()
                return
            assert opened == "true" and state == [0, 0, 100, "D"]
            touch("Move", dict(gas, y=gas["y"]-15))
            assert advance(4) == state
            touch("End")
            scroll()
            assert advance(1, bool(args.capture)) == state
            view = page.evaluate(studio["MEASURE"], [0]*4)
            assert not view["overlap"] and not view["errors"], view
            if args.capture:
                page.screenshot(path=args.capture/f"held-{w}x{h}.png")
            # Close the panel with a second finger while its own pedal is live.
            # A continuing drag over the road should no longer control either pedal.
            pressure = hold("#brakePedal", .5)
            assert abs(advance(15)[2]-50) <= 1
            tap_held(page, cdp, [pressure], drawer)
            page.wait_for_timeout(300)
            assert drawer.get_attribute("aria-expanded") == "false"
            touch("Move", dict(pressure, y=pressure["y"]-22))
            assert advance(15)[1:3] == [0, 0]
            touch("End")
            hold(".road-pedal.brake", .06)
            assert advance(15)[1:3] == [0, 100]
            touch("End")
            assert advance(15)[1:3] == [0, 0]
        page.close()
        assert not errors, errors[:5]
        return

    page.keyboard.down("s")
    tap("Start engine")
    assert advance(55) == [0, 0, 100, "D"] and page.evaluate("car.running")
    page.keyboard.up("s")
    page.keyboard.down("w")
    moving = advance(40)
    assert moving[0] > 1 and moving[1] > 50, moving
    toggle()
    after = advance(50)
    view = page.evaluate(studio["MEASURE"], [0]*4)
    print("before", moving, "drawer open", after, view, flush=True)
    if args.baseline:
        assert after[1] == 100 and after[2] == 0 and view["overlap"] > 0
        page.close()
        assert not errors, errors[:5]
        return
    assert after == [0, 0, 100, "D"] and not view["overlap"]
    page.keyboard.down("w")
    page.keyboard.press("1")
    assert advance(10) == after
    page.keyboard.up("w")
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    assert advance(4) == after
    assert not page.locator(".road-wheel").is_visible()
    page.locator("#throttlePedal").focus()
    page.keyboard.down("End")
    assert advance(15)[1:3] == [100, 0]
    page.keyboard.up("End")
    assert advance(50) == after
    tap("Collapse all")
    assert advance(6) == after
    page.locator(".controls-panel .drawer-summary").tap()
    page.evaluate("settle()")
    scroll()
    for w, h in studio["SIZES"]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        scroll()
        frame = advance(1, bool(args.capture))
        view = page.evaluate(studio["MEASURE"], [0]*4)
        print(w, h, frame, view, flush=True)
        if args.capture:
            page.screenshot(path=args.capture/f"drawer-{w}x{h}.png")
        assert not view["overlap"]
        assert frame == after and not view["errors"]
        assert not page.locator(".road-wheel").is_visible()
        assert page.locator("#brakeValue").evaluate("e=>e.parentElement.textContent") == "Held 100%"
    page.set_viewport_size({"width": 390, "height": 844})
    page.evaluate("settle()")
    assert advance(30) == after
    close_and_check()
    page.keyboard.down("s")
    assert advance(30) == after
    tap("Select Reverse")
    page.keyboard.up("s")
    tap("Driving controls")
    page.get_by_role("checkbox", name="Hold throttle after release").check()
    tap("Done")
    page.locator(".road-pedal.throttle").tap()
    reverse = advance(34)
    assert reverse[0] > .5 and reverse[1] > 20 and reverse[3] == "R", reverse
    toggle()
    parked = advance(50)
    print("reverse", reverse, "drawer open", parked, flush=True)
    assert parked == [0, 0, 100, "R"]
    close_and_check()
    page.close()
    assert not errors, errors[:5]


def desktop(browser, port):
    page = browser.new_page(viewport={"width": 1366, "height": 768})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["ROAD_PANEL"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{port}/?city&vehicle=integra")
    toggle = page.locator(".drawer-rail-toggle")
    hint = page.locator(".panel-brake-hint")
    selector = page.locator(".gear-buttons")
    toggle.click()
    assert not hint.is_visible() and selector.is_visible()
    for w, h in [(390, 844), (1366, 768)]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        assert hint.is_visible() and not selector.is_visible()
    toggle.click()
    assert selector.is_visible()
    toggle.click()
    assert not hint.is_visible() and selector.is_visible()
    print("mouse-only desktop retained its shifter and kept the narrow hold until closure", flush=True)
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--baseline", action="store_true")
    parser.add_argument("--contacts", action="store_true", help="Toggle panels while holding road and panel pedals")
    parser.add_argument("--desktop", action="store_true")
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            if args.desktop:
                desktop(browser, args.port)
            else:
                check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
