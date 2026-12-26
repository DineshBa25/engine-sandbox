"""Use layout, tilt and controller settings without releasing held simulator controls."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

folder = Path(__file__).parent
flight = runpy.run_path(str(folder / "check-flight-view.py"))
motion = runpy.run_path(str(folder / "check-motion.py"))


def check(browser, args, mode):
    road = mode == "drive"
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + motion["SENSORS"])
    page.goto(f"http://127.0.0.1:{args.port}" + motion["SCENES"][mode])
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    dialog = page.locator(".pad-settings[open]")
    key = "sim.road-controls.v1" if road else "sim.flight-controls.v1"

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def checkbox(name):
        return dialog.get_by_role("checkbox", name=name, exact=True)

    def touch(kind, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": list(points)})
        page.evaluate("settle()")

    def point(target, index, x=.5):
        box = target.bounding_box()
        return {"x": box["x"] + box["width"]*x, "y": box["y"] + box["height"]*.5, "id": index}

    def center(target):
        target.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.evaluate("settle()")
        assert target.evaluate("""e=>{const r=e.getBoundingClientRect();
            return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""), target

    def press(target):
        center(target)
        flight["tap_while_holding"](page, cdp, owners, target)

    def toggle(name, field, text=False):
        box = checkbox(name)
        assert not box.is_checked()
        press(box.locator("..") if text else box)
        assert box.is_checked(), (mode, name)
        assert page.evaluate("([k,f])=>JSON.parse(localStorage.getItem(k))[f]", [key, field]), name

    if not road:
        button("Fly manually" if mode == "jet" else "Runway").tap()
        page.evaluate("settle()")
    if args.picker:
        if args.capture:
            page.evaluate("stepFrame()")
        picker = dialog.get_by_role("combobox", name="Go to setting")
        jump = runpy.run_path(str(folder / "check-settings-jump.py"))
        for w, h in ([(400, 320)] if args.baseline else flight["SIZES"]):
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            if args.capture:
                page.evaluate("advanceGraphics([1,80,true])")
            owners = [point(page.locator(".road-pedal.brake"), 1)] if road else [
                point(page.locator(".flight-stick"), 1, .75), point(page.locator(".rudder-pedal"), 2, .25)]
            touch("Start", *owners)
            if not road:
                press(button("Flight menu"))
            press(button("Driving controls" if road else "Flight control settings"))
            assert dialog.is_visible()
            for label in (["City graphics", "Throttle response"] if road else ["City graphics"]):
                if label == "Throttle response":
                    press(button("Vehicle tuning"))
                before = page.evaluate("JSON.stringify(localStorage)")
                if w == 400:
                    p = point(picker, 7)
                    touch("Start", *owners, p)
                    touch("Move", *owners, dict(p, x=p["x"]+35))
                    touch("Move", *owners, p)
                    touch("End", p)
                    assert not picker.evaluate("s=>s.matches(':open')")
                flight["tap_while_holding"](page, cdp, owners, picker)
                state = picker.evaluate("""s=>[s.matches(':open'),s===document.activeElement,navigator.userActivation.isActive]""")
                print(mode, w, h, label, "held picker open, focus and activation", state, flush=True)
                if args.baseline:
                    assert not state[0]
                else:
                    assert state[0], (mode, label, w, h, state)
                    # Headless Chromium owns the popup. Confirm its last
                    # entry with keys and check focus in the actual panel.
                    page.keyboard.press("End")
                    page.keyboard.press("Enter")
                    page.evaluate("settle()")
                    result = dialog.evaluate(jump["TARGET"],label)
                    assert result["visible"], result
                    assert before == page.evaluate("JSON.stringify(localStorage)")
                if args.capture:
                    section = "tuning" if label == "Throttle response" else mode
                    page.screenshot(path=args.capture/f"{section}-jump-{w}x{h}.png")
            press(button("Done"))
            touch("End")
            assert not dialog.is_visible()
        page.close()
        assert not errors, errors[:4]
        return
    if args.scroll or args.lift:
        if args.capture:
            page.evaluate("stepFrame()")
        def swipe(label, release=False):
            box = dialog.bounding_box()
            start = dialog.evaluate("e=>e.scrollTop")
            # Start in the panel padding to leave any native slider under
            # the other fingers alone, including in the tuning panel.
            x=box["x"]+10
            y=box["y"]+box["height"]*.69
            p={"x":x,"y":y,"id":7}
            before=dialog.evaluate("e=>Array.from(e.querySelectorAll('input'),i=>[i.value,i.checked])")
            touch("Start",*owners,p)
            # Lift early on a short screen, later in an established swipe
            # on a taller one. Keep sending moves from the same finger.
            lift_at=2 if h<=320 else 5
            for j in range(1,8):
                if release and j==lift_at:
                    touch("End",owners.pop())
                p=dict(p,y=y-box["height"]*.045*j)
                touch("Move",*owners,p)
            touch("End",p)
            moved=dialog.evaluate("e=>e.scrollTop")-start
            print(mode,w,h,label,"lift at" if release else "fingers",lift_at if release else len(owners)+1,"moved",moved,flush=True)
            assert dialog.is_visible()
            assert dialog.evaluate("e=>Array.from(e.querySelectorAll('input'),i=>[i.value,i.checked])")==before
            if args.baseline:
                assert moved==0
            elif release:
                expected=min(box["height"]*.315,dialog.evaluate("e=>e.scrollHeight-e.clientHeight")-start)
                assert expected>40 and abs(moved-expected)<5,(mode,w,h,label,moved,expected)
            else:
                assert moved>40,(mode,w,h,label,moved)

        for w,h in ([(400,320)] if args.baseline else flight["SIZES"]):
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            if args.capture:
                page.evaluate("advanceGraphics([2,80,true])")
            owners = [point(page.locator(".road-pedal.brake"), 1)] if road else [
                point(page.locator(".flight-stick"), 1, .75), point(page.locator(".rudder-pedal"), 2, .25)]
            touch("Start", *owners)
            if not road:
                press(button("Flight menu"))
            press(button("Driving controls" if road else "Flight control settings"))
            assert dialog.is_visible()
            dialog.evaluate("e=>e.scrollTop=0")
            swipe("settings",args.lift)
            if args.capture:
                page.screenshot(path=args.capture/f"{mode}-swipe-{w}x{h}.png")
            if road and not args.lift:
                press(button("Vehicle tuning"))
                assert dialog.get_attribute("aria-label")=="Vehicle tuning"
                swipe("tuning")
            if owners:
                press(button("Done"))
                touch("End")
            else:
                button("Done").tap()
            assert not dialog.is_visible()
        page.close()
        assert not errors,errors[:4]
        return
    page.evaluate("stepFrame()")
    page.evaluate("permission='granted'")
    for i, (w, h) in enumerate(flight["SIZES"]):
        page.set_viewport_size({"width":w, "height":h})
        page.evaluate("v=>advanceGraphics([4,60,v])", bool(args.capture))
        owners = [point(page.locator(".road-pedal.brake"), 1)] if road else [
            point(page.locator(".flight-stick"), 1, .75), point(page.locator(".rudder-pedal"), 2, .25)]
        touch("Start", *owners)
        if not road:
            press(button("Flight menu"))
        press(button("Driving controls" if road else "Flight control settings"))
        assert dialog.is_visible()
        layout = "Larger controls" if road else "Larger flight controls"
        box = checkbox(layout)
        if i == 0:
            # A swipe back to the same checkbox must not activate it.
            center(box)
            finger = point(box, 7)
            touch("Start", *owners, finger)
            touch("Move", *owners, dict(finger, x=finger["x"]-40))
            touch("Move", *owners, finger)
            touch("End", finger)
            assert not box.is_checked()
            toggle("Center on first touch", "centerOnTouch", text=True)
            toggle("Keep driving controls visible" if road else "Keep flight controls visible",
                   "keepControls" if road else "keepDeck")
            if road:
                toggle("One-thumb driving", "joystick")
            else:
                toggle("Center rudder on touch", "centerRudder")
                if mode == "jet":
                    toggle("Flare assist", "jetFlareAssist", text=True)
        toggle(layout, "large", text=i % 2 == 1)
        if i == 0:
            press(button("Enable tilt"))
            button("Recenter").wait_for(timeout=15000)
            page.evaluate("pose(13,15)")
            page.wait_for_function("!document.querySelector('.tilt-meter span:last-child').textContent.startsWith('0%')",
                                   polling=50, timeout=10000)
            if not road:
                press(button("Roll only"))
                press(button("Pitch only"))
            press(button("Recenter"))
            assert all(v == "0%" for v in dialog.locator(".tilt-meter span:last-child").all_text_contents())
            press(button("Turn off tilt"))
            assert button("Enable tilt").is_visible()
            press(button("Connect gamepad"))
            toggle("Hide touch pads with gamepad", "compactGamepad")
            press(button("Disconnect gamepad"))
            assert button("Connect gamepad").is_visible()
        center(box)
        if args.capture:
            page.screenshot(path=args.capture/f"{mode}-layout-{w}x{h}.png")
        press(button("Reset defaults"))
        assert not box.is_checked()
        if i == 0:
            touch("End")
            center(box)
            box.tap()
            assert box.is_checked()
            box.press("Space")
            assert not box.is_checked()
            button("Done").tap()
            page.evaluate("settle()")
        else:
            press(button("Done"))
            touch("End")
        assert not dialog.is_visible()
        print(mode, w, h, "layout saved, reset and closed", flush=True)
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--mode", choices=motion["SCENES"])
    cli.add_argument("--picker", action="store_true")
    cli.add_argument("--scroll", action="store_true")
    cli.add_argument("--lift", action="store_true",help="Lift a held control as a swipe begins")
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for scene in [args.mode] if args.mode else motion["SCENES"]:
                check(browser, args, scene)
        finally:
            browser.close()
