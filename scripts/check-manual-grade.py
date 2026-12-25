"""Roll downhill with an open manual clutch and drive back up in the selected gear."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

slope = runpy.run_path(str(Path(__file__).with_name("check-neutral-grade.py")))
layout, quality = slope["layout"], slope["quality"]


def check(browser, args, uphill):
    w, h = (400, 320) if uphill else (320, 568)
    page = browser.new_page(viewport={"width": w, "height": h}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + slope["ROAD"] +
                         ("startOnHill(true)" if uphill else "startOnHill(false)"))
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")

    def drive(steps, draw=False):
        return page.evaluate("""async v=>({...await roll(v), manual:car.manual, power:car.outputTorque,
          clutch:car.clutchPressure, throttle:car.throttle, shaft:car.turbineRpm})""", [steps, draw])

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    def point(selector, y, finger):
        rect = page.locator(selector).bounding_box()
        return {"x": rect["x"] + rect["width"]*.5, "y": rect["y"] + rect["height"]*y, "id": finger}

    def touch(kind, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": list(points)})
        page.evaluate("settle()")

    def capture(name):
        state = drive(3, bool(args.capture))
        if args.capture:
            page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
        print(name, state["gear"], state["direction"], round(state["speed"], 2), "m/s",
              round(state["pose"]["height"], 2), "m elevation", state["clutch"], "clutch", flush=True)
        return state

    gear = "D" if uphill else "R"
    if not uphill:
        tap("Select Reverse")
    page.evaluate("stepFrame()")
    print("ready", gear, w, h, flush=True)
    touch("Start", point(".road-pedal.brake", .02, 1))
    parked = drive(16)
    assert parked["brake"] == 100 and parked["speed"] == 0, parked
    print("held", parked, flush=True)
    touch("End")
    tap("Switch to manual")
    # Check the rendered selector within the normal 100 ms sampling interval.
    state = drive(2)
    assert page.locator(".clutch").is_visible(), "Slow switch to manual"
    assert state["manual"] and state["speed"] == 0, state
    if not uphill:
        for _ in range(2):
            tap("Downshift")
            state = drive(2)
    assert state["gear"] == gear, state
    print("gear selected", state, page.locator(".gear-buttons").all_inner_texts(), flush=True)
    display = page.locator('output[aria-label="Selected gear"]').text_content()
    assert display == ("M1" if uphill else "R"), (display, gear)
    motion = page.locator(".road-tape .motion-cue")
    expected = "Backward" if uphill else "Forward"
    assert motion.count() == 0
    clutch = point(".clutch", .5, 1)
    gas = point(".road-pedal.throttle", .14, 2)
    touch("Start", clutch)
    drive(36)
    coast = capture("rollback")
    assert coast["clutch"] == 1 and coast["brake"] == 0, coast
    if args.baseline:
        page.close()
        assert not errors, errors[:4]
        return
    assert coast["gear"] == gear and coast["direction"] != gear and coast["speed"] > 1, coast
    assert coast["pose"]["height"] < parked["pose"]["height"], coast
    assert motion.is_visible() and motion.text_content() == expected, expected
    if uphill:
        assert page.get_by_role("button", name="Upshift", exact=True).is_disabled()
    touch("Start", clutch, gas)
    free = drive(50)
    assert free["power"] == 0 and free["shaft"] < 0 and free["throttle"] > 60, free
    touch("Move", dict(clutch, y=clutch["y"]-44), gas)
    drive(8)
    slipping = capture("bite")
    assert motion.is_visible() and motion.text_content() == expected, expected
    assert slipping["power"] > 0 and slipping["clutch"] == .5 and slipping["speed"] < free["speed"], slipping
    touch("Move", dict(clutch, y=clutch["y"]-88), gas)
    drive(68)
    climbing = capture("climb")
    assert climbing["clutch"] == 0 and climbing["gear"] == climbing["direction"] == gear, climbing
    assert motion.count() == 0
    assert climbing["shaft"] > 0 and climbing["speed"] > 1, climbing
    assert climbing["pose"]["height"] > slipping["pose"]["height"], climbing
    touch("End")
    touch("Start", point(".road-pedal.brake", .02, 3))
    stop = drive(60)
    assert stop["speed"] == 0 and stop["brake"] == 100, stop
    touch("End")
    page.close()
    assert not errors, errors[:4]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for up in [True, False]:
                check(browser, args, up)
        finally:
            browser.close()
