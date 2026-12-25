"""Restore camera and flight tools while the stick and rudder stay deflected."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
margins = {(390, 844): [47, 0, 34, 0], (844, 390): [0, 47, 21, 47]}


def check(browser, args, mode):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def advance(draw=False, settle_stick=False):
        # The Skyhawk marker follows the actual control surfaces.
        steps = 24 if settle_stick and mode == "aircraft" else 4
        page.evaluate("v=>advanceGraphics(v)", [steps, 50, draw])

    def point(selector, finger):
        box = page.locator(selector).bounding_box()
        return {"x": box["x"]+box["width"]*.84, "id": finger,
                "y": box["y"]+box["height"]*(.78 if finger == 1 else .5)}

    def axes():
        return page.evaluate("""()=>{
          const stick=document.querySelector('.flight-stick i').style;
          return [Math.round(parseFloat(stick.left)),Math.round(parseFloat(stick.top)),
            Number(document.querySelector('.rudder-pedal').getAttribute('aria-valuenow'))];
        }""")

    tap("Fly manually" if mode == "jet" else "Runway")
    page.evaluate("stepFrame()")
    tap("Camera views")
    tap("Nose")
    tap("Flight menu")
    tap("Flight control settings")
    page.get_by_role("checkbox", name="Keep flight controls visible").check()
    tap("Done")
    advance()
    restore = button("Show tools")
    for compact in [True, False]:
        if not compact:
            tap("Flight menu")
            tap("Full panel")
            advance()
        for w, h in ([(400, 320)] if args.baseline else flight["SIZES"]):
            page.set_viewport_size({"width": w, "height": h})
            safe = margins.get((w, h), [0]*4)
            cdp.send("Emulation.setSafeAreaInsetsOverride", {
                "insets": dict(zip(["top", "right", "bottom", "left"], safe))})
            page.evaluate("settle()")
            if args.selector:
                points = [point(".flight-stick", 1), point(".rudder-pedal", 2)]
                cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})
                advance(draw=bool(args.capture and compact), settle_stick=True)
                assert min(axes()) > 40 and axes()[0] > 55
                if compact:
                    flight["tap_while_holding"](page, cdp, points, button("Flight menu"))
                flight["tap_while_holding"](page, cdp, points, button("Aircraft"))
                picker = page.get_by_role("dialog", name="Choose aircraft")
                opened = picker.is_visible()
                print(mode, "compact" if compact else "full", w, h, "selector with stick and rudder", opened)
                assert opened != args.baseline
                if opened:
                    assert picker.get_by_role("status").inner_text() == "Flight paused"
                    if compact or mode == "jet":
                        assert not page.locator(".flight-stick").is_visible()
                    if args.capture and compact:
                        page.screenshot(path=args.capture / f"{mode}-{w}x{h}.png")
                    # Count the real link activation without leaving this running flight.
                    link = picker.get_by_role("link")
                    link.evaluate("""e=>{
                      window.transfers=0;
                      e.addEventListener('click', event=>{ event.preventDefault(); transfers++ });
                    }""")
                    flight["tap_while_holding"](page, cdp, points, link)
                    assert page.evaluate("transfers") == 1
                    close = button("Close aircraft selector") if compact else picker.locator("[aria-current=page]")
                    flight["tap_while_holding"](page, cdp, points, close)
                    picker.wait_for(state="detached", timeout=10000)
                    cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [
                        dict(contact, x=contact["x"]-16) for contact in points]})
                    advance(settle_stick=True)
                    assert axes() == [50, 50, 0], axes()
                cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
                if compact and button("Aircraft").is_visible():
                    tap("Flight menu")
                advance(settle_stick=True)
                assert axes() == [50, 50, 0]
                continue
            if compact:
                tap("Flight menu")
            tap("Hide UI")
            assert restore.is_visible()
            page.locator(".flight-stick").evaluate("e=>window.yokeBeforeRestore=e")
            points = [point(".flight-stick", 1), point(".rudder-pedal", 2)]
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})
            advance(settle_stick=True)
            before = axes()
            assert min(before[:2]) > 54 and before[2] > 40, before
            flight["tap_while_holding"](page, cdp, points, restore)
            advance(bool(args.capture))
            restored = not restore.is_visible()
            result = axes()
            print(mode, "compact" if compact else "full", w, h, "restored", restored, before, result)
            assert restored != args.baseline and result == before
            assert page.locator(".flight-stick").evaluate("e=>e===window.yokeBeforeRestore")
            if restored and compact:
                assert button("Camera views").is_visible() and not page.locator(".hud-menu").is_visible()
                view = page.evaluate(flight["SIGHT"], safe)
                assert not view["errors"] and not view["horizon"], view
            if restored and not compact:
                assert page.locator(".sim-header").is_visible()
            if args.capture:
                panel = "compact" if compact else "full"
                page.screenshot(path=args.capture / f"{mode}-{panel}-{w}x{h}.png")
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [points[1]]})
            advance()
            assert axes() == [*before[:2], 0], axes()
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            advance(settle_stick=True)
            assert axes() == [50, 50, 0], axes()
            if not restored:
                tap("Show tools")
            # Pause and resume with both old contacts still down. Pause should
            # clear these axes, while restoring tools above should keep them.
            points = [point(".flight-stick", 1), point(".rudder-pedal", 2)]
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})
            advance(settle_stick=True)
            assert min(axes()) > 40 and axes()[0] > 55
            flight["tap_while_holding"](page, cdp, points, button("Pause"))
            advance()
            paused = button("Resume").is_visible()
            print(mode, w, h, "pause with stick and rudder", paused)
            assert paused == (compact or not args.baseline)
            if paused:
                flight["tap_while_holding"](page, cdp, points, button("Resume"))
                advance(settle_stick=True)
                assert button("Pause").is_visible() and axes() == [50, 50, 0], axes()
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            advance(settle_stick=True)
            assert axes() == [50, 50, 0]
    page.close()
    assert not errors, errors[:4]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--selector", action="store_true", help="Check the aircraft chooser with other contacts held")
    cli.add_argument("--mode", choices=["jet", "aircraft"])
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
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
