"""Measure the actual WebGL flight cameras, horizon clearance and manual reset."""
import argparse
from math import atan, degrees, tan, radians
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts = Path(__file__).parent
chase = runpy.run_path(str(scripts / "check-chase.py"))
quality, layout = chase["quality"], chase["layout"]
MEASURE = """()=>{
  const canvas=document.querySelector(".sim-stage canvas");
  const stage=canvas.getBoundingClientRect();
  const [zoom,shift]=projection;
  const [x,y,z]=bearing;
  const level=(1+shift-zoom*y/Math.hypot(x,z))/2;
  const hits=[];
  for (const dx of [-.05,0,.05]) {
    const hit=document.elementFromPoint(stage.left+stage.width*(.5+dx),stage.top+stage.height*level);
    if (hit!==canvas) hits.push(hit?.className);
  }
  return {zoom,level,hits,aspect:stage.width/stage.height};
}"""


def check(browser, args, mode):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + chase["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    def frame(draw=False):
        page.evaluate("window.projection=null")
        page.evaluate("render=>advanceGraphics([3,50,render])", draw)
        return page.evaluate(MEASURE)

    tap("Runway" if mode == "aircraft" else "Fly manually")
    tap("Camera views")
    tap("Cockpit")
    page.evaluate("stepFrame()")
    for panel in ["compact", "full"]:
        if panel == "full":
            tap("Flight menu")
            tap("Full panel")
        for w, h in chase["SIZES"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            sample = frame(bool(args.capture))
            fov = degrees(2*atan(1/sample["zoom"]))
            span = degrees(2*atan(sample["aspect"]/sample["zoom"]))
            scale = sample["zoom"] * tan(radians(36))
            print(mode, panel, w, h, "field", round(fov, 1), "horizontal", round(span, 1),
                  "scale", round(scale, 3), "level", round(sample["level"], 3), flush=True)
            assert not sample["hits"] and .26 <= sample["level"] <= .48, sample
            if args.baseline or sample["aspect"] <= 1.63:
                assert abs(fov-72) < .01, sample
            else:
                assert 43.99 <= fov < 72, sample
                assert abs(span-100) < .01 or abs(fov-44) < .01, sample
            if args.capture:
                page.screenshot(path=args.capture / f"{mode}-{panel}-{w}x{h}.png")
            if (w, h) == (568, 320):
                canvas = page.locator(".sim-stage canvas")
                center = canvas.bounding_box()
                page.mouse.move(center["x"] + center["width"]*.5, center["y"] + center["height"]*.45)
                page.mouse.wheel(0, -140)
                page.evaluate("settle()")
                assert frame()["zoom"] > sample["zoom"]*1.1
                canvas.dblclick()
                restored = frame()
                assert abs(restored["zoom"]-sample["zoom"]) < .001
                assert abs(restored["level"]-sample["level"]) < .002
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--mode", choices=["jet", "aircraft"])
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["jet", "aircraft"]:
                check(browser, args, mode)
        finally:
            browser.close()
