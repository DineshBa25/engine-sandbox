"""Check the chase camera against the actual slope, speed strip and controls."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

folder = Path(__file__).parent
chase = runpy.run_path(str(folder / "check-chase.py"))
grade = runpy.run_path(str(folder / "check-neutral-grade.py"))
# Project the local road tangent at the horizontal center of the view.
# The bearing is the backward axis of the camera used for the rendered draw.
MEASURE = """()=>{
  const [x,y,z]=bearing;
  const alignment=(x*Math.cos(pose.heading)+z*Math.sin(pose.heading))/Math.hypot(x,z);
  const angle=Math.asin(y)+Math.atan(Math.tan(pose.pitch)*alignment);
  const [zoom,offset]=projection;
  const stage=document.querySelector('.converter-stage canvas').getBoundingClientRect();
  const strip=document.querySelector('.road-tape').getBoundingClientRect();
  const horizon=stage.top+stage.height*(1+offset-zoom*Math.tan(angle))/2;
  return {angle:Math.round(angle*1800/Math.PI)/10, horizon:Math.round(horizon),
          gap:Math.round(horizon-strip.bottom), pitch:pose.pitch, speed:car.vehicleSpeed};
}"""


def check(browser, args, uphill):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(chase["layout"]["DRIVER"] + chase["quality"]["PROBE"] +
                         grade["ROAD"] + chase["PROBE"] +
                         ("startOnHill(true)" if uphill else "startOnHill(false)"))
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap(timeout=25000)
        page.evaluate("settle()")

    def sample():
        page.evaluate("window.bearing=null;window.projection=null")
        page.evaluate("roll([4,true])")
        return page.evaluate(MEASURE)

    tap("Parking brake")
    page.evaluate("roll([16,false])")
    name = "uphill" if uphill else "downhill"
    for w, h in ([(400, 320), (320, 480)] if args.baseline else chase["SIZES"]):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        view = sample()
        print(name, w, h, view)
        assert abs(view["pitch"]) > .1 and view["speed"] == 0, view
        if args.capture:
            page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
        if args.baseline:
            assert view["gap"] < 0, view
        else:
            assert 14 < view["angle"] < 15 and view["gap"] >= 4, view
            sight = page.evaluate(grade["sight"], [0]*4)
            assert not sight["errors"] and sight["center"] == 0, sight
    if not args.baseline:
        page.evaluate("reads=0")
        page.evaluate("roll([50,false])")
        assert page.evaluate("reads") == 0
        tap("Driver")
        page.evaluate("roll([4,false])")
        tap("Chase")
        assert sample() == view
    assert not errors, errors[:4]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for uphill in ([True] if args.baseline else [True, False]):
                check(browser, args, uphill)
        finally:
            browser.close()
