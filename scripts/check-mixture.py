"""Recover the Skyhawk from mixture cutoff in both hangar and flight views."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
SIZES = [(400, 320), (320, 480)] + layout["VIEWS"]


def check(browser, args):
    page = browser.new_page(viewport={"width":400, "height":320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"])

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap()
        page.evaluate("settle()")

    def advance(frames=4, render=False):
        page.evaluate("args=>advanceGraphics(args)", [frames, 50, render])

    def slider(name):
        return page.get_by_role("slider", name=name, exact=True)

    page.goto(f"http://127.0.0.1:{args.port}/aircraft.html")
    page.locator(".flight-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    tap("Controls")
    tap("Start engine")
    slider("Throttle").fill("26")
    advance(25)
    slider("Mixture").fill("0")
    advance()
    tap("Controls")
    if not args.baseline:
        assert button("Set full rich").is_enabled()
        tap("Set full rich")
        assert button("Start engine").is_enabled()
        assert slider("Throttle").input_value() == "26"
        tap("Controls")
        assert slider("Mixture").input_value() == "100"
        slider("Mixture").fill("5")
        tap("Controls")
    tap("Runway")
    page.evaluate("stepFrame()")
    advance()
    page.locator(".flight-hud").wait_for()
    if args.baseline:
        assert button("Mixture low").is_disabled()
        assert not slider("Mixture").is_visible()
        print("Mixture low disabled in Flight view after cutoff with no mixture lever")
        assert not errors, errors
        page.close()
        return

    page.keyboard.press("i")
    advance()
    for w, h in SIZES:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        advance(2, bool(args.capture))
        assert slider("Throttle").input_value() == "26"
        assert button("Set full rich").evaluate("""e=>{
          const b=e.getBoundingClientRect();
          return b.height>=32 && !e.disabled && e.scrollWidth<=e.clientWidth+1 &&
            e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        }"""), (w, h)
        if args.capture:
            page.screenshot(path=args.capture / f"mixture-{w}x{h}.png")
    tap("Set full rich")
    advance()
    assert button("Start engine").is_enabled()
    assert slider("Throttle").input_value() == "26"
    tap("Start engine")
    advance(35)
    assert button("Release park").is_visible()
    tap("Flight menu")
    tap("Full panel")
    assert slider("Mixture").input_value() == "100"
    assert button("Parking brake").get_attribute("aria-pressed") == "true"
    assert button("Stop engine").is_visible()
    assert int(page.locator(".digital-rpm").text_content().split()[0]) > 800
    slider("Mixture").fill("0")
    advance()
    tap("Set full rich")
    assert slider("Mixture").input_value() == "100"
    assert button("Start engine").is_visible()
    assert not errors, errors
    print("Hangar cutoff, runway handoff, separate mixture and ignition, throttle, park and full panel passed")
    page.close()


if __name__ == "__main__":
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
