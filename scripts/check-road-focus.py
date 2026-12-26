"""Compare visible road area and preserve touch inputs through Hide UI."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

folder = Path(__file__).parent
road = runpy.run_path(str(folder / "check-road-view.py"))
tap_held = runpy.run_path(str(folder / "check-flight-view.py"))["tap_while_holding"]
margins = {(390, 844): [47, 0, 34, 0], (844, 390): [0, 47, 21, 47]}


def tuning_with_pedal(page, cdp, capture):
    dialog = page.locator("dialog.driving-settings")

    def touch(kind, *points):
        cdp.send("Input.dispatchTouchEvent", {"type":"touch"+kind, "touchPoints":list(points)})
        page.evaluate("settle()")

    def frames(draw=False):
        page.evaluate("v=>advanceGraphics([12,60,v])", draw)

    def contact(target, x, index):
        box = target.bounding_box()
        return {"id":index, "x":box["x"]+x*box["width"], "y":box["y"]+.5*box["height"]}

    def center(target):
        target.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.evaluate("settle()")
        assert target.evaluate("""b=>{const r=b.getBoundingClientRect();
            return b.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2))}"""), target

    def press(name):
        target = page.get_by_role("button", name=name, exact=True)
        center(target)
        tap_held(page, cdp, [owner], target)

    for w, h in road["SIZES"]:
        page.set_viewport_size({"width":w, "height":h})
        page.evaluate("settle()")
        pedal = page.locator(".road-pedal.brake")
        owner = contact(pedal, .5, 1)
        touch("Start", owner)
        frames()
        assert page.evaluate("45 <= car.brake && car.brake <= 55")
        press("Driving controls")
        frames()
        assert page.evaluate("car.brake===100 && car.throttle===0 && car.vehicleSpeed===0")
        assert dialog.is_visible()
        press("Performance")
        quality = dialog.get_by_role("group", name="City resolution")
        assert quality.get_by_role("button", name="Performance").get_attribute("aria-pressed") == "true"
        press("Reset defaults")
        assert quality.get_by_role("button", name="Auto").get_attribute("aria-pressed") == "true"
        press("Vehicle tuning")
        assert dialog.get_attribute("aria-label") == "Vehicle tuning"
        brake = dialog.get_by_role("slider", name="Brake force")
        center(brake)
        touch("Start", owner, contact(brake, .5, 5))
        slide = contact(brake, .84, 5)
        touch("Move", owner, slide)
        touch("End", slide)
        applied = int(brake.input_value())
        assert applied > 135, applied
        assert page.locator("#driveBrakeForce").input_value() == str(applied)
        frames(bool(capture))
        assert page.evaluate("car.brake===100 && car.throttle===0")
        if capture:
            page.screenshot(path=capture / f"tuning-{w}x{h}.png")
        press("Reset tuning")
        assert brake.input_value() == "100"
        press("Back to driving controls")
        assert dialog.get_attribute("aria-label") == "Driving controls"
        press("Vehicle tuning")
        assert dialog.get_attribute("aria-label") == "Vehicle tuning"
        press("Done")
        assert not dialog.is_visible()
        touch("Move", dict(owner, y=owner["y"]-25))
        frames()
        assert pedal.get_attribute("aria-valuenow") == "0" and page.evaluate("car.brake===0")
        touch("End")
        print(w, h, "brake force", applied, "reset, back and close with pedal held", flush=True)


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(road["layout"]["DRIVER"] + road["quality"]["PROBE"] + """
        window.addEventListener("engine:drivetrain", e=>window.car=e.detail);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def frame(photo=False):
        page.evaluate("v=>advanceGraphics([10,60,v])", photo)

    def point(selector, x, y, index):
        rect = page.locator(selector).bounding_box()
        return {"id": index, "x": rect["x"]+x*rect["width"], "y": rect["y"]+y*rect["height"]}

    def pressure():
        return page.evaluate("""()=>[...document.querySelectorAll(".road-wheel,.road-pedal.brake")]
            .map(e=>+e.getAttribute("aria-valuenow"))""")

    def held(action):
        tap_held(page, cdp, points, button(action))
        assert pressure() == levels, (action, pressure(), levels)

    if args.tuning:
        tuning_with_pedal(page, cdp, args.capture)
        assert not errors, errors[:5]
        page.close()
        return

    if args.interruptions:
        # Release one finger after another has hidden and restored the
        # underlying action. Record real activations even for momentary Horn.
        def touch(action, *points):
            cdp.send("Input.dispatchTouchEvent", {"type": "touch"+action, "touchPoints": list(points)})
            page.evaluate("settle()")

        def levels():
            page.evaluate("advanceGraphics([12,60,false])")
            return page.evaluate("""axes=>[car.throttle,car.brake,
                ...axes.map(s=>Math.abs(+document.querySelector(s).getAttribute("aria-valuenow")))]""", axes)

        tap("Select Neutral")
        tap("Start engine")
        frame()
        assert page.evaluate("car.running && car.transmission==='N' && !car.parkingBrake")
        page.evaluate("""()=>{
            window.actions=[];
            document.addEventListener("click",e=>{
                const b=e.target.closest("button[aria-label]");
                if (b) actions.push(b.ariaLabel);
            },true);
        }""")
        axes = [".road-pedal.throttle", ".road-pedal.brake", ".road-wheel"]
        for hide, restore in [("Driving controls", "Done"), ("Hide UI", "Show controls")]:
            if hide == "Hide UI":
                tap("Vehicle tools")
            for index, axis in enumerate(axes):
                owner = point(axis, .82 if axis == ".road-wheel" else .5, .46, 1)
                touch("Start", owner)
                before = levels()
                assert before[2+index] > 40, (axis, before)
                if index < 2:
                    assert before[index] > 0, (axis, before)
                tap_held(page, cdp, [owner], button(hide))
                tap_held(page, cdp, [owner], button(restore))
                touch("Move", dict(owner, y=owner["y"]-25))
                after = levels()
                touch("End")
                print(hide, axis, before, "to", after, flush=True)
                assert after == [0]*5, (axis, after)
            names = ["Select Reverse", "Left signal", "Hazard lights", "Horn", "Parking brake"]
            if hide == "Hide UI":
                names.append("Driving controls")
            names.append("Stop engine")
            for name in names:
                owner = point(f'button[aria-label="{name}"]:visible', .5, .5, 1)
                touch("Start", owner)
                tap_held(page, cdp, [owner], button(hide))
                tap_held(page, cdp, [owner], button(restore))
                assert button(name).is_visible()
                page.evaluate("actions.length=0")
                touch("End")
                events = page.evaluate("actions")
                print(hide, name, events, flush=True)
                assert events == [], (hide, name, events)
                tap(name)
                assert page.evaluate("actions") == [name], name
                if name == "Driving controls":
                    tap("Done")
                elif name != "Horn":
                    frame()
                    tap({"Select Reverse":"Select Neutral", "Stop engine":"Start engine"}.get(name, name))
                    frame()
            assert page.evaluate("car.running && car.transmission==='N' && !car.parkingBrake")
        assert not errors, errors[:5]
        page.close()
        return

    tap("Vehicle tools")
    tap("Hide UI")
    assert button("Show controls").is_visible() and not page.locator(".road-wheel").is_visible()
    tap("Show controls")
    tap("Road view")
    tap("Driving controls")
    setting = page.get_by_role("checkbox", name="Keep driving controls visible")
    assert not setting.is_checked()
    setting.check()
    tap("Done")
    assert page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1')).keepControls")
    for i, (w, h) in enumerate(road["SIZES"]):
        page.set_viewport_size({"width": w, "height": h})
        safe = margins.get((w, h), [0]*4)
        cdp.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": dict(zip(["top", "right", "bottom", "left"], safe))})
        page.evaluate("settle()")
        if i == 4:
            tap("Switch to manual")
            tap("Driving controls")
            for name in ["Pedals on left", "Larger controls"]:
                page.get_by_role("checkbox", name=name).check()
            tap("Done")
        frame()
        initial = page.evaluate(road["SIGHT"], safe)
        assert not initial["errors"], initial
        points = [point(".road-wheel", .8, .5, 1), point(".road-pedal.brake", .5, .07, 2)]
        cdp.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":points})
        frame()
        levels = pressure()
        assert levels[0] > 35 and levels[1] >= 95, levels
        page.evaluate("window.wheel=document.querySelector('.road-wheel')")
        held("Vehicle tools")
        held("Hide UI")
        assert button("Show tools").is_visible()
        assert not button("Open city map").is_visible() and not button("Driving controls").is_visible()
        assert page.get_by_role("group", name="Gear selector").is_visible()
        assert page.locator(".clutch").is_visible() == (i >= 4)
        frame(bool(args.capture))
        assert page.evaluate("car.brake>=95 && wheel===document.querySelector('.road-wheel')")
        focused = page.evaluate(road["SIGHT"], safe)
        print(w, h, initial["open"], "to", focused["open"], "percent clear", levels, flush=True)
        assert not focused["errors"] and not focused["center"] and focused["open"] > initial["open"], focused
        if args.capture:
            page.screenshot(path=args.capture / f"focus-{w}x{h}.png")
        held("Show tools")
        held("Road view")
        cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
        frame()
        assert pressure() == [0, 0] and page.evaluate("car.brake===0")
    tap("Driving controls")
    tap("Reset defaults")
    assert not setting.is_checked()
    tap("Done")
    tap("Vehicle tools")
    tap("Hide UI")
    assert button("Show controls").is_visible() and not page.locator(".road-wheel").is_visible()
    tap("Show controls")
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cases = cli.add_mutually_exclusive_group()
    cases.add_argument("--tuning", action="store_true", help="Change vehicle tuning while holding the brake")
    cases.add_argument("--interruptions", action="store_true", help="Test original contacts after closing and restoring controls")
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
