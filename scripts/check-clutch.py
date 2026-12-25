"""Drive a manual car using progressive clutch travel and simultaneous touch input."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts = Path(__file__).parent
shifter = runpy.run_path(str(scripts / "check-shifter.py"))
quality = runpy.run_path(str(scripts / "check-quality.py"))
layout = shifter["layout"]


def check(browser, port, capture):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(240000)
    session = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    # Render only the frames under review. Advance the actual drivetrain and
    # steering model with controlled timestamps between touch events.
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + """
      window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
    """)
    page.goto(f"http://127.0.0.1:{port}/?city&vehicle=integra", wait_until="domcontentloaded")
    page.wait_for_selector(".road-wheel", state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    clutch = page.locator(".clutch")

    def click(label):
        button = page.get_by_role("button", name=label, exact=True)
        button.tap()
        page.evaluate("settle()")

    def point(selector, x, y, finger):
        box = page.locator(selector).bounding_box()
        return {"x": box["x"] + x * box["width"], "y": box["y"] + y * box["height"], "id": finger}

    def touch(kind, *points):
        session.send("Input.dispatchTouchEvent", {"type": "touch" + kind, "touchPoints": list(points)})
        page.evaluate("settle()")

    def advance(n=5, render=False):
        page.evaluate("args=>advanceGraphics(args)", [n, 50, render])
        return page.evaluate("car")

    def verify(pressure, state):
        assert state["clutchPressure"] == pressure, state
        label = f"↑{round(100*pressure)}%" if pressure else "Clutch"
        assert clutch.text_content() == label, (clutch.text_content(), label)
        assert clutch.evaluate("e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1"), label

    click("Switch to manual")
    assert advance()["manual"]
    click("Driving controls")
    assert page.get_by_text("Hold Clutch", exact=False).is_visible()
    if capture:
        page.screenshot(path=capture / "controls-390x844.png")
    click("Done")
    click("Start engine")
    advance(64)
    sizes = [(320, 480), (400, 320)] + layout["VIEWS"] if capture else [(390, 844)]
    for w, h in sizes:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        advance()
        data = page.evaluate(shifter["MEASURE"])
        assert not data["errors"], (w, h, data)
        down = point(".clutch", .5, .5, 1)
        gas = point(".road-pedal.throttle", .5, .42, 2)
        wheel = point(".road-wheel", .8, .5, 3)
        half = dict(down, y=down["y"]-44)
        touch("Start", down, gas, wheel)
        full = advance(14)
        verify(1, full)
        assert full["outputTorque"] == 0 and full["throttle"] > 45, full
        assert page.locator(".road-wheel").evaluate("e=>+e.ariaValueNow>40")
        if not capture:
            assert full["vehicleSpeed"] < .01, full
        touch("Move", half, gas, wheel)
        state = advance(9, bool(capture))
        verify(.5, state)
        print(w, h, "half clutch", [round(state[k], 3) for k in
              ["throttle", "vehicleSpeed", "engineRpm", "lockup", "inputTorque", "outputTorque"]], flush=True)
        assert state["vehicleSpeed"] > .1 and state["lockup"] == .5, state
        assert 0 < state["outputTorque"] == state["inputTorque"] * .5, state
        if capture:
            page.screenshot(path=capture / f"half-{w}x{h}.png")
        else:
            page.keyboard.down("q")
            verify(1, advance())
            page.keyboard.up("q")
            verify(.5, advance())
            touch("Move", dict(down, y=down["y"]-88), gas, wheel)
            released = advance()
            verify(0, released)
            assert released["lockup"] > .5, released
        touch("Move", down, gas, wheel)
        disengaged = advance()
        verify(1, disengaged)
        assert disengaged["outputTorque"] == 0
        touch("Cancel")
        verify(0, advance())
        if capture:
            # Return to rest so each size starts from a new launch.
            touch("Start", point(".road-pedal.brake", .5, .02, 1))
            assert advance(18)["vehicleSpeed"] < .01
            touch("End")
            advance(8)
    if not capture:
        touch("Start", down)
        touch("Move", half)
        verify(.5, advance())
        touch("End")
        verify(0, advance())
        touch("Start", down)
        touch("Move", half)
        verify(.5, advance())
        page.get_by_role("button", name="Open city map").evaluate("e=>e.click()")
        page.evaluate("settle()")
        verify(0, advance())
        page.keyboard.press("Escape")
        page.evaluate("settle()")
        touch("Move", down)
        verify(0, advance())
        touch("End")
        clutch.focus()
        for key in ["Space", "Enter"]:
            page.keyboard.down(key)
            verify(1, advance())
            page.keyboard.up(key)
            verify(0, advance())
        print("Q override, lift, cancel, map interruption and keyboard passed", flush=True)
    page.close()
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--port", type=int, default=4173)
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
