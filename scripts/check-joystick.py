"""Exercise the optional driving joystick in a local production build."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts = Path(__file__).parent
layout = runpy.run_path(str(scripts / "check-layout.py"))
driving = runpy.run_path(str(scripts / "check-driving.py"))
shifter = runpy.run_path(str(scripts / "check-shifter.py"))


def check(browser, port, capture):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    session = page.context.new_cdp_session(page)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    # Advance the city only while testing a command. On slower CI machines
    # traffic can otherwise hit the car while a test inspects a button.
    page.add_init_script(layout["DRIVER"] + ("" if capture else driving["DRIVER"]))
    page.add_init_script("""
      window.driveResets=0;
      window.addEventListener("engine:drive-input",e=>{if(e.detail.reset)driveResets++});
    """)
    page.goto(f"http://127.0.0.1:{port}/?city&vehicle=integra", wait_until="domcontentloaded")
    page.wait_for_selector(".road-wheel", state="attached")
    page.evaluate("document.fonts.ready")

    def click(label):
        if capture:
            page.get_by_role("button", name=label, exact=True).evaluate("e=>e.click()")
            page.evaluate("settle()")
        else:
            page.get_by_role("button", name=label, exact=True).tap()

    def option(label):
        box = page.get_by_role("checkbox", name=label, exact=True)
        if capture:
            box.evaluate("e=>e.click()")
        else:
            box.tap()
        assert box.is_checked()

    def point(selector, x, y, finger=1):
        box = page.locator(selector).bounding_box()
        return {"x": box["x"] + x * box["width"], "y": box["y"] + y * box["height"], "id": finger}

    def touch(kind, *points):
        session.send("Input.dispatchTouchEvent", {"type": "touch" + kind, "touchPoints": list(points)})

    def axes():
        return page.evaluate("""()=>[...document.querySelectorAll('.road-pedal')].map(e=>+e.ariaValueNow)""")

    stick = ".road-stick"

    def takeover(pedal_first, photo=None):
        def both(action, pedal, joystick):
            contacts = (pedal, joystick) if pedal_first else (joystick, pedal)
            touch(action, *contacts)
            page.evaluate("settle()")

        status = page.locator(stick + " b").first
        # Keep the pedal finger still while the joystick starts and moves.
        # A change in the pedal must not be needed to recover its pressure.
        gas = point(".road-pedal.throttle", .5, .42, 1 if pedal_first else 2)
        center = point(stick, .5, .5, 2 if pedal_first else 1)
        forward = point(stick, .74, .08, center["id"])
        touch("Start", gas if pedal_first else center)
        page.evaluate("settle()")
        original = axes()[1]
        both("Start", gas, center)
        pressure = axes()[1]
        assert 50 <= pressure <= 70 and (not pedal_first or pressure == original), (original, pressure)
        both("Move", gas, forward)
        assert axes() == [0, pressure] and status.text_content() == "Gas pedal"
        assert page.locator(stick+" i").evaluate("e=>parseFloat(e.style.left)>60 && e.style.top==='50%'")
        if photo:
            page.screenshot(path=capture / f"pedal-{photo}.png")
        # Stop applying power while still pushing the joystick fully forward.
        idle = point(".road-pedal.throttle", .5, .99, gas["id"])
        both("Move", idle, forward)
        assert axes() == [0, 0] and status.text_content() == "Lift stick"
        assert status.evaluate("""e=>{
            const b=e.getBoundingClientRect(), pad=e.parentElement.getBoundingClientRect();
            return b.left>=pad.left && b.right<=pad.right && b.height<20;
        }""")
        if photo:
            page.screenshot(path=capture / f"release-{photo}.png")
        touch("End")
        page.evaluate("settle()")
        assert axes() == [0, 0] and status.text_content() == "↑ Gas"
        print("pedal first" if pedal_first else "stick first", pressure, "preserved", flush=True)

    assert page.locator(stick).count() == 0
    page.evaluate("stepFrame()")
    click("Driving controls")
    option("One-thumb driving")
    if capture:
        page.evaluate("settle()")
        page.screenshot(path=capture / "stick-settings-390x844.png")
        click("Done")
        click("Switch to manual")
        page.evaluate("stepFrame()")
        page.evaluate("stepFrame()")
        assert page.locator(".clutch").count()
        for alternate in [False, True]:
            if alternate:
                click("Driving controls")
                option("Pedals on left")
                option("Larger controls")
                click("Done")
            for w, h in [(320, 480), (400, 320)] + layout["VIEWS"]:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                page.evaluate("stepFrame()")
                data = page.evaluate(shifter["MEASURE"])
                assert not data["errors"] and data["left"] == alternate, (w, h, data)
                touch("Start", point(stick, .5, .5))
                touch("Move", point(stick, .64, .28))
                page.evaluate("settle()")
                assert 5 < axes()[1] < 95, axes()
                mode = "swapped" if alternate else "standard"
                page.screenshot(path=capture / f"stick-{mode}-{w}x{h}.png")
                touch("End")
                page.evaluate("settle()")
                assert axes() == [0, 0], axes()
                takeover(not alternate, f"{mode}-{w}x{h}")
                print(mode, w, h, data, flush=True)
    else:
        gameplay(page, click, option, point, touch, axes, takeover)
    page.close()
    assert not errors, errors


def gameplay(page, click, option, point, touch, axes, takeover):
    option("Hold throttle after release")
    option("Hold brake after release")
    click("Done")
    page.wait_for_selector(".road-stick")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector(".road-stick")
    page.evaluate("stepFrame()")
    print("saved joystick restored", flush=True)

    def until(condition):
        for _ in range(180):
            page.evaluate("stepFrame()")
            if page.evaluate(condition):
                return
        state = page.evaluate("[car.running,car.vehicleSpeed,car.throttle,car.brake,driveResets]")
        raise AssertionError((condition, state, axes()))

    stick = ".road-stick"
    for y, pedal in [(.12, ".throttle"), (.88, ".brake")]:
        touch("Start", point(stick, .5, .5))
        touch("Move", point(stick, .5, y))
        page.evaluate("settle()")
        assert int(page.locator(".road-pedal" + pedal).get_attribute("aria-valuenow")) > 50, axes()
        touch("End")
        page.evaluate("settle()")
        assert axes() == [0, 0], axes()
    print("stick springs back with both pedal holds enabled", flush=True)
    click("Driving controls")
    for name in ["Hold throttle after release", "Hold brake after release"]:
        option = page.get_by_role("checkbox", name=name)
        option.evaluate("e=>e.closest('label').scrollIntoView({block:'center'})")
        page.evaluate("settle()")
        option.tap()
        assert not option.is_checked()
    click("Done")
    page.evaluate("settle()")
    page.wait_for_selector(".road-stick")
    print("pedal holds cleared", flush=True)
    for pedal_first in [True, False]:
        takeover(pedal_first)
    click("Start engine")
    until("car.running")
    print("engine running", flush=True)
    touch("Start", point(stick, .24, .68))
    page.evaluate("settle()")
    assert axes() == [0, 0], axes()
    moving = point(stick, .45, .4)
    touch("Move", moving)
    until("car.throttle>10 && car.vehicleSpeed>.15")
    brake, gas = axes()
    knob = page.locator(stick+" i").evaluate("e=>parseFloat(e.style.left)")
    assert brake == 0 and 15 < gas < 95 and 52 < knob < 83, (axes(), knob)
    print("analog steering and gas", knob, gas, flush=True)
    touch("Start", moving, point(".road-pedal.brake", .5, .05, 2))
    until("parked()")
    touch("Move", moving, point(".road-pedal.brake", .5, .99, 2))
    until("car.brake===0")
    touch("Move", point(stick, .6, .1), point(".road-pedal.brake", .5, .99, 2))
    page.evaluate("settle()")
    assert axes() == [0, 0], axes()
    assert page.locator(stick + " b").first.text_content() == "Lift stick"
    touch("End")
    print("second-finger braking cut power through pedal release", flush=True)
    resets = page.evaluate("driveResets")
    touch("Start", point(stick, .5, .5))
    touch("Move", point(stick, .5, .04))
    until(f"driveResets!=={resets} || (car.throttle>75 && car.vehicleSpeed>.25)")
    assert page.evaluate("driveResets") == resets, "drivetrain reset during acceleration"
    assert axes() == [0, 100], axes()
    touch("Move", point(stick, .4, .96))
    until("parked()")
    touch("Cancel")
    until("car.brake===0")
    assert axes() == [0, 0], axes()
    print("one-thumb stop and cancellation", flush=True)
    touch("Start", point(stick, .5, .5))
    touch("Move", point(stick, .5, .05))
    until("car.throttle>70")
    page.get_by_role("button", name="Open city map").evaluate("e=>e.click()")
    until("parked()")
    touch("End")
    click("Close city map")
    until("car.brake===0")
    assert axes() == [0, 0], axes()
    click("Driving controls")
    click("Reset defaults")
    click("Done")
    page.get_by_role("slider", name="Steering", exact=True).wait_for()
    assert page.locator(stick).count() == 0
    print("map hold, release and wheel reset", flush=True)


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
