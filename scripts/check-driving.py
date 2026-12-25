"""Run the vehicle simulation with touch and keyboard input against a local build."""
import argparse
import shutil

from playwright.sync_api import sync_playwright

# Keep the live steering model, engine and city. Layout QA renders WebGL separately.
DRIVER = """
for (const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"])
  WebGL2RenderingContext.prototype[name]=()=>{};
window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
window.parked=()=>car.brake===100 && car.throttle===0 && car.vehicleSpeed<.01;
"""


def check(page, base):
    errors = []
    page.set_default_timeout(180000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.add_init_script(DRIVER)
    page.goto(base + "/?city", wait_until="domcontentloaded")
    page.wait_for_selector(".road-wheel")
    page.wait_for_function("window.car && !document.querySelector('.city-loading')")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()

    def stopped(label):
        page.wait_for_function("parked()")
        page.wait_for_timeout(900)
        state = page.evaluate("()=>[car.rollingGear,car.vehicleSpeed,car.throttle,car.brake]")
        print(label, state, flush=True)
        assert state[0] == "R" and state[1] < .01 and state[2:] == [0, 100]

    tap("Select Reverse")
    tap("Start engine")
    page.wait_for_function("car.running && car.rollingGear==='R'")
    tap("Open city map")
    stopped("map at idle")
    page.keyboard.down("w")
    page.keyboard.press("3")
    stopped("map with accelerator and drive key")
    tap("Choose aircraft")
    page.get_by_role("dialog", name="Choose aircraft").wait_for()
    page.keyboard.press("Escape")
    page.get_by_role("dialog", name="Choose aircraft").wait_for(state="detached")
    assert page.get_by_role("button",name="Close city map").is_visible()
    stopped("aircraft chooser returned to the map")
    page.keyboard.press("Escape")
    page.wait_for_function("car.brake===0")
    assert page.evaluate("car.throttle===0")
    page.keyboard.up("w")
    tap("Vehicle tools")
    page.keyboard.down("w")
    page.wait_for_function("car.throttle>30 && car.vehicleSpeed>.6")
    tap("Aircraft")
    picker = page.get_by_role("dialog", name="Choose aircraft")
    assert picker.get_by_role("status").inner_text() == "Brakes on"
    stopped("aircraft selector with accelerator down")
    page.keyboard.press("Escape")
    page.wait_for_function("car.brake===0")
    assert not picker.is_visible() and page.evaluate("car.throttle===0")
    page.keyboard.up("w")
    tap("Road view")
    page.keyboard.down("w")
    page.wait_for_function("car.throttle>30 && car.vehicleSpeed>.6")
    tap("Driving controls")
    stopped("settings with accelerator already down")
    tap("Done")
    page.wait_for_function("car.brake===0")
    assert page.evaluate("car.throttle===0")
    page.keyboard.up("w")

    # Return to drive with the brake held so reverse creep cannot block the shift.
    page.keyboard.down("s")
    page.wait_for_function("parked()")
    tap("Select Drive")
    page.wait_for_function("car.rollingGear==='D'")
    page.keyboard.up("s")
    tap("Driver")
    tap("Chase")
    tap("Driving controls")
    page.get_by_role("checkbox", name="Hold throttle after release").check()
    tap("Done")
    page.locator(".road-pedal.throttle").tap()
    page.wait_for_function("car.throttle>25 && car.vehicleSpeed>.6")
    tap("Open city map")
    page.wait_for_function("parked()")
    tap("Close city map")
    page.wait_for_function("car.brake===0")
    assert page.evaluate("car.throttle===0")
    assert page.locator(".road-pedal.throttle").get_attribute("aria-valuenow") == "0"
    print("drive, camera switch, latched throttle and brake release passed", flush=True)
    page.set_viewport_size({"width": 568, "height": 320})
    tap("Open city map")
    panel = page.locator(".city-map.expanded")
    panel.get_by_role("button", name="Parking", exact=True).tap()
    tap("Directions")
    stop = panel.locator(".map-stop").first
    name = stop.locator("strong").inner_text()
    stop.tap()
    page.wait_for_selector(".route-cue")
    assert name in page.locator(".route-cue").inner_text()
    tap("End directions")
    page.wait_for_selector(".route-cue", state="detached")
    tap("Open city map")
    panel.get_by_role("button", name="All", exact=True).tap()
    chart = panel.locator("svg.city-chart")
    assert chart.bounding_box()["width"] > 225
    assert "Glasshouse" not in chart.text_content()
    tap("Directions")
    panel.locator("button.map-stop", has_text="Glasshouse").first.tap()
    page.wait_for_selector(".route-cue")
    tap("Open city map")
    assert "Glasshouse" in chart.text_content()
    assert "Eagle Lookout" in chart.text_content()
    tap("Close city map")
    tap("End directions")
    print("landscape routes to", name, "and Glasshouse passed", flush=True)
    assert not errors, errors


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
