"""Keep steering, power and brakes live while hiding and restoring vehicle tools."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
shifter = runpy.run_path(str(Path(__file__).with_name("check-shifter.py")))
layout = quality["layout"]
BOUNDS = """() => {
  const show=document.querySelector('.restore-tools'), b=show.getBoundingClientRect();
  const errors=[];
  if (b.top<0 || b.left<0 || b.bottom>innerHeight || b.right>innerWidth ||
      !show.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))) errors.push('Show tools');
  for (const e of document.querySelectorAll('.city-map button, .street-actions button, .road-actions button, .road-actions [role=slider]')) {
    const r=e.getBoundingClientRect(), x=Math.min(b.right,r.right)-Math.max(b.left,r.left),
          y=Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top);
    if (x>1 && y>1) errors.push([e.ariaLabel || e.textContent,Math.round(x),Math.round(y)]);
  }
  return errors;
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(180000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["ROAD_PANEL"] + quality["PROBE"] + """
      window.addEventListener('engine:drivetrain',e=>window.car=e.detail);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    wheel = page.locator(".road-wheel")
    wheel.wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    if args.capture:
        page.evaluate("stepFrame()")

    def point(selector, x, y, finger):
        b = page.locator(selector).bounding_box()
        return {"x": b["x"]+x*b["width"], "y": b["y"]+12+y*(b["height"]-24), "id": finger}

    def touch(kind, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": list(points)})
        page.evaluate("settle()")

    def click(label):
        # A second input operates the tools while both fingers remain on the car.
        page.get_by_role("button", name=label, exact=True).click()
        page.evaluate("settle()")

    def values():
        return [int(page.locator(selector).get_attribute("aria-valuenow"))
                for selector in [".road-wheel", ".road-pedal.throttle", ".road-pedal.brake"]]

    compact = [(320, 480), (400, 320)] + layout["VIEWS"]
    views = compact if args.baseline or args.capture else compact + [v for v in shifter["VIEWS"] if v not in compact]
    for w, h in views:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        gas = point(".road-pedal.throttle", .5, .4, 2)
        touch("Start", point(".road-wheel", .8, .5, 1), gas)
        active = values()
        assert active[0] > 40 and active[1] == 60 and active[2] == 0, active
        page.evaluate("window.originalWheel=document.querySelector('.road-wheel')")
        click("Hide live powertrain panel" if args.baseline else "Hide vehicle tools")
        missing = not wheel.count()
        overlaps = page.evaluate(BOUNDS)
        print(w, h, "before", active, "hidden", "missing" if missing else values(), "overlap", overlaps, flush=True)
        if args.baseline:
            assert missing
            click("Show live powertrain panel")
            assert values() == [0, 0, 0]
            touch("End")
            continue
        assert not missing and not overlaps and values() == active
        assert wheel.evaluate("e=>e===originalWheel")
        assert not page.evaluate(shifter["MEASURE"])["errors"]
        if args.capture:
            page.evaluate("advanceGraphics([3,50,true])")
            assert page.evaluate("car.throttleTarget") == 60
            page.screenshot(path=args.capture / f"driving-{w}x{h}.png")
        touch("Move", point(".road-wheel", .2, .5, 1), gas)
        assert values()[0] < -40
        click("Show vehicle tools")
        assert values()[0] < -40 and values()[1] == 60
        assert wheel.evaluate("e=>e===originalWheel")
        touch("End")
        assert values() == [0, 0, 0]
        touch("Start", point(".road-pedal.brake", .5, .25, 1))
        click("Hide vehicle tools")
        assert values() == [0, 0, 75]
        click("Show vehicle tools")
        assert values() == [0, 0, 75]
        touch("End")
        assert values() == [0, 0, 0]
    if not args.baseline:
        click("Hide vehicle tools")
        click("Hide UI")
        assert not wheel.is_visible()
        click("Show controls")
        assert wheel.is_visible()
        click("Show vehicle tools")
    page.close()
    assert not errors, errors[:5]


def desktop(browser, port):
    page = browser.new_page(viewport={"width": 1366, "height": 768})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["ROAD_PANEL"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{port}/?city&vehicle=integra")
    page.locator(".drive-guide").wait_for()
    page.get_by_role("button", name="Hide vehicle tools").click()
    assert not page.locator(".drive-guide").is_visible()
    assert page.get_by_role("button", name="Select Reverse").is_visible()
    signal = page.get_by_role("button", name="Left signal", exact=True)
    signal.click()
    assert not page.evaluate(BOUNDS)
    page.get_by_role("button", name="Show vehicle tools").click()
    assert page.locator(".drive-guide").is_visible()
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--baseline", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
            if not args.baseline:
                desktop(browser, args.port)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
