"""Check fresh steering and the brake hold when returning from driving overlays."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

road = runpy.run_path(str(Path(__file__).with_name("check-road-view.py")))
motion = runpy.run_path(str(Path(__file__).with_name("check-motion.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(road["layout"]["DRIVER"] + road["quality"]["PROBE"] + motion["SENSORS"] + """
        window.addEventListener('engine:drivetrain',e=>window.car=e.detail);
        window.steer=(x,gas,shift=false)=>{
          pad.axes[0]=x;
          pad.buttons[7].value=gas;
          pad.buttons[5].pressed=shift;
        };
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    wheel = page.locator(".road-wheel")
    wheel.wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    def advance(n=12, draw=False):
        page.evaluate("args=>advanceGraphics(args)", [n, 70, draw])
        return page.evaluate("[car.throttle,car.brake,car.transmission,+document.querySelector('.road-wheel').ariaValueNow]")

    def device(tilt):
        if tilt:
            return wheel.get_attribute("data-tilt")
        return page.locator(".drive-pad").get_attribute("data-controller")

    def drawer():
        page.locator(".drawer-rail-toggle").tap(timeout=15000)
        page.wait_for_timeout(300)
        page.evaluate("settle()")

    def interrupt(action, tilt):
        if action == "map":
            tap("Open city map")
            tap("Choose aircraft")
            assert advance()[0:3] == [0, 100, "N"]
            tap("Close aircraft selector")
            assert page.get_by_role("button", name="Close city map").is_visible()
        else:
            tap("Vehicle tools")
            if action == "picker":
                tap("Aircraft")
            else:
                drawer()
        page.evaluate("pose(0,-13)" if tilt else "steer(-.78,.84,true)")
        stopped = advance(24)
        assert stopped == [0, 100, "N", 0], stopped
        if action == "map":
            tap("Close city map")
        else:
            if action == "picker":
                tap("Close aircraft selector")
            else:
                drawer()
            tap("Road view")

    # Keep the car in neutral. A shoulder press leaking through the overlay
    # would select first gear and a held trigger would rev the engine.
    tap("Switch to manual")
    advance(4)
    tap("Downshift")
    advance(4)
    tap("Start engine")
    assert advance(40)[:3] == [0, 0, "N"]
    page.evaluate("permission='granted'")
    if args.drift:
        # Neither stick's vertical travel nor the aircraft wheel brake is
        # mapped while driving. Leave them displaced through all three holds.
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.axes[1]=.16;
            pad.axes[3]=-.19;
            pad.buttons[0]={pressed:true,value:1};
        }""")
    for tilt in ((False,) if args.drift else (False, True)):
        name = "tilt" if tilt else "gamepad"
        for action in ("map", "picker", "panel"):
            page.set_viewport_size({"width": 390, "height": 844})
            page.evaluate("settle()")
            if device(tilt) != ("true" if tilt else "active"):
                tap("Driving controls")
                if tilt:
                    tap("Enable tilt")
                    page.get_by_role("slider", name="Tilt smoothing").press("Home")
                    page.evaluate("pose(0,0)")
                    tap("Recenter")
                else:
                    tap("Connect gamepad")
                tap("Done")
                advance()
            if args.drift:
                print("Unmapped drift", action, device(False), flush=True)
                if args.baseline:
                    assert device(False) == "centering"
                    page.close()
                    assert not errors, errors[:5]
                    return
                assert device(False) == "active"
            page.evaluate("pose(0,18)" if tilt else "steer(.83,.55)")
            initial = advance(18)
            assert initial[3] > 40 and (tilt or initial[0] >= 45), initial
            interrupt(action, tilt)
            after = advance()
            status = device(tilt)
            print(action, name, status, "before", initial, "after", after, flush=True)
            assert after == [0, 0, "N", 0]
            if args.baseline:
                assert status == ("false" if tilt else "off")
            else:
                assert status == ("true" if tilt else "centering")
                if args.capture and not args.drift and action == "map":
                    for w, h in road["SIZES"]:
                        page.set_viewport_size({"width": w, "height": h})
                        page.evaluate("settle()")
                        assert advance(3, True) == after and device(tilt) == status
                        view = page.evaluate(road["SIGHT"], [0]*4)
                        assert not view["errors"] and not view["center"], view
                        page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
            if tilt:
                page.evaluate("pose(0,-28)")
                if not args.baseline:
                    assert advance()[3] < -30
            else:
                page.evaluate("steer(0,0,true)")
                assert advance() == after
                if not args.baseline:
                    assert device(False) == "centering"
                page.evaluate("steer(0,0)")
                assert advance() == after
                if not args.baseline:
                    assert device(False) == "active"
                    page.evaluate("steer(-.81,.48)")
                    fresh = advance()
                    assert fresh[0] > 35 and fresh[3] < -50, fresh
                    if args.drift and args.capture and action == "map":
                        for w,h in road["SIZES"]:
                            page.set_viewport_size({"width": w, "height": h})
                            page.evaluate("settle()")
                            axes = advance(4, True)
                            view = page.evaluate(road["SIGHT"], [0]*4)
                            print("Fresh steering",w,h,axes,view,flush=True)
                            assert axes[0] > 35 and axes[1] == 0 and axes[3] < -50
                            assert not view["errors"] and not view["center"], view
                            page.screenshot(path=args.capture / f"drift-{w}x{h}.png")
                page.evaluate("steer(0,0)")
                advance()
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--drift", action="store_true")
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
