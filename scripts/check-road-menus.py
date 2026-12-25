"""Tap road menus while holding a live pedal or steering contact."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + """
        window.addEventListener("engine:drivetrain", e=>window.car=e.detail);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def advance(n=6, photo=False):
        page.evaluate("v=>advanceGraphics(v)", [n, 60, photo])
        return page.evaluate("()=>[car.throttleTarget,car.brake,car.vehicleSpeed]")

    def touch(kind, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": list(points)})
        page.evaluate("settle()")

    def hold(selector, x, y):
        box = page.locator(selector).bounding_box()
        point = {"x": box["x"] + box["width"]*x, "y": box["y"] + box["height"]*y, "id": 1}
        touch("Start", point)
        return point

    def second(held, name):
        flight["tap_while_holding"](page, cdp, [held], button(name))

    if args.walk:
        action = page.locator(".street-actions > button").first
        wheel = page.locator(".road-wheel")
        walk = page.locator(".walk-pad")

        def transition(name, frames):
            # A resize between the draw and paint clears WebGL. Observe the
            # just-submitted frame, then the result after layout has settled.
            drawn, visible = page.evaluate("""async v=>{
                const canvas=document.querySelector('.converter-stage canvas');
                const size=()=>[canvas.width,canvas.height];
                const rendering=advanceGraphics(v);
                const drawn=size();
                await rendering;
                // Allow the resize observer to run after the header toggles.
                await settle();
                return [drawn,size()];
            }""", [frames, 60, bool(args.capture)])
            assert drawn == visible, (name, w, h, drawn, visible)
            if args.capture:
                page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
            advance(1)
            assert page.locator(".converter-stage canvas").evaluate(
                "e=>e.width===e.clientWidth && e.height===e.clientHeight"), (name, w, h)

        for i, (w, h) in enumerate(flight["SIZES"]):
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            if i == 0:
                hold(".road-pedal.throttle", .5, .25)
                moving = advance(36)
                assert moving[2] > .65 and action.is_disabled(), moving
                touch("End")
            pedal = hold(".road-pedal.brake", .5, .06)
            stopped = advance(35 if i == 0 else 12)
            assert stopped == [0, 100, 0] and action.is_enabled(), stopped
            flight["tap_while_holding"](page, cdp, [pedal], action)
            transition("walk", 12)
            parked = page.evaluate("()=>[car.throttleTarget, car.brake, car.vehicleSpeed]")
            on_foot = not wheel.count() and walk.is_visible()
            print(w, h, "Walk with brake at", stopped[1], "entered", on_foot, "car", parked, flush=True)
            if args.baseline:
                assert not on_foot
                touch("End")
                break
            assert on_foot and "Back to car" in action.text_content()
            assert parked == [0, 100, 0]
            # Return with the first contact still on the glass. On alternate
            # runs, walk forward and return before lifting the walking finger.
            held = pedal
            if i%2:
                touch("End")
                held = hold(".walk-pad button:first-child", .5, .5)
                assert advance(8) == [0, 100, 0]
            flight["tap_while_holding"](page, cdp, [held], action)
            transition("return", 5)
            assert wheel.is_visible() and not walk.count()
            touch("Move", dict(held, y=held["y"]+12))
            assert advance(8)[:2] == [0, 0]
            assert page.locator(".road-pedal.brake").get_attribute("aria-valuenow") == "0"
            touch("End")
            if i == 0:
                button("Select Neutral").tap()
                advance()
                assert page.evaluate("car.transmission==='N'")
        assert not errors, errors[:4]
        page.close()
        return

    gas = ".road-pedal.throttle"
    for i, (w, h) in enumerate(flight["SIZES"]):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        for j, (action, close) in enumerate([("Open city map", "Close city map"), ("Driving controls", "Done")]):
            finger = hold(gas, .5, .25)
            moving = advance(36 if i == j == 0 else 6)
            assert moving[0] > 60, moving
            if i == j == 0:
                assert moving[2] > .5, moving
            second(finger, action)
            opened = button(close).is_visible()
            print(w, h, action, "opened", opened, "speed before", round(moving[2], 2), flush=True)
            if args.baseline:
                assert not opened
                touch("End")
                continue
            assert opened, action
            photo = bool(args.capture and i%2 == j)
            stopped = advance(40, photo)
            assert stopped == [0, 100, 0], stopped
            if photo:
                prefix = "settings" if j else "map"
                page.screenshot(path=args.capture / f"{prefix}-{w}x{h}.png")
            second(finger, close)
            assert not button(close).is_visible()
            touch("Move", dict(finger, y=finger["y"]-10))
            released = advance(12)
            assert released[:2] == [0, 0] and page.locator(gas).get_attribute("aria-valuenow") == "0", released
            touch("End")
            if i == j == 0:
                button("Select Neutral").tap()
                advance()
                assert page.evaluate("car.transmission==='N'")

        wheel = page.locator(".road-wheel")
        grip = hold(".road-wheel", .86, .5)
        before = int(wheel.get_attribute("aria-valuenow"))
        assert before > 40, before
        second(grip, "Vehicle tools")
        if args.baseline:
            assert not button("Road view").is_visible()
            touch("End")
            break
        assert int(wheel.get_attribute("aria-valuenow")) == before
        second(grip, "Road view")
        assert button("Vehicle tools").is_visible() and int(wheel.get_attribute("aria-valuenow")) == before
        touch("End")
        assert wheel.get_attribute("aria-valuenow") == "0"
    assert not errors, errors[:4]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--walk", action="store_true", help="Check leaving and returning to the car")
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
