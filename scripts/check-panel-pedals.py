"""Exercise both engineering pedals through the rendered controls and drivetrain."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]


def check(browser, port, baseline, capture, drive, shift=False):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["ROAD_PANEL"] + quality["PROBE"] + """
      window.addEventListener('engine:drivetrain',e=>window.car=e.detail);
    """)
    route = "/?vehicle=integra" + ("&city" if drive else "")
    page.goto(f"http://127.0.0.1:{port}{route}")
    page.locator(".sim-stage canvas").first.wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    toggle = page.locator(".drawer-rail-toggle")
    controls = page.locator(".controls-primary")

    def advance(render=False):
        page.evaluate("args=>advanceGraphics(args)", [20, 50, render])
        return page.evaluate("[Math.round(car.throttleTarget),Math.round(car.brake)]")

    def expect(gas, brake):
        levels = advance()
        assert levels == [gas, brake], (levels, gas, brake)

    def scroll():
        controls.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.evaluate("settle()")

    def set_panel(opened):
        # Dismiss without ending the active touch so the panel must release it.
        if opened:
            toggle.tap()
        else:
            toggle.evaluate("e=>e.click()")
        page.wait_for_timeout(300)
        assert toggle.get_attribute("aria-expanded") == str(opened).lower()
        if opened:
            scroll()

    def pedal(axis):
        return page.locator("#" + axis + "Pedal")

    def point(axis, percent):
        target = pedal(axis)
        rect = target.bounding_box()
        assert rect and rect["height"] >= 80 and rect["width"] >= 44, rect
        # AxisSlider reserves a fingertip margin at each end of its travel.
        x = rect["x"] + rect["width"]/2
        y = rect["y"] + 12 + (rect["height"]-24)*(1-percent/100)
        assert target.evaluate("(e,[x,y])=>e.contains(document.elementFromPoint(x,y))", [x, y]), (axis, rect, percent)
        return {"x": x, "y": y, "id": 1 if axis == "brake" else 2}

    def touch(kind, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": list(points)})
        page.evaluate("settle()")

    idle_brake = 100 if drive else 0
    set_panel(True)
    if shift:
        flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
        gears = page.locator('[data-group="trans"]')
        ignition = page.locator("#engineStart")
        for w, h in ([(400, 320)] if baseline or drive else flight["SIZES"]):
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            scroll()
            brake = point("brake", 75)
            touch("Start", brake)
            expect(0, 75)
            buttons = page.locator('#engineStart,[data-group="trans"] button')
            reach = buttons.evaluate_all("""buttons=>buttons.map(e=>{
              const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
              return [Math.floor(r.width),Math.floor(r.height),
                [[0,0],[-20,0],[20,0],[0,-20],[0,20]].every(([dx,dy])=>
                  e.contains(document.elementFromPoint(x+dx,y+dy)))];
            })""")

            def second(button):
                flight["tap_while_holding"](page, cdp, [brake], button)
                expect(0, 75)
                return page.evaluate("[car.running, car.transmission]")

            start = second(ignition)
            print("braking", w, h, "ignition", start, "targets", reach, flush=True)
            if baseline:
                assert start == [False, "D"] and not all(item[-1] for item in reach)
                touch("End")
                break
            assert start == [True, "D"]
            assert len(reach) == 4 and all(min(x, y) >= 44 and clean for x, y, clean in reach), reach
            assert ignition.get_attribute("aria-label") == "Stop engine from panel"
            for gear in ("N", "R", "D"):
                assert second(gears.locator(f'[data-value="{gear}"]')) == [True, gear]
                assert gears.locator('[aria-pressed="true"]').inner_text() == gear
                if capture and gear == "R":
                    assert advance(True) == [0, 75]
                    page.screenshot(path=capture / f"panel-{w}x{h}.png", scale="css")
            assert second(ignition) == [False, "D"]
            assert ignition.get_attribute("aria-label") == "Start engine from panel"
            touch("End")
            expect(0, idle_brake)
        page.close()
        assert not errors, errors[:5]
        return
    for w, h in [(390, 844)] if baseline or drive else layout["VIEWS"]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        scroll()
        touch("Start", point("brake", 25))
        light = advance()
        touch("Move", point("brake", 75))
        firm = advance(bool(capture))
        if capture:
            page.screenshot(path=capture / f"brake-{w}x{h}.png", scale="css")
        # A release elsewhere must not affect the held pedal.
        page.mouse.click(1, 1)
        remaining = advance()
        print(w, h, "light", light, "firm", firm, "after another release", remaining, flush=True)
        assert light == [0, 100 if baseline else 25]
        assert firm == [0, 100 if baseline else 75]
        assert remaining == [0, 0 if baseline else 75]
        touch("End")
        expect(0, idle_brake)
        if baseline:
            break
        gas = point("throttle", 50)
        touch("Start", gas)
        expect(50, 0)
        touch("Start", gas, point("brake", 50))
        expect(0, 50)
        touch("Move", point("throttle", 75), point("brake", 25))
        expect(0, 25)
        touch("End")
        expect(0, idle_brake)
        for axis in ["throttle", "brake"]:
            slider = pedal(axis)
            assert slider.get_attribute("aria-orientation") == "vertical"
            slider.focus()
            page.keyboard.down("ArrowUp")
            expect(5 if axis == "throttle" else 0, 5 if axis == "brake" else 0)
            page.keyboard.up("ArrowUp")
            expect(0, idle_brake)
        touch("Start", point("throttle", 75))
        expect(75, 0)
        set_panel(False)
        expect(0, 0)
        touch("End")
        set_panel(True)
        touch("Start", point("brake", 50))
        expect(0, 50)
        touch("Cancel")
        expect(0, idle_brake)
        if (w, h) == (390, 844):
            touch("Start", point("throttle", 50))
            expect(50, 0)
            page.evaluate("window.dispatchEvent(new Event('blur'))")
            expect(0, 100 if drive else 0)
            page.evaluate("window.dispatchEvent(new Event('focus'))")
            touch("Move", point("throttle", 75))
            expect(0, idle_brake)
            touch("End")
            touch("Start", point("brake", 75))
            expect(0, 75)
            summary = page.locator(".controls-panel .drawer-summary")
            summary.evaluate("e=>e.click()")
            page.evaluate("settle()")
            expect(0, idle_brake)
            touch("End")
            summary.evaluate("e=>e.click()")
            page.evaluate("settle()")
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--baseline", action="store_true")
    parser.add_argument("--drive", action="store_true")
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--shift", action="store_true", help="Use panel ignition and gears while braking")
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args.port, args.baseline, args.capture, args.drive, args.shift)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
