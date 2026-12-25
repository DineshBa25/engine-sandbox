"""Measure the parked car's two camera views without suspending its brakes."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

covered = runpy.run_path(str(Path(__file__).with_name("check-covered.py")))
layout = covered["layout"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    errors = []
    page.set_default_timeout(240000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + "let clock, present=false;" + covered["PROBE"] + """
      window.updates=0;
      window.addEventListener("engine:drivetrain",e=>{updates++;window.car=e.detail});
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def measure(label, steps, parked=False, render=False):
        page.evaluate("window.updates=0")
        count, calls = page.evaluate("args=>measure(args)", [steps, render])
        speed, brake, power, rpm, updates = page.evaluate(
            "[car.vehicleSpeed,car.brake,car.throttle,car.engineRpm,updates]")
        print(label, count, "of", steps, "drawn", calls, "calls", updates, "engine updates",
              round(speed, 2), "m/s", brake, "% brake", flush=True)
        assert calls > 0 and updates > 0
        if parked:
            assert speed == 0 and power == 0 and brake == 100 and rpm > 0
        expected = 4 if parked and steps == 60 and not args.baseline else steps
        assert count == expected, (label, count, expected)
        return speed

    page.keyboard.down("s")
    tap("Start engine")
    measure("idle", 65)
    tap("Open city map")
    page.keyboard.up("s")
    measure("map", 60, True)
    tap("Close city map")
    measure("back to driving", 3)
    page.keyboard.down("w")
    assert measure("accelerate", 80) > 1
    tap("Driving controls")
    page.keyboard.up("w")
    assert measure("braking", 3) > 0
    # The car can stop at any point. Finish braking before counting parked frames.
    page.evaluate("measure([90,false])")
    measure("parked in settings", 60, True)
    tap("Done")
    measure("closed settings", 3)
    tap("Driver")
    page.keyboard.down("s")
    measure("mirrors", 12)
    tap("Open city map")
    page.keyboard.up("s")
    measure("driver map", 60, True)
    tap("Close city map")
    measure("back to mirrors", 3)
    tap("Driving controls")
    page.evaluate("measure([30,false])")
    measure("driver settings", 60, True)
    if args.capture:
        for w, h in layout["VIEWS"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            measure(f"resize {w}x{h}", 1, True, True)
            page.screenshot(path=args.capture / f"driver-settings-{w}x{h}.png")
    tap("Done")
    measure("back to mirrors", 3)
    page.close()
    assert not errors, errors[:4]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--baseline", action="store_true")
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
