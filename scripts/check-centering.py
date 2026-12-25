"""Exercise real Chromium touch gestures against each simulator on a local build."""
import argparse
import shutil

from playwright.sync_api import sync_playwright

SCENES = {"skyhawk": "/aircraft.html", "jet": "/jet.html", "drive": "/?city"}

# Retain the simulation, capture events and instrument updates without waiting on
# software GPU draws. check-layout.py covers rendered frames separately.
DRIVER = """
for (const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"])
  WebGL2RenderingContext.prototype[name]=()=>{};
window.addEventListener("engine:drivetrain",e=>window.telemetry=e.detail);
window.readStick=()=>{
  const wheel=document.querySelector(".road-wheel");
  if (wheel) return [Number(wheel.ariaValueNow),0];
  const {left,top}=document.querySelector(".flight-stick i").style;
  return [left,top].map(v=>Math.round((parseFloat(v)-50)/.38));
};
"""


def check(browser, base, mode):
    page = browser.new_page(viewport={"width": 320, "height": 568}, is_mobile=True, has_touch=True)
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("localStorage.setItem('sim.flight-panel.v1','full');")
    page.add_init_script(DRIVER)
    page.goto(base + SCENES[mode], timeout=180000)
    page.wait_for_selector(".sim-stage canvas")
    session = page.context.new_cdp_session(page)
    driving = mode == "drive"
    surface = page.locator(".road-wheel" if driving else ".flight-stick")
    pedal = page.locator(".road-pedal.brake" if driving else ".rudder-pedal")
    settings = "Driving controls" if driving else "Flight control settings"
    center = page.get_by_role("checkbox", name="Center on first touch")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()

    def point(element, x, y, finger=1):
        box = element.bounding_box()
        return {"x": box["x"] + x * box["width"], "y": box["y"] + y * box["height"], "id": finger}

    def touch(verb, *points):
        session.send("Input.dispatchTouchEvent", {"type": "touch" + verb, "touchPoints": list(points)})

    def neutral():
        page.wait_for_function("readStick().every(v=>Math.abs(v)<=1)", timeout=15000)

    if mode == "jet":
        tap("Fly manually")
    elif mode == "skyhawk":
        tap("Controls")
    surface.wait_for()
    # The old absolute mode is the default, even for an off-center grab.
    touch("Start", point(surface, .25, .3))
    page.wait_for_function("readStick()[0]<-45", timeout=15000)
    before = page.evaluate("readStick()")
    touch("End")
    neutral()
    tap(settings)
    assert not center.is_checked()
    center.tap()
    assert center.is_checked()
    tap("Done")
    surface.wait_for()
    origin = point(surface, .25, .3)
    foot = point(pedal, .8, .28, 2)
    touch("Start", origin, foot)
    page.wait_for_function("s=>+document.querySelector(s).ariaValueNow>40",
                           arg=".road-pedal.brake" if driving else ".rudder-pedal")
    page.wait_for_timeout(300)
    assert page.evaluate("readStick()") == [0, 0]
    print(mode, "initial input", before, "-> [0, 0]", flush=True)
    for direction in (-1, 1):
        # Cross the surface boundary without losing the captured pointer.
        touch("Move", {"x": 3 if direction < 0 else 317, "y": 3 if direction < 0 else 565, "id": 1}, foot)
        page.wait_for_function("([d,n])=>readStick().slice(0,n).every(v=>v*d>=98)",
                               arg=[direction, 1 if driving else 2], timeout=20000)
        assert int(pedal.get_attribute("aria-valuenow")) > 40
        touch("Move", origin, foot)
        neutral()
    touch("Cancel")
    page.wait_for_function("s=>+document.querySelector(s).ariaValueNow===0",
                           arg=".road-pedal.brake" if driving else ".rudder-pedal")

    # The second gesture must have a new origin. A rotation cancels that
    # gesture even if the browser continues to send events for the same finger.
    touch("Start", point(surface, .8, .7))
    page.wait_for_timeout(300)
    assert page.evaluate("readStick()") == [0, 0]
    touch("Move", point(surface, .5, .45))
    page.wait_for_function("readStick()[0]<-35", timeout=15000)
    page.set_viewport_size({"width": 568, "height": 320})
    neutral()
    touch("End")
    tap(settings)
    assert center.is_checked()
    tap("Reset defaults")
    assert not center.is_checked()
    tap("Done")
    surface.wait_for()
    touch("Start", point(surface, .25, .3))
    page.wait_for_function("readStick()[0]<-45", timeout=15000)
    touch("End")
    neutral()
    assert not errors, errors
    page.close()
    print(mode, "full travel, simultaneous pedals, new origin, rotation and reset passed", flush=True)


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
