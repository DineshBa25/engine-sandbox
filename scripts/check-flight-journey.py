"""Start and fly the Skyhawk, switch aircraft, land the jet and shut it down."""
import argparse
from pathlib import Path
import re
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]


def check(browser, port):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    # Preserve the renderer and physical model. Rasterization and screen layout
    # are covered separately in check-flight-deck and the capture scripts.
    page.add_init_script(layout["DRIVER"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{port}/aircraft.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def advance(n):
        page.evaluate("n=>advanceGraphics([n,100,false])", n)

    def yoke(jet):
        tap("Flight control settings")
        for name in ["Larger flight controls", "Center on first touch"]:
            option = page.get_by_role("checkbox", name=name, exact=True)
            assert option.is_checked() == jet
            if not jet:
                option.check()
        tap("Done")
        rect = page.locator(".flight-stick").bounding_box()
        assert rect["height"] >= (131 if jet else 180), rect
        assert page.locator(".rudder-pedal").bounding_box()["height"] >= 50

        def touch(kind, x=None, y=None):
            points = [] if x is None else [{"id": 1, "x": rect["x"]+x*rect["width"],
                                            "y": rect["y"]+y*rect["height"]}]
            cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": points})
            page.evaluate("settle()")

        touch("Start", .6 if jet else .4, .4)
        touch("Move", .3 if jet else .7, .7)
        advance(5)
        x, y = axes()
        assert (x < 40 if jet else x > 60) and y > 55, (x, y)
        touch("End")
        advance(5)
        assert all(abs(v-50)<1 for v in axes())
        print("jet" if jet else "skyhawk", "touch and release", round(x), round(y), flush=True)

    def axes():
        return page.locator(".flight-stick i").evaluate("e=>[parseFloat(e.style.left),parseFloat(e.style.top)]")

    tap("Start engine")
    page.get_by_label("Throttle", exact=True).tap()
    advance(15)
    rpm = int(page.locator(".digital-rpm").inner_text().split()[0])
    assert rpm > 650, rpm
    print("Skyhawk startup", rpm, "rpm", flush=True)
    tap("Cockpit")
    tap("Take off")
    page.evaluate("stepFrame()")

    def readings():
        values = page.locator(".hud-tape span,.gauges dd").evaluate_all("a=>a.map(e=>parseInt(e.textContent))")
        if page.locator(".flight-hud").count():
            speed, heading, altitude, climb = values
            return [speed, altitude, heading, climb]
        return values

    for _ in range(18):
        advance(20)
        if readings()[1] > 35:
            break
    speed, height, _, climb = readings()
    assert speed > 60 and height > 35 and climb > 0, readings()
    print("Skyhawk", height, "ft", speed, "kt", climb, "ft/min", flush=True)
    assert page.locator(".flight-hud").is_visible()
    picker = page.get_by_role("dialog", name="Choose aircraft")
    tap("Flight menu")
    tap("Aircraft")
    assert picker.get_by_role("status").inner_text()=="Flight paused"
    before = readings()
    advance(9)
    assert readings()==before
    tap("Close aircraft selector")
    advance(8)
    assert readings()[1]>before[1],readings()
    print("selector held the Skyhawk climb and resumed",flush=True)
    tap("Camera views")
    tap("Chase")
    tap("Open city map")
    before = readings()
    advance(5)
    assert readings() == before
    tap("Close city map")
    tap("Flight menu")
    tap("Full panel")
    yoke(False)
    tap("Reset flight")
    advance(2)
    assert readings()[1] == 0
    tap("Flight view")
    tap("Flight menu")
    tap("Aircraft")
    page.get_by_role("link", name="Alder Air 738").tap()
    page.wait_for_url("**/jet.html?city")
    page.locator(".flight-hud").wait_for()
    page.evaluate("stepFrame()")
    advance(5)
    speed,height,*_=readings()
    assert 170 < speed < 215 and 1450 < height < 1650, (speed,height)
    assert page.get_by_role("button",name="Gear UP").is_visible()
    tap("Camera views")
    assert page.get_by_role("button",name="Chase",exact=True).get_attribute("aria-pressed")=="true"
    tap("Chase")
    print("Jet city transfer",height,"ft",speed,"kt",flush=True)
    tap("Flight menu")
    tap("Runway")
    advance(3)
    assert readings()[:2]==[0,0] and page.get_by_role("button",name="Release park").is_visible()
    tap("Flight menu")
    tap("Full panel")
    yoke(True)
    tap("Pause")
    assert not page.locator(".flight-stick").count()
    tap("Aircraft")
    page.keyboard.press("Escape")
    page.evaluate("settle()")
    assert page.get_by_role("button",name="Resume",exact=True).is_visible()
    tap("Resume")
    assert page.locator(".flight-stick").get_attribute("data-tilt") == "false"
    tap("Chase")
    tap("Final")
    tap("1x speed")
    tap("2x speed")
    advance(4)
    tap("Aircraft")
    assert picker.get_by_role("status").inner_text()=="Flight paused"
    instruments = page.locator(".instruments")
    before = instruments.text_content()
    advance(9)
    assert instruments.text_content()==before
    picker.locator("[aria-current=page]").tap()
    page.evaluate("settle()")
    advance(5)
    assert instruments.text_content()!=before
    print("selector preserved manual pause and held the jet approach",flush=True)
    status = page.locator(".status")
    for _ in range(12):
        advance(20)
        if "Landed" in status.inner_text():
            break
    touchdown = re.search(r"Landed / (\d+) fpm", status.inner_text())
    assert touchdown and 0 < int(touchdown[1]) < 450, status.inner_text()
    print("Jet touchdown", touchdown[1], "ft/min", flush=True)
    tap("Take controls")
    tap("Flight control settings")
    for side in ["left", "right"]:
        tap("Stop "+side+" engine")
        assert page.get_by_role("button", name="Start "+side+" engine", exact=True).count() == 1
    tap("Done")
    advance(5)
    page.close()
    assert not errors, errors[:5]
    print("Jet engine switches off", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args.port)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
