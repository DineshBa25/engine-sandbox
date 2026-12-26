"""Keep a flight slider at the pilot's last setting through interruptions."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

rotation = runpy.run_path(str(Path(__file__).with_name("check-touch-rotation.py")))
flight = rotation["flight"]


def check(browser, args, mode):
    jet = mode == "jet"
    context = browser.new_context(viewport={"width": 400, "height": 320}, is_mobile=not args.mouse,
                                  has_touch=not args.mouse, reduced_motion="reduce")
    other = context.new_page() if args.switch_tab else None
    page = context.new_page()
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] +
                         (flight["layout"]["FULL_PANEL"] if args.hangar or args.dialogs or args.hide_ui else "") +
                         ("localStorage.setItem('sim.flight-controls.v1','{\"fineLevers\":true}');"
                          if args.fine else ""))
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    if other:
        cdp.send("Emulation.setFocusEmulationEnabled", {"enabled": False})
        page.evaluate("window.blurs=0;window.addEventListener('blur', e=>{if(e.isTrusted) blurs++})")

    def tap(name):
        key = page.get_by_role("button", name=name, exact=True)
        key.click() if args.mouse else key.tap()
        page.evaluate("settle()")

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")

    def gesture(event, *points):
        if args.mouse:
            if points:
                page.mouse.move(points[0]["x"], points[0]["y"])
            if event == "Start":
                page.mouse.down()
            elif event == "End":
                page.mouse.up()
        else:
            cdp.send("Input.dispatchTouchEvent", {"type": "touch"+event, "touchPoints": list(points)})
        page.evaluate("settle()")

    def point(slider, fraction):
        box = slider.bounding_box()
        return {"x": box["x"]+box["width"]*fraction, "y": box["y"]+box["height"]/2, "id": 1}

    power = "Thrust" if jet else "Throttle"
    levels = [power]
    if args.hangar:
        if not jet and not args.baseline:
            levels.extend(["Mixture", "Pitch trim"])
    else:
        tap("Fly manually" if jet else "Runway")
        page.locator(".flight-stick").wait_for()
        page.evaluate("stepFrame()")

    if args.dialogs or args.hide_ui:
        slider = page.get_by_role("slider", name=power, exact=True)

        def interrupted(label, photo=None):
            button = page.get_by_role("button", name=label, exact=True)
            assert button.is_visible(), label
            gesture("Start", point(slider, .3))
            held = point(slider, .5)
            gesture("Move", held)
            before = int(slider.input_value())
            assert 0 < before < 100, before
            if args.mouse:
                # Open without releasing the mouse button on the slider.
                button.evaluate("el=>el.click()")
            else:
                flight["tap_while_holding"](page, cdp, [held], button)
            if args.hide_ui:
                restore = page.get_by_role("button", name="Show controls", exact=True)
                assert restore.is_visible() and not slider.is_visible()
                if args.mouse:
                    restore.evaluate("el=>el.click()")
                else:
                    flight["tap_while_holding"](page, cdp, [held], restore)
                assert slider.is_visible()
            else:
                modal = page.locator("dialog[open]")
                modal.wait_for(timeout=15000)
                if label == "Details" and not args.mouse:
                    close = modal.get_by_role("button", name="Close", exact=True)
                    flight["tap_while_holding"](page, cdp, [held], close)
                else:
                    page.keyboard.press("Escape")
                modal.wait_for(state="detached", timeout=15000)
            page.evaluate("settle()")
            assert int(slider.input_value()) == before
            gesture("Move", point(slider, .95))
            after = int(slider.input_value())
            gesture("End")
            print(mode, label, "held", before, "moved", after, flush=True)
            if args.baseline:
                assert after > before
                return
            assert before == after == int(slider.input_value())
            if photo:
                page.evaluate("advanceGraphics([3, 60, true])")
                page.screenshot(path=photo)
            gesture("Start", point(slider, .72))
            gesture("Move", point(slider, .08))
            gesture("End")
            assert int(slider.input_value()) < before
            low = int(slider.input_value())
            slider.focus()
            page.keyboard.press("ArrowRight")
            assert int(slider.input_value()) == low + 1
            slider.blur()

        label = "Hide UI" if args.hide_ui else "Flight control settings"
        if args.capture:
            for w, h in flight["SIZES"]:
                resize(w, h)
                interrupted(label, args.capture / f"{mode}-thrust-{w}x{h}.png")
            resize(400, 320)
        else:
            interrupted(label)
        if not args.baseline and jet and args.dialogs:
            if args.hangar:
                tap("Engine")
                interrupted("Details")
            else:
                interrupted("Open city map")
        context.close()
        assert not errors, errors[:5]
        return

    for name in levels:
        if name == "Mixture":
            tap("Controls")
        slider = page.get_by_role("slider", name=name, exact=True)

        def value():
            return float(slider.input_value())

        resize(400, 320)
        sizes = [(400, 320)] if other else rotation["TURNS"][:1]
        if not args.hangar and not args.baseline:
            sizes = rotation["TURNS"]
        for w, h in sizes:
            if other:
                resize(w, h)
            start = point(slider, .35)
            gesture("Start", start)
            gesture("Move", dict(start, x=start["x"]+18))
            held = value()
            assert -6 < held < 6 if name == "Pitch trim" else 20 < held < 90, (name, held)
            if other:
                before = page.evaluate("blurs")
                other.bring_to_front()
                page.wait_for_function("!document.hasFocus()", polling=50, timeout=10000)
                assert page.evaluate("blurs") == before + 1
                page.bring_to_front()
                page.wait_for_function("document.hasFocus()", polling=50, timeout=10000)
                page.evaluate("settle()")
            else:
                resize(w, h)
            resumed = value()
            gesture("Move", dict(start, x=start["x"]+(61 if other else 21)))
            moved = value()
            gesture("End")
            print(mode, name, w, h, "before, resumed, moved, released", held, resumed, moved, value())
            if args.baseline:
                assert held != value()
                break
            assert held == resumed == moved == value()
            if args.capture:
                page.evaluate("advanceGraphics([5,50,true])")
                page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
            # A fresh gesture and the keyboard must still operate the same control.
            gesture("Start", point(slider, .08))
            gesture("End")
            low = value()
            assert low < held
            slider.focus()
            page.keyboard.press("ArrowRight")
            assert value() == low + (.25 if name == "Pitch trim" else 1)
            if args.hangar:
                resize(400, 320)
                assert slider.evaluate("e=>document.activeElement===e")
            slider.blur()
    context.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--mode", choices=["aircraft", "jet"])
    cli.add_argument("--hangar", action="store_true")
    cli.add_argument("--switch-tab", action="store_true")
    cli.add_argument("--mouse", action="store_true")
    interrupts = cli.add_mutually_exclusive_group()
    interrupts.add_argument("--dialogs", action="store_true", help="Open a modal during a thrust drag")
    interrupts.add_argument("--hide-ui", action="store_true", help="Hide and restore a held lever")
    cli.add_argument("--fine", action="store_true", help="Use relative levers in an interruption check")
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.fine and not (args.dialogs or args.hide_ui):
        cli.error("--fine requires --dialogs or --hide-ui")
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["aircraft", "jet"]:
                check(browser, args, mode)
        finally:
            browser.close()
