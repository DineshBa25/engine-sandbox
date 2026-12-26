"""Operate the runway starters with one finger still on the wheel brake."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args, mode):
    jet = mode == "jet"
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    if args.idle=="fine":
        page.add_init_script("localStorage.setItem('sim.flight-controls.v1',JSON.stringify({fineLevers:true}))")
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def advance(n=3, photo=False):
        page.evaluate("v=>advanceGraphics(v)", [n, 100, photo])

    def speeds():
        label = page.locator(".jet-start")
        text = label.locator("b").text_content()
        shaft, values = text.split()
        left, right = map(int, values.rstrip("%").split("/"))
        assert shaft in ("N1", "N2") and min(left, right) >= 0 and max(left, right) <= 100
        assert label.evaluate("""e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1 &&
            parseFloat(getComputedStyle(e).opacity)===1""")
        kind = "core" if shaft == "N2" else "fan"
        assert f"Left {kind} {left}%, right {kind} {right}%" in label.get_attribute("aria-label")
        print("Starting", shaft, left, right, flush=True)
        return shaft, left, right

    def jet_off():
        tap("Stop left engine")
        tap("Stop right engine")

    page.evaluate("stepFrame()")
    if jet:
        jet_off()
    tap("Fly manually" if jet else "Runway")
    page.evaluate("stepFrame()")
    advance()
    pedal = page.locator(".toe-brake")
    starter = "Start engines" if jet else "Start engine"
    for compact in [True, False]:
        if not compact:
            tap("Flight menu")
            tap("Full panel")
            advance()
        for w, h in flight["SIZES"] if compact else [(400, 320), (1366, 768)]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            advance()
            if jet and args.idle:
                # One small keyboard correction leaves 0.312% thrust.
                # The starter still requires actual idle, even in fine mode.
                power = page.get_by_role("slider", name="Thrust", exact=True)
                reading = page.locator(".sim-slider output").first
                assert button(starter).is_visible() and power.input_value()=="0"
                page.keyboard.down("Shift")
                page.keyboard.down("w")
                page.evaluate("advanceGraphics([1,40,false])")
                page.keyboard.up("w")
                page.keyboard.up("Shift")
                advance(3, bool(compact and args.capture))
                prompt = page.get_by_text("Idle thrust", exact=True)
                print("idle",args.idle,w,h,power.input_value(),reading.text_content(),prompt.count(),flush=True)
                assert prompt.is_visible() and not button(starter).count()
                if compact and args.capture:
                    page.screenshot(path=args.capture/f"{args.idle}-{w}x{h}.png")
                if args.baseline:
                    assert power.input_value()=="0" and reading.text_content()=="0%"
                else:
                    assert power.input_value()=="1" and reading.text_content()=="<1%"
                    assert power.get_attribute("aria-valuetext")=="Less than 1%"
                track=power.bounding_box()
                y=track["y"]+track["height"]/2
                if args.idle=="fine":
                    grip={"x":track["x"]+track["width"]/2,"y":y,"id":2}
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[grip]})
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{**grip,"x":grip["x"]-22}]})
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
                else:
                    page.touchscreen.tap(track["x"]+2,y)
                advance()
                if args.baseline:
                    assert not button(starter).count() and prompt.is_visible()
                    print("known idle lock reproduced",args.idle,flush=True)
                    assert not errors,errors[:5]
                    page.close()
                    return
                assert power.input_value()=="0" and reading.text_content()=="0%"
                assert button(starter).is_visible() and not prompt.count()
            box = pedal.bounding_box()
            brake = {"x": box["x"] + box["width"]*.88, "y": box["y"] + box["height"]*.5, "id": 1}
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [brake]})
            advance()
            pressure = int(pedal.get_attribute("aria-valuenow"))
            assert pressure >= 80, (mode, w, h, pressure, box)

            def second(name):
                flight["tap_while_holding"](page, cdp, [brake], button(name))
                assert int(pedal.get_attribute("aria-valuenow")) == pressure

            second(starter)
            advance(4, bool(args.capture and not args.idle))
            active = not button(starter).count()
            print(mode, w, h, "compact", compact, "pressure", pressure, "started", active, flush=True)
            if args.baseline:
                assert not active and not errors, errors[:4]
                page.close()
                return
            assert active and int(pedal.get_attribute("aria-valuenow")) == pressure
            if args.capture and not args.idle:
                name = mode if compact else mode+"-panel"
                page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
            if compact:
                view = page.evaluate(flight["SIGHT"], [0]*4)
                assert not view["errors"] and not view["horizon"], view
            if jet:
                if compact:
                    phase, left, right = speeds()
                    if (w, h) == (400, 320):
                        assert phase == "N2" and 0 < left == right < 20
                        advance(28, bool(args.capture and not args.idle))
                        phase, left, right = speeds()
                        assert phase == "N1" and 0 < left == right < 19
                        if args.capture and not args.idle:
                            page.screenshot(path=args.capture / f"jet-fans-{w}x{h}.png")
                    if (w, h) == (1366, 768):
                        advance(160)
                        assert button("Release park").is_visible() and not page.locator(".jet-start").count()
                    assert int(pedal.get_attribute("aria-valuenow")) == pressure
                else:
                    assert "Starting" in page.locator(".flight .status").inner_text()
            else:
                if compact:
                    assert button("Release park").is_visible()
                    second("Flight menu")
                second("Stop engine")
                assert button(starter).is_visible()
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            advance()
            assert pedal.get_attribute("aria-valuenow") == "0"
            if jet:
                if compact:
                    tap("Flight menu")
                tap("Flight control settings")
                jet_off()
                tap("Done")
                advance()
                assert button(starter).is_visible()
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--mode", choices=["aircraft", "jet"])
    cli.add_argument("--idle", choices=["direct","fine"], help="Restore true idle from fractional thrust")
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
