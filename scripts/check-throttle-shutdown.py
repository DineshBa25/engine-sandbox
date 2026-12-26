"""Check that switching off the car requires fresh accelerator input."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + """
      window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".sim-stage canvas").first.wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    gas = page.locator(".road-pedal.throttle")

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    def tap(label):
        button(label).tap(timeout=20000)
        page.evaluate("settle()")

    def advance(render=False, steps=6):
        page.evaluate("args=>advanceGraphics(args)", [steps, 60, render])
        return page.evaluate("""()=>[car.running,car.throttleTarget,
          +document.querySelector('.road-pedal.throttle').ariaValueNow]""")

    def send(action, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+action, "touchPoints": list(points)})
        page.evaluate("settle()")

    def touch(action, level=None, pedal=gas):
        if level is None:
            send(action)
            return
        rect = pedal.bounding_box()
        point = {"id": 1, "x": rect["x"] + rect["width"]/2,
                 "y": rect["y"] + 12 + (rect["height"]-24)*(1-level/100)}
        send(action, point)
        return point

    def ignition(label, held):
        rect = button(label).bounding_box()
        target = {"id": 2, "x": rect["x"]+rect["width"]/2, "y": rect["y"]+rect["height"]/2}
        send("Start", held, target)
        send("End", target)

    def start_on_brake(photo=None):
        brake = touch("Start", 100, page.locator(".road-pedal.brake"))
        assert advance(steps=10) == off and page.evaluate("car.brake===100")
        ignition("Start engine", brake)
        started = advance(bool(photo), steps=4)
        assert page.evaluate("car.brake===100")
        if photo:
            page.screenshot(path=photo)
        if started[0]:
            ignition("Stop engine", brake)
            assert advance() == off and page.evaluate("car.brake===100")
        touch("End")
        advance(steps=10)
        assert page.evaluate("car.brake===0")
        return started

    tap("Select Neutral")
    tap("Driving controls")
    page.get_by_role("checkbox", name="Hold throttle after release").check()
    tap("Done")
    advance()
    assert page.evaluate("car.transmission==='N'")
    if args.brake_tap:
        for w, h in [(400, 320)] if args.baseline else SIZES:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            for key in ("s", "ArrowDown"):
                touch("Start", 50)
                touch("End")
                assert advance() == [True, 50, 50]
                if key == "ArrowDown":
                    # A focused slider uses the arrow for a five-point adjustment.
                    gas.focus()
                    page.keyboard.press(key)
                    assert advance() == [True, 45, 45]
                    gas.blur()
                # Neither brake event is sampled by the simulation loop.
                page.keyboard.press(key)
                page.evaluate("settle()")
                shown = gas.get_attribute("aria-valuenow")
                resumed = advance(bool(args.capture and key == "ArrowDown"))
                print(w, h, key, "after brake tap", shown, resumed, flush=True)
                value = (45 if key == "ArrowDown" else 50) if args.baseline else 0
                assert shown == str(value) and resumed == [True, value, value]
                assert page.evaluate("car.brake===0")
            if args.capture:
                page.screenshot(path=args.capture / f"brake-tap-{w}x{h}.png")
        page.close()
        assert not errors, errors[:5]
        return
    off = [False, 0, 0]
    if args.contact_baseline:
        started = start_on_brake()
        print("Brake held, tapped Start", started, flush=True)
        assert started == off
        held = touch("Start", 75)
        assert advance() == [True, 75, 75]
        ignition("Stop engine", held)
        after = advance()
        print("Gas held, tapped Stop", after, flush=True)
        assert after == [True, 75, 75]
        touch("End")
        assert not errors, errors[:5]
        page.close()
        return
    for w, h in [(390, 844)] if args.baseline else SIZES:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        touch("Start", 50)
        touch("End")
        held = advance()
        assert held == [True, 50, 50], (w, h, held)
        tap("Stop engine")
        cut = advance(bool(args.capture))
        if args.capture:
            page.screenshot(path=args.capture / f"off-{w}x{h}.png")
        touch("Start", 50)
        touch("End")
        again = advance()
        print(w, h, "latched", held, "stop", cut, "same pressure", again, flush=True)
        if args.baseline:
            assert cut == [False, 0, 50] and again == cut
        else:
            assert cut == off and again == held
        held = touch("Start", 75)
        assert advance() == [True, 75, 75]
        if args.baseline:
            button("Stop engine").evaluate("e=>e.click()")
        else:
            ignition("Stop engine", held)
            assert advance() == off
        touch("Move", 25)
        moving = advance()
        touch("End")
        print("Moving old finger", moving, flush=True)
        if args.baseline:
            assert moving == [True, 25, 25]
            break
        assert moving == off and advance() == off
        photo = args.capture / f"brake-{w}x{h}.png" if args.capture else None
        assert start_on_brake(photo) == [True, 0, 0], (w, h)
        print("Ignition cycled with full brake", w, h, flush=True)
    if not args.baseline:
        tap("Vehicle tools")
        assert start_on_brake() == [True, 0, 0]
        tap("Road view")
        # Repeat at exactly the same pressure without an intervening frame.
        touch("Start", 50)
        touch("End")
        assert advance() == [True, 50, 50]
        tap("Stop engine")
        touch("Start", 50)
        touch("End")
        assert advance() == [True, 50, 50]
        tap("Stop engine")
        assert advance() == off
        page.keyboard.down("w")
        assert advance() == [True, 100, 0]
        tap("Stop engine")
        page.keyboard.down("w")
        assert advance() == off
        page.keyboard.up("w")
        page.keyboard.down("w")
        assert advance() == [True, 100, 0]
        page.keyboard.up("w")
        tap("Stop engine")
        assert advance() == off
        tap("Start engine")
        # The HUD refreshes every 100 ms and reads the previous frame.
        # Give it two samples while the starter is still cranking.
        assert advance(steps=4)[0] and page.evaluate("car.status==='crank'")
        tap("Stop engine")
        assert advance(steps=4) == off and page.evaluate("car.status==='Off'")
        print("Held W, fresh W and interrupted startup passed", flush=True)
    page.close()
    assert not errors, errors[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--contact-baseline", action="store_true")
    cli.add_argument("--brake-tap", action="store_true", help="Tap a brake key between frames with the throttle latched")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
