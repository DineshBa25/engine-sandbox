"""Park with a second touch on Ridge Highway, then release while holding gas."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

folder = Path(__file__).parent
grade = runpy.run_path(str(folder / "check-neutral-grade.py"))
tap_held = runpy.run_path(str(folder / "check-flight-view.py"))["tap_while_holding"]
margins = {(390, 844): [47, 0, 34, 0], (844, 390): [0, 47, 21, 47]}


def check(browser, args, uphill):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(grade["layout"]["DRIVER"] + grade["quality"]["PROBE"] + grade["ROAD"] +
                         ("startOnHill(true)" if uphill else "startOnHill(false)"))
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def roll(steps=4, draw=False):
        return page.evaluate("v=>roll(v)", [steps, draw])

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def press(name):
        button(name).tap(timeout=15000)
        page.evaluate("settle()")
        return roll()

    def touch(action, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch" + action, "touchPoints": list(points)})
        page.evaluate("settle()")

    def pedal(axis):
        box = page.locator(".road-pedal." + axis).bounding_box()
        point = {"id": 2, "x": box["x"]+box["width"]/2, "y": box["y"]+5}
        touch("Start", point)
        return point

    park = button("Parking brake")
    # The downhill start is already in Drive. Bring it to a complete stop
    # before using a second touch to request the opposing gear.
    print("on entry", page.evaluate("car.vehicleSpeed"), "m/s", "up" if uphill else "down")
    brake = pedal("brake")
    rest = roll(40)
    assert rest["speed"] == 0 and rest["brake"] == 100, rest
    if not uphill:
        tap_held(page, cdp, [brake], button("Select Reverse"))
    start = roll(20)
    gear = "D" if uphill else "R"
    assert start["gear"] == gear and start["brake"] == 100, start
    assert start["speed"] == 0 and abs(start["grade"]) > .09, start
    tap_held(page, cdp, [brake], park)
    assert roll()["brake"] == 100 and page.evaluate("car.parkingBrake")
    touch("End")
    pedal("throttle")
    stopped = roll(56)
    assert page.evaluate("!car.running && !car.throttleTarget && !car.brake && car.parkingBrake")
    assert stopped["pose"]["z"] == start["pose"]["z"], stopped
    touch("End")
    press("Start engine")
    idle = roll(96)
    assert page.evaluate("car.running && car.outputTorque>0 && car.parkingBrake")
    assert idle["pose"]["z"] == start["pose"]["z"] and idle["speed"] == idle["brake"] == 0, idle
    print(gear, "parked", idle["grade"], "4.8 s at idle", idle["pose"]["z"]-start["pose"]["z"], "m")
    press("Switch to manual")
    if not uphill:
        press("Downshift")
        press("Downshift")
    manual = roll(56)
    assert page.evaluate("car.manual && car.parkingBrake && car.brake===0")
    assert manual["gear"] == gear and manual["pose"]["z"] == idle["pose"]["z"], manual

    for width, height in grade["SIZES"]:
        page.set_viewport_size({"width": width, "height": height})
        safe = margins.get((width, height), [0]*4)
        cdp.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": dict(zip(["top", "right", "bottom", "left"], safe))})
        page.evaluate("settle()")
        assert roll(3, bool(args.capture))["speed"] == 0
        assert park.get_attribute("aria-pressed") == "true" and park.bounding_box()["width"] >= 36
        view = page.evaluate(grade["sight"], safe)
        print(gear, width, height, view)
        assert not view["errors"] and not view["center"] and view["open"] >= 54, view
        if args.capture:
            page.screenshot(path=args.capture / f"park-{gear}-{width}x{height}.png")
        press("Vehicle tools")
        assert park.get_attribute("aria-pressed") == "true"
        assert park.evaluate("""e=>{
          const b=e.getBoundingClientRect();
          return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        }"""), (width, height)
        press("Road view")

    page.set_viewport_size({"width": 400, "height": 320})
    page.evaluate("settle()")
    press("Switch to automatic")
    if not uphill:
        press("Select Reverse")
    press("Walk")
    assert page.locator(".walk-pad").is_visible() and not park.count()
    press("Back to car")
    assert park.get_attribute("aria-pressed") == "true" and roll(24)["speed"] == 0
    press("Vehicle tools")
    brake = pedal("brake")
    roll(14)
    for active in [False, True]:
        tap_held(page, cdp, [brake], park)
        assert roll()["brake"] == 100 and page.evaluate("car.parkingBrake") == active
    touch("End")
    press("Road view")

    gas = pedal("throttle")
    held = roll(20)
    assert held["gear"] == gear and held["speed"] == 0 and page.evaluate("car.throttleTarget===0"), held
    tap_held(page, cdp, [gas], park)
    touch("Move", dict(gas, y=gas["y"]+9))
    coast = roll(56)
    assert page.evaluate("!car.parkingBrake && !car.throttle && !car.throttleTarget")
    moved = held["pose"]["z"] - coast["pose"]["z"]
    print(gear, "released", round(moved, 3), "m in 2.8 s", round(coast["speed"], 3), "m/s")
    assert not park.count() and coast["direction"] != gear and moved > .7, coast
    touch("End")
    pedal("throttle")
    drive = roll(68)
    assert drive["gear"] == drive["direction"] == gear and drive["speed"] > 1, drive
    touch("End")
    pedal("brake")
    assert roll(60)["speed"] == 0 and park.is_visible()
    touch("End")
    press("Parking brake")
    press("Vehicle tools")
    press("Explore")
    assert not page.evaluate("car.parkingBrake")
    assert not errors, errors[:5]
    page.close()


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
            for uphill in [True, False]:
                check(browser, args, uphill)
        finally:
            browser.close()
