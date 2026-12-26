"""Check a real pinch, drag and zoom reset at the wheel and in both cockpits."""
import argparse
from math import dist
from pathlib import Path
import runpy
import shutil
from time import time

from playwright.sync_api import sync_playwright

chase = runpy.run_path(str(Path(__file__).with_name("check-chase.py")))
quality, layout = chase["quality"], chase["layout"]
PANEL = """()=>{
  const canvas=document.querySelector('.sim-stage canvas'), b=canvas.getBoundingClientRect();
  for (const fx of [.5,.35,.65]) for (const fy of [.45,.5,.4,.55,.3,.6,.25,.65,.7]) {
    const x=Math.round(b.left+b.width*fx), y=Math.round(b.top+b.height*fy);
    if([-25,0,25].every(d=>document.elementFromPoint(x+d,y)===canvas))return [x,y];
  }
  throw Error('No room to pinch');
}"""


def check(browser, args, mode):
    drive = mode == "driver"
    path = "/?city&vehicle=integra" if drive else "/jet.html" if mode == "jet" else "/aircraft.html"
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    runway = args.runway and not drive
    panel = "" if runway else layout["FULL_PANEL"]
    page.add_init_script(layout["DRIVER"] + panel + quality["PROBE"] + chase["PROBE"])
    cdp = page.context.new_cdp_session(page)
    page.goto(f"http://127.0.0.1:{args.port}{path}")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def touch(kind, *points, stamp=None):
        data = {"type": "touch"+kind, "touchPoints": list(points)}
        if stamp:
            data["timestamp"] = stamp
        cdp.send("Input.dispatchTouchEvent", data)

    def frame(render=False):
        page.evaluate("draw=>advanceGraphics([1,50,draw])", render)
        return page.evaluate("()=>[Math.round(360/Math.PI*Math.atan(1/projection[0])*100)/100,bearing]")

    if runway:
        tap("Runway" if mode == "skyhawk" else "Fly manually")
        page.evaluate("stepFrame()")
        tap("Camera views")
    tap("Driver" if drive else "Cockpit")
    frame()
    sizes = chase["SIZES"] if drive or runway else [(390, 844), (568, 320)]
    if args.baseline:
        sizes = [(390, 844)]
    for w, h in sizes:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        page.locator(".sim-stage canvas").dispatch_event("dblclick")
        lens, facing = frame()
        # The projection matrix measures apparent size directly, even when
        # the two cameras start at different fields of view.
        original = page.evaluate("projection[0]")
        x, y = page.evaluate(PANEL)

        def point(offset, finger):
            return {"x": x+offset, "y": y, "id": finger}

        steering = []
        if drive:
            wheel = page.locator(".road-wheel")
            box = wheel.bounding_box()
            steering = [{"x": box["x"]+box["width"]*.78, "y": box["y"]+box["height"]/2, "id": 1}]
        elif runway:
            pedal = page.locator(".rudder-pedal")
            box = pedal.bounding_box()
            steering = [{"x": box["x"]+box["width"]*.85, "y": box["y"]+box["height"]/2, "id": 1}]
        touch("Start", *steering, point(-25, 2), point(25, 3))
        touch("Move", *steering, point(-45, 2), point(45, 3))
        page.evaluate("settle()")
        zoom, after = frame(bool(args.capture))
        shift = dist(facing,after)
        magnification = page.evaluate("projection[0]") / original
        print(mode, w, h, "field", lens, zoom, "scale", round(magnification, 4),
              "direction change", round(shift, 6), flush=True)
        if args.baseline:
            assert zoom == lens and shift > .01
            break
        assert abs(magnification-90/50)<.001 and shift < .001, (magnification, facing, after)
        if runway:
            assert int(pedal.get_attribute("aria-valuenow")) > 45
        if drive:
            assert int(wheel.get_attribute("aria-valuenow"))>40
        if args.capture:
            page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
        touch("End")
        assert abs(frame()[0]-zoom)<.1
        if runway:
            assert pedal.get_attribute("aria-valuenow") == "0"
        if drive:
            assert wheel.get_attribute("aria-valuenow") == "0"
        touch("Start", point(0, 1))
        touch("Move", point(45, 1))
        touch("End")
        assert dist(frame()[1],facing)>.02
        stamp = time()
        for n in range(2):
            touch("Start", point(0, 1), stamp=stamp+.14*n)
            touch("End", stamp=stamp+.14*n+.04)
        reset, front = frame()
        assert abs(reset-lens)<.1 and dist(facing,front)<.001, (reset, lens, front, facing)
        page.mouse.move(x, y)
        page.mouse.wheel(0, -100)
        page.evaluate("settle()")
        assert frame()[0]<lens
    if not args.baseline:
        if runway:
            tap("Camera views")
        tap("Chase" if drive else "Orbit")
        frame()
        if runway:
            tap("Camera views")
        tap("Driver" if drive else "Cockpit")
        assert frame()[0] == lens
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--runway", action="store_true", help="Check both cockpits with rudder held on the runway")
    parser.add_argument("--baseline", action="store_true")
    parser.add_argument("--mode", choices=["driver", "skyhawk", "jet"])
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    modes = ["driver"] if args.baseline else [args.mode] if args.mode else ["skyhawk", "jet", "driver"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in modes:
                check(browser, args, mode)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
