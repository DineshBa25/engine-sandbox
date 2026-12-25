"""Exercise first-contact rudder centering on both aircraft with a second finger on the yoke."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/aircraft.html")
    option = page.get_by_role("checkbox", name="Center rudder on touch", exact=True)
    stick = page.locator(".flight-stick")
    pedal = page.locator(".rudder-pedal")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def point(box, x, finger):
        return {"id": finger, "x": x, "y": box["y"] + box["height"]/2}

    def touch(kind, *points, draw=False):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": list(points)})
        page.evaluate("settle()")
        page.evaluate("render=>advanceGraphics([4,50,render])", draw)
        return int(pedal.get_attribute("aria-valuenow"))

    def absolute():
        box = pedal.bounding_box()
        assert touch("Start", point(box, box["x"]+.8*box["width"], 1)) > 50
        assert touch("End") == 0

    for jet in [False, True]:
        name = "jet" if jet else "skyhawk"
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        tap("Fly manually" if jet else "Runway")
        page.evaluate("stepFrame()")
        if not jet:
            absolute()
        tap("Flight control settings")
        assert option.is_checked() == jet
        assert not page.get_by_role("checkbox", name="Center on first touch", exact=True).is_checked()
        if not jet:
            option.check()
        tap("Done")
        for i, (w, h) in enumerate(SIZES):
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            assert not page.evaluate(deck["MEASURE"]), (name, w, h, page.evaluate(deck["MEASURE"]))
            box, yoke = pedal.bounding_box(), stick.bounding_box()
            origin = box["x"]+box["width"]*(.7 if i % 2 else .3)
            roll = point(yoke, yoke["x"]+yoke["width"]*.8, 1)

            def yaw(offset):
                return point(box, min(w-1, max(1, origin+offset)), 2)

            assert touch("Start", roll, yaw(0)) == 0
            assert pedal.inner_text().strip() == "Neutral"
            bank = stick.locator("i").evaluate("e=>parseFloat(e.style.left)")
            assert bank > 60, bank
            assert touch("Move", roll, yaw(-box["width"])) == -100
            assert touch("Move", roll, yaw(0)) == 0
            assert touch("Move", roll, yaw(box["width"])) == 100
            value = touch("Move", roll, yaw(-.2*box["width"]), draw=bool(args.capture))
            assert -95 < value < -10, value
            assert pedal.inner_text().strip() == f"L {-value}%"
            if args.capture:
                page.screenshot(path=args.capture/f"{name}-{w}x{h}.png")
            assert touch("End" if i % 2 else "Cancel") == 0
            assert "Rudder" in pedal.inner_text()
            print(name, w, h, "roll marker", round(bank), "rudder", value, "released", flush=True)
        page.set_viewport_size({"width": 390, "height": 844})
        page.evaluate("settle()")
        if jet:
            tap("Flight control settings")
            tap("Reset defaults")
            assert not option.is_checked()
            tap("Done")
            absolute()
        else:
            tap("Hangar")
            page.get_by_role("button", name="Aircraft", exact=True).tap()
            page.get_by_role("link", name="Alder Air 738").tap()
            page.wait_for_url("**/jet.html*")
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
