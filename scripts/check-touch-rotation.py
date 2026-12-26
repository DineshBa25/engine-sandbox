"""Rotate during a live two- or three-finger gesture. A stale drag must never set power."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
TURNS = [(320, 480), (400, 320), (320, 568), (568, 320), (390, 844), (844, 390),
         (768, 1024), (1366, 768)]


def check(browser, args, mode):
    road = mode == "road"
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + """
        localStorage.setItem("sim.road-controls.v1",JSON.stringify({holdThrottle:true,holdBrake:true}));
        window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
    """)
    path = "?city&vehicle=integra" if road else mode+".html"
    page.goto(f"http://127.0.0.1:{args.port}/{path}")
    if road:
        page.locator(".road-wheel").wait_for()
    else:
        name = "Runway" if mode == "aircraft" else "Fly manually"
        page.get_by_role("button", name=name, exact=True).tap()
        page.locator(".flight-stick").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def point(selector, i, x, y):
        b = page.locator(selector).bounding_box()
        return {"id": i, "x": b["x"]+b["width"]*x, "y": b["y"]+b["height"]*y}

    def touch(kind, points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": points})
        page.evaluate("settle()")

    def axes(draw=False):
        page.evaluate("v=>advanceGraphics(v)", [24 if mode == "aircraft" else 5, 50, draw])
        return page.evaluate("""road=>{
          const value=s=>Number(document.querySelector(s).getAttribute('aria-valuenow'));
          if(road) return [value('.road-wheel'),value('.road-pedal.throttle'),value('.road-pedal.brake')];
          const yoke=document.querySelector('.flight-stick i').style;
          return [Math.round(parseFloat(yoke.left))-50,Math.round(parseFloat(yoke.top))-50,
                  value('.rudder-pedal'),value('.toe-brake')];
        }""", road)

    for index, (w, h) in enumerate(TURNS[:1] if args.baseline else TURNS):
        gas = index % 2 == 0
        if road:
            pedal = ".road-pedal." + ("throttle" if gas else "brake")
            points = [point(".road-wheel", 1, .78, .5), point(pedal, 2, .5, .62)]
        else:
            points = [point(".flight-stick", 1, .85, .78), point(".rudder-pedal", 2, .8, .5),
                      point(".toe-brake", 3, .8, .5)]
        touch("Start", points)
        before = axes()
        if road:
            assert before[0] > 20 and 10 < before[1 if gas else 2] < 80, before
        else:
            assert min(before) > 4, before
        # A same-orientation height change, like a browser toolbar moving,
        # should not break an absolute drag.
        if index == 0:
            page.set_viewport_size({"width": 400, "height": 324})
            page.evaluate("settle()")
            assert axes() == before
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        rotated = axes()
        touch("Move", [dict(p, y=p["y"]+3) for p in points])
        moved = axes()
        touch("End", [])
        released = axes(bool(args.capture))
        print(mode, w, h, "held", before, "rotated", rotated, "moved", moved, "released", released)
        if args.baseline:
            assert any(rotated) and (not road or released[1] == 100)
        else:
            assert not any(rotated + moved + released)
            if road:
                assert page.evaluate("car.throttleTarget===0 && car.brake===0")
        if args.capture:
            page.screenshot(path=args.capture / f"{mode}-{w}x{h}.png")
    page.close()
    assert not errors, errors[:4]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--mode", choices=["road", "aircraft", "jet"], required=True)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args, args.mode)
        finally:
            browser.close()
