"""Check that jet yoke and pedals fit around camera buttons and cutouts."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

insets = runpy.run_path(str(Path(__file__).with_name("check-insets.py")))
deck = insets["flight"]
quality = insets["quality"]
layout = deck["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]
SPACE = """()=>{
  const rect=s=>document.querySelector(s)?.getBoundingClientRect();
  const hands=rect('.hands'), yoke=rect('.hands .flight-stick'), pedals=rect('.hands .flight-pedals');
  const [left,right]=yoke.left<pedals.left ? [yoke,pedals] : [pedals,yoke];
  const other=rect('.glances');
  const across=other && other.height>0 && other.top<hands.bottom && other.bottom>hands.top;
  return [Math.round(left.left-hands.left),Math.round(hands.right-right.right),
          Math.round(left.width),Math.round(right.width),
          Math.floor(across ? Math.min(other.left-left.right, right.left-other.right) : (right.left-left.right)/2)];
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"])

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap(timeout=25000)
        page.evaluate("settle()")

    def resize(w, h, safe=(0, 0, 0, 0)):
        page.set_viewport_size({"width": w, "height": h})
        cdp.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": dict(zip(["top", "right", "bottom", "left"], safe))})
        page.evaluate("settle()")

    def view():
        page.goto(f"http://127.0.0.1:{args.port}/jet.html")
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        tap("Fly manually")

    def settings(large, swap, move=False):
        tap("Flight control settings")
        for label, checked in [("Larger flight controls", large), ("Swap yoke side", swap)]:
            page.get_by_role("checkbox", name=label, exact=True).set_checked(checked)
        if move:
            offset = page.get_by_role("slider", name="Distance from edges", exact=True)
            offset.focus()
            page.keyboard.press("End")
            assert offset.input_value() == "64"
        tap("Done")

    def exercise(w, h):
        def point(selector, index):
            box = page.locator(selector).bounding_box()
            return {"x": box["x"] + box["width"]*.82,
                    "y": box["y"] + box["height"]*(.8 if index == 1 else .5), "id": index}

        points = [point(".flight-stick", 1), point(".rudder-pedal", 2)]
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})
        page.evaluate("advanceGraphics([3,80,true])")
        x, y = page.locator(".flight-stick i").evaluate("e=>[parseFloat(e.style.left),parseFloat(e.style.top)]")
        yaw = page.locator(".rudder-pedal").get_attribute("aria-valuenow")
        assert min(x, y) > 65 and int(yaw) > 40, (x, y, yaw)
        page.screenshot(path=args.capture / f"reach-{w}x{h}.png")
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        page.evaluate("advanceGraphics([2,80,false])")
        assert page.locator(".rudder-pedal").get_attribute("aria-valuenow") == "0"
        assert page.locator(".flight-stick i").evaluate("e=>e.style.left==='50%' && e.style.top==='50%'")

    def verify(w, h, safe):
        space = page.evaluate(SPACE)
        issues = page.evaluate(deck["MEASURE"])
        if safe:
            issues += page.evaluate(insets["MEASURE"], safe)
        a, b, _, _, gap = space
        if a != b or not 0 <= a <= 64 or (a and gap < 5):
            issues.append(("clearance", space))
        if not args.baseline and a < 64 and gap > 13:
            issues.append(("unused space", space))
        if issues:
            print("layout", large, seat, w, h, safe, issues, flush=True)
            errors.append((seat, w, h, issues))
        return space

    view()
    sizes = SIZES if args.capture else [*deck["VIEWS"], *insets["VIEWS"]]
    samples = 0
    for large, swap in [(True, True)] if args.capture else [(False, False), (True, True)]:
        settings(large, swap, not args.baseline)
        if args.capture:
            page.evaluate("stepFrame()")
        for seat in ["Cockpit"] if args.capture else ["Chase", "Cockpit", "Cabin"]:
            layout["show_panel_cameras"](page)
            tap(seat)
            data = []
            for w, h, *safe in sizes:
                resize(w, h, safe or (0, 0, 0, 0))
                space = verify(w, h, safe)
                data.append(space)
                if h <= 580 and seat != "Chase" and not args.baseline and not args.capture:
                    layout["show_panel_cameras"](page)
                    opened = verify(w, h, safe)
                    assert opened[:4] == space[:4], (seat, w, h, space, opened)
                    tap("Camera views")
                if (w, h) in SIZES:
                    print(large, seat, w, h, safe, space, flush=True)
                if args.capture:
                    exercise(w, h)
                samples += 1
            print("clearance", large, seat, len(data), min(x[4] for x in data), flush=True)
    if not args.baseline and not args.capture:
        resize(844, 390)
        view()
        assert page.evaluate(SPACE)[:2] == [64, 64]
        tap("Flight control settings")
        edge = page.get_by_role("slider", name="Distance from edges")
        assert edge.input_value() == "64"
        assert page.get_by_role("checkbox", name="Swap yoke side").is_checked()
        edge.focus()
        page.keyboard.press("ArrowLeft")
        assert edge.input_value() == "60"
        page.get_by_role("checkbox", name="Keep flight controls visible").check()
        tap("Done")
        assert page.evaluate(SPACE)[:2] == [60, 60]
        resize(400, 320)
        tight = page.evaluate(SPACE)
        tap("Hide UI")
        assert page.evaluate(SPACE)[:2] == [60, 60]
        tap("Show tools")
        assert page.evaluate(SPACE) == tight
        tap("Flight control settings")
        tap("Reset defaults")
        assert edge.input_value() == "0"
        tap("Done")
        resize(844, 390)
        assert page.evaluate(SPACE)[:2] == [0, 0]
        print("Saved, adjusted, hidden tools, reset and rotation passed", flush=True)
    print("checked", samples, "issues", len(errors), flush=True)
    page.close()
    assert not errors, errors[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
