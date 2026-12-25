"""Compare map scale and marker position before and after a real zoom tap."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

road = runpy.run_path(str(Path(__file__).with_name("check-neutral-grade.py")))
MEASURE = """(panel,mode)=>{
  const svg=panel.querySelector('.city-chart'), button=panel.querySelector('.map-zoom');
  const selector=mode==='walk' ? 'circle[r="43"]' :
    mode==='sky' ? 'circle[stroke="#75deff"]' : 'circle[stroke="#ff6756"]';
  const pin=svg.querySelector(selector), marker=pin.getBoundingClientRect();
  const b=button.getBoundingClientRect(), r=svg.getBoundingClientRect();
  const panelBox=panel.getBoundingClientRect();
  const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
  return {
    labels:[...svg.querySelectorAll('text')].filter(t=>t.getClientRects().length)
      .map(t=>t.textContent),
    foreground:(pin.closest('.map-symbol')||pin).contains(
      document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
    scale:svg.getScreenCTM().a,
    bounds:[r.x,r.y,r.width,r.height],
    distance:Math.hypot(marker.x+marker.width/2-r.x-r.width/2,
                        marker.y+marker.height/2-r.y-r.height/2),
    fits:b.width>=44 && b.height>=44 && button.contains(hit) &&
      b.right<=r.right && b.bottom<=r.bottom && b.top>=r.top && b.left>=r.left &&
      r.bottom<=panelBox.bottom+1 && panel.scrollWidth<=panel.clientWidth+1,
    view:svg.getAttribute('viewBox')
  };
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    hill = road["ROAD"] + "startOnHill(true)" if args.mode == "ridge" else ""
    page.add_init_script(road["layout"]["DRIVER"] + road["quality"]["PROBE"] + hill)
    route = "aircraft.html?city" if args.mode == "sky" else "?city&vehicle=integra"
    page.goto(f"http://127.0.0.1:{args.port}/{route}")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    panel = page.locator(".city-map")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def advance(n=4, draw=False):
        page.evaluate("v=>advanceGraphics(v)", [n, 50, draw])

    def exercise(mode):
        tap("Open city map")
        sizes = road["SIZES"][:2] if mode in ["ridge", "walk"] else road["SIZES"]
        for w, h in sizes:
            page.set_viewport_size({"width": w, "height": h})
            panel.evaluate("e=>e.scrollTo(0,0)")
            page.evaluate("settle()")
            overview = panel.evaluate(MEASURE, mode)
            assert overview["fits"] and "DOWNTOWN" in overview["labels"], overview
            if mode == "ridge":
                assert "Glasshouse" in overview["labels"], overview
            tap("Zoom in on my position")
            advance(draw=bool(args.capture))
            close = panel.evaluate(MEASURE, mode)
            factor = close["scale"]/overview["scale"]
            print(mode, w, h, round(factor, 2), "times, center error", round(close["distance"], 3))
            assert abs(factor-(6 if mode == "ridge" else 3)) < .001, (overview, close)
            assert close["fits"] and close["distance"] < .05 and close["foreground"], close
            assert close["bounds"] == overview["bounds"], (overview, close)
            # Keep numbered stops. Overview place names can overlap the district or clip at 6×.
            assert close["labels"] and all(label.isdigit() for label in close["labels"]), close
            if args.capture:
                page.screenshot(path=args.capture / f"{mode}-{w}x{h}.png")
            tap("Show full map")
            assert panel.evaluate(MEASURE, mode)["view"] == overview["view"]
        # Escape must discard zoom. Changing categories must not reapply it.
        tap("Zoom in on my position")
        page.keyboard.press("Escape")
        page.evaluate("settle()")
        tap("Open city map")
        assert panel.evaluate(MEASURE, mode)["view"] == overview["view"]
        if mode != "sky":
            tap("Zoom in on my position")
            panel.get_by_role("button", name="Estate", exact=True).tap()
            panel.get_by_role("button", name="All", exact=True).tap()
            assert panel.evaluate(MEASURE, mode)["view"] == overview["view"]
        tap("Close city map")

    if args.mode == "ridge":
        tap("Parking brake")
    advance()
    exercise(args.mode)
    if args.mode == "road":
        page.set_viewport_size({"width": 400, "height": 320})
        page.evaluate("settle()")
        page.locator(".street-actions > button").first.tap()
        advance(12)
        page.keyboard.down("w")
        advance(12)
        page.keyboard.up("w")
        exercise("walk")
    page.close()
    assert not errors, errors[:4]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--mode", choices=["sky", "road", "ridge"], required=True)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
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
