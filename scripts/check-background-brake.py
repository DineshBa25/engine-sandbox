"""Switch Chromium tabs while stopped, driving, reversing and using the map."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]


def check(browser, port, capture):
    context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                                  has_touch=True, reduced_motion="reduce")
    other = context.new_page()
    page = context.new_page()
    page.set_default_timeout(180000)
    cdp = context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + """
      window.addEventListener('engine:drivetrain',e=>window.car=e.detail);
      window.interruptions=0;
      window.addEventListener('blur',e=>{if(e.isTrusted)interruptions++});
    """)
    page.goto(f"http://127.0.0.1:{port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    # Playwright keeps all pages focused. Disable this after navigation has
    # selected the simulator's renderer process.
    cdp.send("Emulation.setFocusEmulationEnabled", {"enabled": False})

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def advance(n, draw=False):
        page.evaluate("args=>advanceGraphics(args)", [n, 50, draw])
        return page.evaluate("[car.vehicleSpeed, car.throttle, car.brake, car.transmission]")

    def parked(label, gear="D", frames=50):
        state = advance(frames)
        print(label, state, flush=True)
        assert state == [0, 0, 100, gear], state

    def away():
        before = page.evaluate("interruptions")
        other.bring_to_front()
        page.wait_for_function("!document.hasFocus()", polling=50, timeout=10000)
        page.evaluate("settle()")
        assert page.evaluate("interruptions") == before + 1
        assert page.locator(".road-pedal.brake").get_attribute("aria-valuenow") == "100"

    def resume():
        page.bring_to_front()
        page.wait_for_function("document.hasFocus()", polling=50, timeout=10000)
        page.evaluate("settle()")
        assert page.locator(".road-pedal.brake").get_attribute("aria-valuenow") == "0"

    page.keyboard.down("s")
    tap("Start engine")
    parked("idling", frames=55)
    assert page.evaluate("car.running")
    away()
    parked("away from idle", frames=100)
    if capture:
        for w, h in [(320, 480), (400, 320)] + layout["VIEWS"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            assert not page.evaluate("document.hasFocus()")
            # The first frame after rotation redraws the inactive camera.
            assert advance(1, True) == [0, 0, 100, "D"]
            assert page.locator(".road-pedal.brake em").inner_text() == "HELD"
            page.screenshot(path=capture / f"held-{w}x{h}.png")
        page.set_viewport_size({"width": 390, "height": 844})
    resume()
    page.keyboard.up("s")
    page.keyboard.down("w")
    moving = advance(40)
    print("driving", moving, flush=True)
    assert moving[0] > 1 and moving[1] > 50
    away()
    parked("stopped after forward acceleration")
    resume()
    page.keyboard.down("w")  # repeated key from the old press
    assert advance(15)[1:3] == [0, 0]
    page.keyboard.up("w")

    tap("Open city map")
    parked("map")
    away()
    resume()
    parked("returned to the open map")
    tap("Close city map")
    page.keyboard.down("s")
    parked("brake")
    tap("Select Reverse")
    page.keyboard.up("s")
    tap("Driving controls")
    page.get_by_role("checkbox", name="Hold throttle after release").check()
    tap("Done")
    assert advance(15)[1:] == [0, 0, "R"]
    page.locator(".road-pedal.throttle").tap()
    reverse = advance(35)
    print("reverse touch latch", reverse, flush=True)
    assert reverse[0] > .6 and reverse[1] > 20 and reverse[3] == "R"
    away()
    parked("stopped in reverse", "R")
    resume()
    assert advance(15)[1:] == [0, 0, "R"]
    assert page.locator(".road-pedal.throttle").get_attribute("aria-valuenow") == "0"
    page.locator(".road-pedal.throttle").tap()
    assert advance(10)[1] > 10
    print("new throttle accepted after", page.evaluate("interruptions"), "tab switches", flush=True)
    context.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args.port, args.capture)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
