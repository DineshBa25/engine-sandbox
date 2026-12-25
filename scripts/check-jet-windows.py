"""Check real side window transparency and both 738 cockpit sight lines."""
import argparse
from math import dist
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

folder = Path(__file__).parent
flight = runpy.run_path(str(folder / "check-flight-view.py"))
chase = runpy.run_path(str(folder / "check-chase.py"))
# Sample the production livery masks at the shell intersections for rays
# ten degrees below horizontal on the left and right preset headings.
MASK = """
const get=HTMLCanvasElement.prototype.getContext;
const hull=new Set();
HTMLCanvasElement.prototype.getContext=function(name,...args){
  const ctx=get.call(this,name,...args);
  if(name==='2d' && this.width===4096 && this.height===768)hull.add(ctx);
  return ctx;
};
window.panes=()=>[...hull].map(c=>{
  const alpha=(x,arc)=>c.getImageData((x+18.7)/39.47*4096,arc/(Math.PI*1.94)*768,1,1).data[3];
  return [alpha(-15.19,2.11),alpha(-15.42,2.25),alpha(-14.48,2),alpha(-14.7,3.05)];
});
"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 844, "height": 390}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + chase["PROBE"] + MASK)
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    def choose(name):
        tap("Camera views")
        tap(name)

    def frame(name=None):
        photo = bool(args.capture and name)
        page.evaluate("draw=>advanceGraphics([3,50,draw])", photo)
        if photo:
            size = page.viewport_size
            page.screenshot(path=args.capture / f"{name}-{size['width']}x{size['height']}.png")
        return page.evaluate("bearing")

    page.evaluate("stepFrame()")
    frame("hangar")
    alpha = page.evaluate("panes()")
    print("Left, right, pillar and lower wall alpha", alpha, flush=True)
    opening = 255 if args.baseline else 0
    assert alpha.count([opening, opening, 255, 255]) >= 2, alpha
    if args.baseline:
        assert not errors, errors[:5]
        page.close()
        return
    tap("Fly manually")
    page.evaluate("stepFrame()")
    choose("Cockpit")
    frame("runway")
    for w, h in flight["SIZES"]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        front = frame()
        choose("left")
        left = frame("left")
        choose("right")
        right = frame("right")
        choose("forward")
        returned = frame()
        assert min(dist(front, left), dist(front, right)) > 1
        assert dist(right, left) > 1.8 and dist(front, returned) < .01
        view = page.evaluate(flight["SIGHT"], [0]*4)
        assert not view["horizon"] and not view["errors"], (w, h, view)
        print(w, h, "side and forward views", round(dist(right, left), 3), view["open"], flush=True)
    page.set_viewport_size({"width": 844, "height": 390})
    tap("Flight menu")
    tap("City")
    choose("Cockpit")
    for side in ["left", "right"]:
        choose(side)
        frame("city-"+side)
        assert page.locator(".hud-tape span").nth(2).evaluate("e=>parseInt(e.textContent)") > 1000
    assert not errors, errors[:5]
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
            check(browser, args)
        finally:
            browser.close()
