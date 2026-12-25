"""Check both tuning panels, model isolation and reloads in touch Chromium."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

DRIVER = runpy.run_path(str(Path(__file__).with_name("check-driving.py")))["DRIVER"]


def check(page, base):
    errors = []
    page.set_default_timeout(180000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(DRIVER)
    page.goto(base + "/?city&vehicle=sierra", wait_until="domcontentloaded")
    page.wait_for_selector(".road-wheel")
    dialog = page.get_by_role("dialog", name="Vehicle tuning")
    engineering = page.locator("#driveBrakeForce")
    steering = dialog.get_by_role("slider", name="Return speed")
    brake = dialog.get_by_role("slider", name="Brake force")
    throttle = dialog.get_by_role("slider", name="Throttle rise")
    center = page.get_by_role("checkbox", name="Center on first touch")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()

    def open_tuning():
        tap("Driving controls")
        tap("Vehicle tuning")
        dialog.wait_for()
        assert dialog.locator('input[type=range]').count() == 13
        assert dialog.evaluate("e=>e.scrollTop") == 0

    tap("Driving controls")
    center.check()
    tap("Vehicle tuning")
    page.wait_for_function("parked()")
    assert "Sierra" in dialog.inner_text()
    assert brake.input_value() == "100"
    brake.tap()
    assert 106 <= int(brake.input_value()) <= 114
    assert brake.input_value() == engineering.input_value()
    brake.press("Home")
    steering.press("End")
    throttle.press("Home")
    assert (brake.input_value(), steering.input_value(), throttle.input_value()) == ("40", "200", "30")
    assert engineering.input_value() == "40"
    assert page.locator("#driveBrakeForceValue").text_content() == "40%"
    assert page.locator("#throttleRampUpValue").text_content() == "48%/s"
    tap("Back to driving controls")
    assert center.is_checked()
    tap("Done")
    print("phone sliders and engineering readouts agree", flush=True)

    tap("Vehicle tools")
    tap("Show simulator panels")
    page.locator("summary", has_text="Advanced settings").tap()
    engineering.press("End")
    assert engineering.input_value() == "180"
    tap("Hide simulator panels")
    open_tuning()
    assert brake.input_value() == "180"
    assert steering.input_value() == "200"
    tap("Done")
    print("engineering changes propagated to the phone controls", flush=True)

    page.goto(base + "/?vehicle=integra", wait_until="domcontentloaded")
    engineering.wait_for(state="attached")
    assert engineering.input_value() == "100"
    assert page.locator("#driveReturnSpeed").input_value() == "100"
    assert page.locator("#throttleRampUp").input_value() == "70"
    page.goto(base + "/?vehicle=sierra&paint=002244", wait_until="domcontentloaded")
    engineering.wait_for(state="attached")
    assert engineering.input_value() == "180"
    page.reload(wait_until="domcontentloaded")
    engineering.wait_for(state="attached")
    assert engineering.input_value() == "180"
    assert page.locator("#driveReturnSpeed").input_value() == "200"
    assert page.locator("#throttleRampUp").input_value() == "30"
    print("reload, model isolation and paint change passed", flush=True)

    page.goto(base + "/?city&vehicle=sierra", wait_until="domcontentloaded")
    open_tuning()
    assert brake.input_value() == "180"
    tap("Reset tuning")
    assert (brake.input_value(), steering.input_value(), throttle.input_value()) == ("100", "100", "70")
    tap("Back to driving controls")
    assert center.is_checked()
    tap("Done")
    assert not errors, errors
    print("reset kept the driver's separate touch preference", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            check(page, f"http://127.0.0.1:{args.port}")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
