"""Exercise independent flight tilt throws and centering with simulated sensors."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
motion = runpy.run_path(str(Path(__file__).with_name("check-motion.py")))
layout = quality["layout"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    errors = []
    page.set_default_timeout(240000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"] + motion["SENSORS"])
    root = f"http://127.0.0.1:{args.port}"
    panel = page.locator(".tilt-panel")
    roll = panel.get_by_role("slider", name="Full roll angle")
    pitch = panel.get_by_role("slider", name="Full pitch angle")
    center = panel.locator(".tilt-center")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def axes(x, y):
        page.wait_for_function("""expected=>[...document.querySelectorAll('.tilt-meter span:last-child')]
          .map(el=>el.textContent).join()===expected""", arg=f"{x}%,{y}%", polling=50, timeout=10000)

    def enable():
        page.evaluate("permission='granted'")
        tap("Enable tilt")
        roll.wait_for()

    for mode in ["skyhawk", "jet"]:
        jet = mode == "jet"
        if jet:
            page.get_by_role("button", name="Aircraft", exact=True).tap()
            page.get_by_role("link", name="Alder Air 738").tap()
            page.wait_for_url("**/jet.html*")
            tap("Fly manually")
        else:
            page.goto(root+"/aircraft.html")
            page.evaluate("""localStorage.setItem('sim.tilt.flight.v1',
                           JSON.stringify({range:35,smoothing:0,invertRoll:false}))""")
            page.reload()
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        # An active page needs a playable scene only for captures or live input.
        if args.capture:
            page.evaluate("stepFrame()")
        tap("Flight control settings")
        assert panel.get_by_role("button", name="Enable tilt").count()
        enable()
        if not jet:
            assert roll.input_value() == pitch.input_value() == "35"
            roll.fill("40")
            assert pitch.input_value() == "35"
            pitch.fill("20")
        assert roll.input_value() == "40" and pitch.input_value() == "20"
        page.evaluate("pose(0,-20)")
        tap("Recenter")
        page.evaluate("pose(10,0)")
        axes(50, 50)
        tap("Pitch only")
        axes(50, 0)
        page.evaluate("pose(20,0)")
        axes(50, 50)
        tap("Roll only")
        axes(0, 50)
        tap("Recenter")
        axes(0, 0)
        for width, height in layout["VIEWS"]:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("settle()")
            page.evaluate("pose(0,-20)")
            tap("Recenter")
            page.evaluate("pose(10,0)")
            axes(50, 50)
            center.evaluate("e=>e.scrollIntoView({block:'center'})")
            page.evaluate("settle()")
            assert center.evaluate("""group=>[...group.children].every(e=>{
              const b=e.getBoundingClientRect();
              return b.height>=44 && b.width>=44 && e.scrollWidth<=e.clientWidth+1 &&
                     e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
            })"""), (mode, width, height)
            assert panel.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            if args.capture:
                page.evaluate("advanceGraphics([1,300,true])")
                page.screenshot(path=args.capture / f"{mode}-tilt-{width}x{height}.png")
            print(mode, width, height, "40° roll, 20° pitch, both at 50%", flush=True)
        page.evaluate("""()=>{
          rotation=90;
          screen.orientation.dispatchEvent(new Event("change"));
          pose(0,0);
          pose(0,-10);
        }""")
        axes(0, 50)
        page.evaluate("pose(20,0)")
        axes(50, 0)
        tap("Done")
        if args.capture:
            page.evaluate("advanceGraphics([2,100,false])")
            assert page.locator(".flight-stick i").evaluate("e=>parseFloat(e.style.left)>63")
            page.locator(".flight-stick").tap()
            page.evaluate("advanceGraphics([2,100,false])")
            assert page.locator(".flight-stick").get_attribute("data-tilt") == "false"
        if jet:
            tap("Flight control settings")
            tap("Reset defaults")
            enable()
            assert roll.input_value() == pitch.input_value() == "30"
            tap("Done")
    page.goto(root+"/?city")
    tap("Driving controls")
    page.evaluate("permission='granted'")
    tap("Enable tilt")
    assert panel.get_by_role("slider", name="Full input angle").input_value() == "30"
    assert not roll.count() and not pitch.count() and center.locator("button").count() == 1
    tap("Done")
    page.close()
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
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
