"""Test optional feedback requests with simulated touch and vibration in Chromium."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

touch = runpy.run_path(str(Path(__file__).with_name("check-centering.py")))
SCENES = touch["SCENES"]
DRIVER = touch["DRIVER"] + """
window.pulses=[];
window.allowed=false;
Object.defineProperty(navigator,'vibrate',{configurable:true,value:n=>{
  pulses.push(n);
  return allowed;
}});
"""


def check(browser, base, mode):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("localStorage.setItem('sim.flight-panel.v1','full');")
    page.add_init_script(DRIVER)
    page.goto(base + SCENES[mode], timeout=180000)
    page.wait_for_selector(".sim-stage canvas")
    cdp = page.context.new_cdp_session(page)
    driving = mode == "drive"
    surface = page.locator(".road-wheel" if driving else ".flight-stick")
    pedal = page.locator(".road-pedal.brake" if driving else ".rudder-pedal")
    settings = "Driving controls" if driving else "Flight control settings"
    prefs = "sim.road-controls.v1" if driving else "sim.flight-controls.v1"
    checkbox = page.get_by_role("checkbox", name="Touch vibration")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()

    def point(element, x, y=.5):
        box = element.bounding_box()
        return {"x": box["x"] + x * box["width"], "y": box["y"] + y * box["height"], "id": 1}

    def dispatch(verb, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch" + verb, "touchPoints": list(points)})

    def check_pulses(expected):
        value = page.evaluate("pulses")
        assert value == expected, (mode, value, expected)

    def neutral():
        page.wait_for_function("readStick().every(v=>Math.abs(v)<=1)", timeout=20000)

    if mode == "jet":
        tap("Fly manually")
    surface.wait_for()
    dispatch("Start", point(surface, .96))
    page.wait_for_function("readStick()[0]>98", timeout=20000)
    dispatch("End")
    neutral()
    check_pulses([])
    tap(settings)
    assert not checkbox.is_checked()
    checkbox.evaluate("e=>e.closest('label').scrollIntoView({block:'center'})")
    checkbox.tap()
    assert not checkbox.is_checked()
    assert page.get_by_text("This browser blocked vibration.", exact=False).is_visible()
    check_pulses([20])
    page.evaluate("allowed=true; pulses=[]")
    checkbox.tap()
    assert checkbox.is_checked()
    check_pulses([20])
    assert page.evaluate("key=>JSON.parse(localStorage.getItem(key)).vibrate", prefs)
    tap("Done")
    surface.wait_for()
    print(mode, "silent by default, blocked preview and opt-in passed", flush=True)
    page.wait_for_timeout(150)
    page.evaluate("pulses=[]")
    center = point(surface, .5)
    dispatch("Start", center)
    dispatch("Move", point(surface, .96))
    page.wait_for_function("readStick()[0]>98", timeout=20000)
    page.wait_for_timeout(150)
    dispatch("Move", point(surface, .97))
    check_pulses([20])
    dispatch("Move", center)
    neutral()
    dispatch("Cancel")
    check_pulses([20, 12])
    page.wait_for_timeout(150)
    dispatch("Start", point(pedal, .5, .04) if driving else point(pedal, .96))
    page.wait_for_function("s=>+document.querySelector(s).ariaValueNow===100",
                           arg=".road-pedal.brake" if driving else ".rudder-pedal", timeout=20000)
    dispatch("End")
    check_pulses([20, 12, 20])
    page.wait_for_timeout(150)
    mouse = point(surface, .04)
    page.mouse.click(mouse["x"], mouse["y"])
    check_pulses([20, 12, 20])
    tap(settings)
    assert checkbox.is_checked()
    tap("Reset defaults")
    assert not checkbox.is_checked()
    tap("Done")
    surface.wait_for()
    dispatch("Start", point(surface, .96))
    page.wait_for_function("readStick()[0]>98", timeout=20000)
    dispatch("End")
    neutral()
    check_pulses([20, 12, 20])
    page.evaluate("Object.defineProperty(navigator,'vibrate',{configurable:true,value:undefined})")
    tap(settings)
    assert page.get_by_role("checkbox", name="Center on first touch").is_visible()
    assert not checkbox.count()
    tap("Done")
    assert not errors, errors
    page.close()
    print(mode, "stop, neutral, pedal, silent mouse, reset and missing API passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=SCENES)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else SCENES:
                check(browser, f"http://127.0.0.1:{args.port}", mode)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
