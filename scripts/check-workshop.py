"""Exercise the 738 cutaway, stage picker, details and engine controls."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
layout = quality["layout"]
SIZES = [(400, 320), (320, 480), *layout["VIEWS"]]
BOUNDARIES = [(320, 320), (320, 735), (320, 736), (375, 740), (760, 735), (761, 581),
              (768, 581), (768, 580), (1024, 580), (1366, 320)]
STAGES = ["Fan", "Booster", "Compressor", "Combustor", "HP turbine", "LP turbine", "Exhaust"]
VISIBLE = """e=>{
  const b=e.getBoundingClientRect();
  return b.width && b.height && b.left>=0 && b.right<=innerWidth+1 && b.top>=0 &&
    b.bottom<=innerHeight+1 && e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True, has_touch=True)
    page.set_default_timeout(120000)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"])
    if args.readouts:
        page.add_init_script(quality["READOUTS"] + """
            window.screens=window.draws=0;
            const canvas=CanvasRenderingContext2D.prototype, fill=canvas.fillRect;
            canvas.fillRect=function(x,y,w,h){
                if(this.canvas.width===1280 && this.canvas.height===256 &&
                   x===0 && y===0 && w===1280 && h===256)screens++;
                return fill.call(this,x,y,w,h);
            };
            const gl=WebGL2RenderingContext.prototype, clear=gl.clear;
            gl.clear=function(...args){draws++;return clear.apply(this,args);};
        """)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap()
        page.evaluate("settle()")

    def draw(render=False):
        page.evaluate("r=>advanceGraphics([2,50,r])", render)

    if args.readouts:
        # Step each callback separately. Keep the animation and physics live
        # while comparing what the instrument panel actually displays.
        def quiet(label):
            page.evaluate("advanceGraphics([72,100,false])")
            readings = page.locator(".sim-console")
            before = readings.text_content()
            page.evaluate("screens=draws=0")
            n = page.evaluate("readouts(30)")
            paintings, clears = page.evaluate("[screens,draws]")
            assert clears >= 25, (label, clears)
            if label == "Cockpit":
                print("Panel repaints", paintings, "WebGL clears", clears, flush=True)
                assert paintings == (15 if args.baseline else 0), paintings
            assert before == readings.text_content(), label
            print(label, n, "commits in 30 callbacks", flush=True)
            assert n == (15 if args.baseline else 0), (label, n)

        quiet("Hangar")
        tap("Cockpit")
        quiet("Cockpit")
        power = page.get_by_role("slider", name="Thrust", exact=True)
        left = page.get_by_role("meter", name="Left fan speed")
        right = page.get_by_role("meter", name="Right fan speed")
        def speed(dial):
            return float(dial.get_attribute("aria-valuenow"))
        initial = speed(left)
        page.keyboard.down("w")
        assert page.evaluate("readouts(10)") >= 4
        page.keyboard.up("w")
        assert int(power.input_value()) > 45 and speed(left) > initial
        assert page.evaluate("screens") >= 4
        print("Increased power", power.input_value(), "fan", speed(left), flush=True)
        tap("Stop right engine")
        assert page.evaluate("readouts(10)") >= 4
        assert speed(right) < speed(left) and button("Start right engine").is_visible()
        tap("Start right engine")
        page.evaluate("advanceGraphics([180,100,false])")
        assert abs(speed(left) - speed(right)) < .2
        quiet("Restored power")
        if args.capture:
            page.locator(".pilot-look button", has_text="panel").tap()
            page.evaluate("settle()")
            for w, h in SIZES:
                page.set_viewport_size({"width":w, "height":h})
                page.evaluate("settle()")
                page.evaluate("advanceGraphics([4,60,true])")
                page.screenshot(path=args.capture / f"cockpit-{w}x{h}.png")
                print("Cockpit", w, h, flush=True)
            page.set_viewport_size({"width":400, "height":320})
            page.evaluate("settle()")
            if not args.baseline:
                assert page.evaluate("screens") == 0
        tap("Orbit")
        tap("Engine")
        quiet("Engine cutaway")
        tap("Details")
        detail = page.get_by_role("dialog", name="Engine details").locator(".instruments b").first
        fan = detail.text_content()
        tap("Close")
        tap("Cut fuel")
        tap("Details")
        assert page.evaluate("readouts(10)") >= 4
        assert detail.text_content() != fan
        tap("Close")
        assert button("Details").evaluate("e=>e===document.activeElement")
        page.keyboard.press("Enter")
        assert detail.is_visible()
        page.keyboard.press("Escape")
        page.evaluate("settle()")
        assert button("Details").evaluate("e=>e===document.activeElement")
        assert button("Start L").is_visible()
        tap("Start L")
        tap("Orbit")
        assert button("Stop left engine").is_visible()
        print("Right engine, cutaway, details and restart passed", flush=True)
        assert not errors, errors[:5]
        page.close()
        return

    tap("Engine")
    picker = page.get_by_role("combobox", name="Engine stage")
    details = page.get_by_role("dialog", name="Engine details")
    assert page.locator(".stages button").all_text_contents() == STAGES
    assert page.locator(".stage-picker option").all_text_contents() == STAGES
    throttle = page.get_by_role("slider", name="Thrust", exact=True)
    sizes = SIZES if args.capture else list(dict.fromkeys(SIZES + BOUNDARIES + deck["VIEWS"]))
    for w, h in sizes:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        compact = h <= 580 or (w <= 760 and h <= 735)
        assert picker.is_visible() == compact, (w, h)
        assert button("Details").is_visible() == compact
        assert page.locator(".workshop .tools button:visible").count() == 5
        issues = page.evaluate(deck["MEASURE"])
        if issues:
            errors.append((w, h, issues))
        if not throttle.evaluate(VISIBLE):
            errors.append((w, h, "thrust hidden"))
        if compact:
            assert picker.evaluate(VISIBLE), (w, h)
        if (w, h) not in SIZES:
            continue
        for index, stage in enumerate(STAGES):
            if compact:
                picker.select_option(label=stage)
                page.evaluate("settle()")
            else:
                tap(stage)
            draw(bool(args.capture and index == 2))
            assert page.locator(".stages button[aria-pressed=true]").inner_text() == stage
            if args.capture and index == 2:
                page.screenshot(path=args.capture / f"cutaway-{w}x{h}.png")
            if compact:
                tap("Details")
                assert details.get_by_role("heading").inner_text() == stage
                assert details.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
                assert button("Close").evaluate(VISIBLE)
            lesson = page.locator(".lesson:visible")
            assert lesson.locator("strong").inner_text().startswith(f"0{index+1}")
            assert lesson.locator(".instruments b:visible").count() == 5
            if compact:
                if args.capture and index == 2:
                    page.screenshot(path=args.capture / f"details-{w}x{h}.png")
                if index == 0:
                    page.keyboard.press("Escape")
                    page.evaluate("settle()")
                else:
                    tap("Close")
                assert not details.is_visible()
                assert button("Details").evaluate("e=>e===document.activeElement")
        print(w, h, "all engine stages", issues, flush=True)
    page.set_viewport_size({"width": 400, "height": 320})
    page.evaluate("settle()")
    assert picker.input_value() == "6"
    tap("Cut fuel")
    tap("Details")
    n1 = details.locator(".instruments b").first
    rpm = n1.inner_text()
    page.evaluate("advanceGraphics([25,50,false])")
    assert n1.inner_text() != rpm
    tap("Close")
    for action in ["Start L", "Airflow", "Slow motion", "Freeze", "Spin", "On wing", "Isolate", "Orbit"]:
        tap(action)
    assert throttle.evaluate(VISIBLE)
    page.close()
    print(len(sizes), "cutaway layouts", "errors", errors[:4], flush=True)
    assert not errors, errors[:4]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--readouts", action="store_true", help="Measure hangar commits and both engine switches")
    cli.add_argument("--baseline", action="store_true", help="Expect the original periodic updates")
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
