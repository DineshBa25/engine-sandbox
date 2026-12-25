"""Check saved Skyhawk spacing in Flight view and on the instrument panel."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
deck = flight["deck"]
insets = flight["insets"]
SIZES = list(dict.fromkeys(deck["VIEWS"] + insets["VIEWS"] + [
    (375, 660), (376, 660), (510, 820), (511, 820), (512, 820),
    (710, 820), (711, 820), (960, 850), (961, 850), (1180, 800), (1181, 800)
]))
SPACE = """()=>{
  const rect=e=>e.getBoundingClientRect();
  const hud=document.querySelector('.hud-inputs');
  const row=hud || document.querySelector('.flight-deck');
  const style=getComputedStyle(row);
  const yoke=rect(row.querySelector('.flight-stick'));
  const throttle=rect(row.querySelector('input[aria-label=Throttle]'));
  const pedals=rect(row.querySelector('.flight-pedals'));
  const a=parseFloat(style.paddingLeft), b=parseFloat(style.paddingRight);
  const base=hud ? 0 : parseFloat(style.getPropertyValue('--deck-pad')) ||
      parseFloat(style.columnGap)/2;
  const errors=[];
  if(hud && Math.min(yoke.width,pedals.width)<87)errors.push('small pad');
  if(throttle.width<52)errors.push(['throttle',throttle.width]);
  if(Math.abs(a-b)>0.5)errors.push('asymmetric margins');
  if(row.scrollWidth>row.clientWidth+1)errors.push('overflow');
  return {extra:Math.round(a-base),swapped:yoke.left>throttle.left,errors};
}"""


def exercise(page, cdp, path, yoke_first):
    """Keep bank and rudder while the throttle moves in either contact order."""
    throttle = page.get_by_role("slider", name="Throttle", exact=True)
    stick = page.locator(".flight-stick")
    pedal = page.locator(".rudder-pedal")

    def point(item, fraction, finger):
        box = item.bounding_box()
        return dict(x=box["x"]+fraction*box["width"], y=box["y"]+box["height"]/2, id=finger)

    def touch(event, *points, draw=False):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+event, "touchPoints": list(points)})
        page.evaluate("settle()")
        page.evaluate("draw=>advanceGraphics([4,55,draw])", draw)

    bank, yaw, grip = point(stick, .8, 1), point(pedal, .8, 2), point(throttle, .5, 3)
    touch("Start", bank if yoke_first else grip)
    touch("Start", bank, grip)
    touch("Start", bank, grip, yaw)
    initial = int(throttle.input_value())
    touch("Move", bank, point(throttle, .76, 3), yaw, draw=True)
    high = int(throttle.input_value())
    roll = stick.locator("i").evaluate("e=>parseFloat(e.style.left)")
    turn = int(pedal.get_attribute("aria-valuenow"))
    page.screenshot(path=path)
    touch("Move", bank, point(throttle, .24, 3), yaw)
    low = int(throttle.input_value())
    touch("End")
    print(path.name, "bank first" if yoke_first else "power first",
          "power", initial, high, low, "roll", round(roll), "rudder", turn, flush=True)
    assert 47 <= initial <= 53 and high >= 70 and low <= 30
    assert roll > 60 and turn > 40 and int(throttle.input_value()) == low
    assert pedal.get_attribute("aria-valuenow") == "0"


def check(browser, args):
    page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(120000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def resize(w, h, safe):
        page.set_viewport_size({"width": w, "height": h})
        cdp.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": dict(zip(["top", "right", "bottom", "left"], safe))})
        page.evaluate("settle()")

    def setup(compact):
        if compact:
            tap("Flight menu")
        tap("Flight control settings")
        return page.get_by_role("slider", name="Distance from edges", exact=True)

    url = f"http://127.0.0.1:{args.port}/aircraft.html"
    page.goto(url)
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    tap("Runway")
    if not args.baseline:
        edge = setup(True)
        assert edge.input_value() == "0"
        edge.press("End")
        assert edge.input_value() == "64"
        tap("Done")
        page.reload()
        page.locator(".sim-stage canvas").wait_for(state="attached")
        tap("Runway")
        assert page.evaluate(SPACE)["extra"] == 64
    if args.capture:
        page.evaluate("stepFrame()")
    for compact in [True, False]:
        if not compact:
            tap("Flight menu")
            tap("Full panel")
        if args.capture and not compact:
            tap("Cockpit")
        sizes = flight["SIZES"] if args.capture else SIZES
        for large, swap in [(True, True)] if args.capture else [(False, False), (True, True), (False, True), (True, False)]:
            edge = setup(compact)
            if not args.baseline:
                assert edge.input_value() == "64"
            page.get_by_role("checkbox", name="Larger flight controls").set_checked(large)
            page.get_by_role("checkbox", name="Swap yoke side").set_checked(swap)
            tap("Done")
            page.evaluate("document.fonts.ready")
            for index, (w, h, *cutout) in enumerate(sizes):
                safe = cutout or [0]*4
                resize(w, h, safe)
                info = page.evaluate(SPACE)
                issues = list(info["errors"])
                if compact:
                    view = page.evaluate(flight["SIGHT"], safe)
                    issues += view["errors"]
                    if view["horizon"] or view["open"] < 60:
                        issues.append(view)
                else:
                    issues += page.evaluate(deck["MEASURE"])
                    if cutout:
                        issues += page.evaluate(insets["MEASURE"], safe)
                extra = info["extra"]
                if info["swapped"] != swap or not 0 <= extra <= 64:
                    issues.append(info)
                if not args.baseline and w in (844, 1366) and extra != 64:
                    issues.append(["expected full distance", extra])
                if issues or (large and swap and (w, h) in flight["SIZES"]):
                    print("view" if compact else "deck", large, swap, w, h, safe, extra, issues, flush=True)
                if issues:
                    errors.append((compact, large, swap, w, h, issues))
                if args.capture:
                    prefix = "view" if compact else "deck"
                    exercise(page, cdp, args.capture / f"{prefix}-{w}x{h}.png", index % 2 == 0)
            resize(844, 390, [0]*4)
            print("checked", compact, large, swap, len(sizes), "errors", len(errors), flush=True)
    if not args.baseline:
        setup(False).press("ArrowLeft")
        tap("Done")
        assert page.evaluate(SPACE)["extra"] == 60
        tap("Flight view")
        assert page.evaluate(SPACE)["extra"] == 60
        setup(True)
        tap("Reset defaults")
        tap("Done")
        assert page.evaluate(SPACE)["extra"] == 0
    page.close()
    assert not errors, errors[:6]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path, help="Render both layouts with three simultaneous inputs")
    parser.add_argument("--baseline", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
