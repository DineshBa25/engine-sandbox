"""Open the street map with a second touch and keep the pedestrian stationary."""
import argparse
from math import dist
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + """
      window.addEventListener("engine:drivetrain", e=>window.car=e.detail);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def advance(n=5, draw=False):
        page.evaluate("v=>advanceGraphics(v)", [n, 50, draw])

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def marker():
        # The live map refreshes the SVG marker every 150 ms, outside the
        # animation loop. Wait for that refresh after each simulated interval.
        page.evaluate("new Promise(resolve=>setTimeout(resolve,190)).then(settle)")
        return page.locator('.city-map circle[r="43"]').evaluate(
            'e=>[Number(e.getAttribute("cx")), Number(e.getAttribute("cy"))]')

    def touch(action, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+action, "touchPoints": list(points)})
        page.evaluate("settle()")

    if args.contacts:
        # A passerby can block the return step at the downtown curb. The
        # Glasshouse driveway is level, clear of foot traffic and reproducible.
        tap("Open city map")
        tap("Fast travel")
        page.locator("button.map-stop", has_text="Glasshouse").first.tap()
        page.evaluate("settle()")
        advance(8)
    action = page.locator(".street-actions > button").first
    action.tap()
    advance(12)
    if args.contacts:
        for w, h in ([(400, 320)] if args.baseline else flight["SIZES"]):
            page.set_viewport_size({"width":w, "height":h})
            page.evaluate("settle()")
            for release in ("finger", "key", "second finger"):
                tap("Open city map")
                before = marker()
                tap("Close city map")
                pad = button("Forward").bounding_box()
                a = {"x":pad["x"]+pad["width"]*.35, "y":pad["y"]+pad["height"]/2, "id":3}
                b = dict(a, x=a["x"]+14, id=5)
                touch("Start", a)
                if release == "second finger":
                    touch("Start", a, b)
                    touch("End", b)
                else:
                    page.keyboard.down("w")
                    if release == "finger":
                        touch("End")
                    else:
                        page.keyboard.up("w")
                # Only the surviving input can move the walker after this point.
                advance(6, bool(args.capture and release == "second finger"))
                if args.capture and release == "second finger":
                    page.screenshot(path=args.capture / f"walking-{w}x{h}.png")
                if release == "finger":
                    page.keyboard.up("w")
                else:
                    touch("End")
                # Check for drift before opening the map resets input.
                advance(8)
                tap("Open city map")
                after = marker()
                delta = dist(before, after)
                print(w, h, "released", release, round(delta,3), "m", flush=True)
                tap("Close city map")
                if args.baseline:
                    assert not delta
                else:
                    assert abs(delta-2.35*.3) < .02, (before, after)
                    # Retrace those six steps and stop for another eight.
                    page.keyboard.down("s")
                    advance(6)
                    page.keyboard.up("s")
                    advance(8)
                    tap("Open city map")
                    returned = marker()
                    assert dist(before, returned) < .02, (before, after, returned)
                    tap("Close city map")
        action.tap()
        advance()
        assert page.locator(".road-wheel").is_visible() and not errors, errors[:4]
        page.close()
        return
    if args.interrupt:
        for w, h in ([(400, 320)] if args.baseline else flight["SIZES"]):
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            for event in ("chooser", "keyboard", "rotation"):
                tap("Open city map")
                before = marker()
                tap("Close city map")
                pad = button("Forward").bounding_box()
                finger = {"x": pad["x"]+pad["width"]/2, "y": pad["y"]+pad["height"]/2, "id": 3}
                if event == "keyboard":
                    page.keyboard.down("w")
                    tap("Aircraft")
                else:
                    touch("Start", finger)
                    if event == "rotation":
                        page.set_viewport_size({"width": h, "height": w})
                        page.evaluate("settle()")
                    else:
                        flight["tap_while_holding"](page, cdp, [finger], button("Aircraft"))
                if event != "rotation":
                    assert button("Close aircraft selector").is_visible()
                photo = bool(args.capture and event == "chooser")
                advance(16, photo)
                if photo:
                    page.screenshot(path=args.capture / f"walk-{w}x{h}.png")
                if event != "rotation":
                    if event == "keyboard":
                        page.keyboard.press("Escape")
                        page.evaluate("settle()")
                    else:
                        flight["tap_while_holding"](page, cdp, [finger], button("Close aircraft selector"))
                    page.get_by_role("dialog", name="Choose aircraft").wait_for(state="detached")
                advance(8)
                if event == "keyboard":
                    page.keyboard.up("w")
                else:
                    touch("End")
                tap("Open city map")
                after = marker()
                delta = dist(before, after)
                print(w, h, event, round(delta, 3), "m in 1.2 s")
                if not args.baseline:
                    assert not delta and page.evaluate("car.brake===100 && !car.vehicleSpeed")
                tap("Close city map")
        if not args.baseline:
            page.keyboard.down("w")
            advance(5)
            page.keyboard.up("w")
            tap("Open city map")
            assert dist(after, marker()) > .2
            tap("Close city map")
            action.tap()
            advance()
            assert page.locator(".road-wheel").is_visible()
        assert not errors, errors[:5]
        page.close()
        return
    for w, h in ([(400, 320)] if args.baseline else flight["SIZES"]):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        pad = button("Forward").bounding_box()
        contact = {"x": pad["x"]+pad["width"]/2, "y": pad["y"]+pad["height"]/2, "id": 3}
        touch("Start", contact)
        advance(2)
        flight["tap_while_holding"](page, cdp, [contact], button("Open city map"))
        assert button("Close city map").is_visible()
        before = marker()
        advance(24)
        after = marker()
        print(w, h, "held Forward with map open", round(dist(before, after), 3), "m over 1.2 s")
        if args.baseline:
            assert dist(before, after) > .2
            touch("End")
            break
        assert before == after
        assert page.locator(".city-map.expanded").evaluate("""panel=>{
          const p=panel.getBoundingClientRect();
          const chart=panel.querySelector('.city-chart').getBoundingClientRect();
          return chart.top>=p.top && chart.bottom<=p.bottom && chart.height>=135 &&
            panel.scrollWidth<=panel.clientWidth;
        }""")
        page.keyboard.down("w")
        page.keyboard.press("f")
        advance(15, bool(args.capture))
        # The map covers the pad, but it must still own the held contact.
        pad = page.locator(".walk-pad")
        assert pad.count()==1 and pad.is_hidden() and marker() == before
        assert page.evaluate("car.brake===100 && !car.vehicleSpeed")
        if args.capture:
            page.screenshot(path=args.capture / f"map-{w}x{h}.png")
        flight["tap_while_holding"](page, cdp, [contact], button("Close city map"))
        assert button("Open city map").is_visible() and pad.is_visible()
        page.keyboard.down("w")  # repeat the key that went down behind the map
        advance(16)
        page.keyboard.up("w")
        touch("End")
        tap("Open city map")
        assert marker() == before
        page.keyboard.press("Escape")
        page.evaluate("settle()")
        assert button("Open city map").is_visible()
        if w == 400:
            touch("Start", contact)
            advance(6)
            touch("End")
            tap("Open city map")
            assert dist(marker(), before) > .2
            tap("Close city map")
    if not args.baseline:
        action.tap()
        advance()
        assert page.locator(".road-wheel").is_visible()
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--interrupt", action="store_true", help="Check aircraft selection and rotation")
    cli.add_argument("--contacts", action="store_true", help="Release one of two inputs for the same direction")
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
