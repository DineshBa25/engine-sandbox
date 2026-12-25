"""Check the runway opening and camera controls on both expanded flight decks."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
layout, deck, insets = flight["layout"], flight["deck"], flight["insets"]
EXTRA = [(379, 560), (395, 560), (801, 410), (901, 430), (1041, 520), (1120, 540)]
PADS = """()=>[...document.querySelectorAll('.flight-stick,.rudder-pedal')].map(e=>{
  const b=e.getBoundingClientRect();
  return [b.x,b.y,b.width,b.height];
})"""


def check(browser, args, mode):
    jet = mode == "jet"
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + flight["quality"]["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    def resize(w, h, safe):
        page.set_viewport_size({"width": w, "height": h})
        cdp.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": dict(zip(["top", "right", "bottom", "left"], safe))})
        page.evaluate("settle()")

    def measure(visible):
        issues = page.evaluate(deck["MEASURE"])
        issues += page.evaluate(insets["HEADER"], [safe[3], safe[1]])
        issues += page.evaluate(insets["MEASURE"], safe)
        if page.locator(".sim-cameras").is_visible() != visible:
            issues.append("camera visibility")
        if page.locator(".glances,.look-tools").is_visible() != visible:
            issues.append("seat controls")
        if issues:
            print(mode, w, h, safe, visible, issues, flush=True)
            errors.append((w, h, issues))

    tap("Fly manually" if jet else "Runway")
    tap("Cockpit")
    if args.capture:
        page.evaluate("stepFrame()")
    toggle = page.locator(".panel-views")
    sizes = flight["SIZES"] if args.capture or args.baseline else deck["VIEWS"] + insets["VIEWS"] + EXTRA
    for w, h, *cutout in sizes:
        safe = cutout or [0]*4
        resize(w, h, safe)
        short = h <= 580 and not args.baseline
        assert toggle.is_visible() == short, (w, h, short)
        measure(not short)
        if (w, h) in flight["SIZES"] and not cutout:
            if args.capture:
                page.evaluate("advanceGraphics([5,80,true])")
                page.screenshot(path=args.capture / f"{mode}-deck-{w}x{h}.png")
            sight = page.evaluate(flight["SIGHT"], safe)
            print(mode, w, h, "unobstructed", sight["open"], "%", flush=True)
            if short and (w, h) == (400, 320):
                assert sight["open"] >= (23 if jet else 30), sight
        if short:
            before = page.evaluate(PADS)
            layout["show_panel_cameras"](page)
            measure(True)
            assert page.evaluate(PADS) == before, (w, h, before, page.evaluate(PADS))
            if args.capture:
                page.screenshot(path=args.capture / f"{mode}-choices-{w}x{h}.png")
            if (w, h) == (400, 320):
                tap("forward" if jet else "Forward")
                assert toggle.evaluate("e=>document.activeElement===e")
                assert toggle.get_attribute("aria-expanded") == "false"
                tap("Camera views")
                page.keyboard.press("Escape")
                page.evaluate("settle()")
                assert toggle.get_attribute("aria-expanded") == "false"
                tap("Camera views")
                page.locator(".sim-stage canvas").tap(position={"x": 200, "y": 104})
            else:
                tap("Camera views")
            assert not page.locator(".sim-cameras").is_visible()
    if not args.baseline:
        resize(400, 320, [0]*4)
        tap("Camera views")
        resize(390, 844, [0]*4)
        assert not toggle.is_visible() and page.locator(".sim-cameras").is_visible()
        resize(400, 320, [0]*4)
        assert toggle.get_attribute("aria-expanded") == "false"
        if jet:
            tap("Camera views")
            tap("Cabin")
            tap("Camera views")
            assert page.locator(".glances button").count() == 6
            assert not page.evaluate(deck["MEASURE"])
            if args.capture:
                page.evaluate("advanceGraphics([5,80,true])")
                page.screenshot(path=args.capture / "jet-seats-400x320.png")
            tap("Aisle")
            assert toggle.get_attribute("aria-expanded") == "false"
        tap("Flight view")
        assert page.locator(".flight-hud").is_visible()
    page.close()
    print(mode, len(sizes), "sizes", len(errors), "errors", flush=True)
    assert not errors, errors[:6]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in ["jet", "aircraft"]:
                check(browser, args, mode)
        finally:
            browser.close()
