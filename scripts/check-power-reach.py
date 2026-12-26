"""Check the larger direct power target with the yoke and rudder held."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args, mode):
    jet = mode == "jet"
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True, has_touch=True,
                            reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def touch(kind, points):
        cdp.send("Input.dispatchTouchEvent", {"type":"touch"+kind, "touchPoints":points})
        # Skyhawk displays actual aileron deflection, including servo travel.
        frames = 16 if not jet and (kind == "Start" or not points) else 3
        page.evaluate("n=>advanceGraphics([n,50,false])", frames)
        return read()

    def read():
        return (int(power.input_value()), round(yoke.locator("i").evaluate("e=>parseFloat(e.style.left)")),
                int(rudder.get_attribute("aria-valuenow")))

    def point(el, index, x):
        r = el.bounding_box()
        return {"x":r["x"]+r["width"]*x, "y":r["y"]+r["height"]*.5, "id":index}

    tap("Fly manually" if jet else "Runway")
    page.evaluate("stepFrame()")
    yoke = page.locator(".flight-stick")
    rudder = page.locator(".rudder-pedal")
    power = page.get_by_role("slider", name="Thrust" if jet else "Throttle", exact=True)
    card = page.locator(".hud-power .sim-slider")
    size = card.bounding_box()
    assert power.bounding_box()["height"] == 27
    tap("Flight menu")
    tap("Flight control settings")
    for name in ["Larger flight controls", "Swap yoke side"]:
        page.get_by_role("checkbox", name=name, exact=True).check()
    tap("Done")
    page.evaluate("advanceGraphics([3,50,false])")
    assert card.bounding_box()["height"] == size["height"]
    for i, (w, h) in enumerate(flight["SIZES"]):
        page.set_viewport_size({"width":w, "height":h})
        page.evaluate("settle()")
        if not args.baseline:
            command = page.locator(".hud-power > button")
            assert command.count() == 1
            assert command.evaluate("""b=>{
              const r=b.getBoundingClientRect();
              return r.height>=44 && r.width>=44 && b.scrollHeight<=b.clientHeight &&
                [2,r.height-2].every(y=>b.contains(document.elementFromPoint(r.x+r.width/2,r.y+y)));
            }"""), (mode,w,h,command.bounding_box())
        axes = [point(yoke, 1, .8), point(rudder, 2, .8)]
        target = power.bounding_box()
        face = card.bounding_box()

        def lever(x):
            # Start on the label and regrip at the bottom of the range.
            dy = target["height"]-2 if x == .4 or x == .01 else 2
            y = face["y"]+8 if args.baseline else target["y"]+dy
            return dict(point(power, 3, x), y=y)

        touch("Start", [lever(.25)] if i%2 else axes)
        low = touch("Start", [*axes, lever(.25)])
        high = touch("Move", [*axes, lever(.8)])
        print(mode, w, h, "target", target["height"], "card", face["height"], low, high, flush=True)
        if args.baseline:
            assert target["height"] == 27 and low[0] == high[0] == 0
            touch("End", [])
            break
        assert target["height"] >= 44 and target["y"] >= face["y"]
        assert target["y"]+target["height"] <= face["y"]+face["height"]+.1
        assert 10 < low[0] < 35 and 70 < high[0] < 95
        assert low[1:] == high[1:] and high[1] > 60 and high[2] > 40
        for name in ["Camera views", "Nose"]:
            flight["tap_while_holding"](page, cdp, [*axes, lever(.8)], button(name))
            assert read() == high
        page.evaluate("v=>advanceGraphics([3,50,v])", bool(args.capture))
        view = page.evaluate(flight["SIGHT"], [0]*4)
        assert not view["horizon"] and not view["errors"], view
        if args.capture:
            page.screenshot(path=args.capture / f"{mode}-{w}x{h}.png")
        assert touch("End", [lever(.8)]) == high
        partial = touch("Start", [*axes, lever(.4)])
        assert 28 < partial[0] < 50 and partial[1:] == high[1:]
        assert touch("Move", [*axes, lever(.01)])[0] == 0
        assert touch("End", []) == (0, 50, 0)
    assert not errors, errors[:4]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--mode", choices=["jet","aircraft"])
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for name in [args.mode] if args.mode else ["jet", "aircraft"]:
                check(browser, args, name)
        finally:
            browser.close()
