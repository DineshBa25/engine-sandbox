"""Exercise a stopped jet, the manual start sequence and a touch-only departure."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
layout = deck["layout"]

# A deterministic 100 ms animation step keeps the time to rotation independent
# of the machine running the browser. The live jet still substeps at 120 Hz.
TIMING = """
for (const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
  WebGL2RenderingContext.prototype[name]=()=>{};
let simTime;
window.tickJet=async n=>{
  simTime??=performance.now();
  for(let i=0;i<n;i++){
    const batch=frames;
    frames=new Map();
    simTime+=100;
    batch.forEach(fn=>fn(simTime));
  }
  await settle();
};
"""


def check(browser, port, capture, sweep):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + ("" if capture else TIMING))
    page.goto(f"http://127.0.0.1:{port}/jet.html")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    if sweep:
        for side in ("left", "right"):
            tap(f"Stop {side} engine")
            tap("Fly manually")
            tap(f"Start {side}")
            assert "Starting" in page.locator(".flight .status").inner_text()
            tap("Flight control settings")
            assert page.locator(".engine-toggles button").all_inner_texts() == ["Stop left engine", "Stop right engine"]
            tap("Done")
            tap("Hangar")
        print("left and right switch handoffs passed", flush=True)

    for side in ("left", "right"):
        tap(f"Stop {side} engine")
    if capture:
        capture.mkdir(exist_ok=True, parents=True)
        # Let the model cut fuel while the fan and core still spin down.
        page.evaluate("stepFrame()")
        page.evaluate("stepFrame()")
        page.screenshot(path=capture / "hangar.png")
    tap("Fly manually")
    starter = page.get_by_role("button", name="Start engines", exact=True)
    assert starter.is_visible()
    if sweep or capture:
        if capture:
            page.evaluate("stepFrame()")
        for w, h in deck["VIEWS"] if sweep else [(320, 480), (400, 320), *layout["VIEWS"]]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            if capture:
                page.evaluate("stepFrame()")
                page.screenshot(path=capture / f"parked-{w}x{h}.png")
            issues = page.evaluate(deck["MEASURE"])
            size = starter.bounding_box()
            assert size, (w, h, "missing start action")
            if starter.evaluate("e=>e.scrollWidth>e.clientWidth+1"):
                issues.append("start button clipped")
            print(w, h, round(size["width"]), round(size["height"]), issues, flush=True)
            if issues:
                errors.append((w, h, issues))
    else:
        page.evaluate("stepFrame()")
        depart(page, tap)
    page.close()
    assert not errors, errors


def depart(page, tap):
    def tick(n):
        page.evaluate("n=>tickJet(n)", n)

    def instrument(name):
        return page.locator(".flight .instruments>div").filter(
            has=page.get_by_text(name, exact=True)).locator("b").inner_text()

    def fans():
        return [int(n) for n in instrument("N1").rstrip("%").split("/")]

    def speed():
        return int(instrument("IAS").lower().split("kt")[0])

    def height():
        return int(instrument("Height").lower().split("ft")[0])

    def hint():
        return page.locator(".flight .status").inner_text()

    tick(2)
    assert fans() == [0, 0] and speed() == 0
    tap("Flight control settings")
    assert page.locator(".engine-toggles button").all_inner_texts() == ["Start left engine", "Start right engine"]
    tap("Done")
    tap("Park")
    assert "Set Park" in hint()
    tap("Park")
    tap("Pause")
    assert page.get_by_role("button", name="Start engines").is_disabled()
    tap("Resume")
    tap("Start engines")
    tick(10)
    assert fans() == [0, 0] and "Starting" in hint()
    tick(20)
    assert all(0 < n < 19 for n in fans())
    print("spooling", fans(), flush=True)
    tick(140)
    assert fans() == [21, 21] and speed() == 0 and "Release Park" in hint()
    print("idle on park", fans(), flush=True)

    # These events go to the real slider and yoke, including normal pointer
    # capture. Neither aircraft state nor its control handlers are patched.
    session = page.context.new_cdp_session(page)

    def touch(action, surface=None, x=0, y=0):
        points = []
        if surface:
            box = surface.bounding_box()
            points.append(dict(id=1, x=box["x"] + box["width"] * x, y=box["y"] + box["height"] * y))
        session.send("Input.dispatchTouchEvent", {"type": "touch" + action, "touchPoints": points})
        page.evaluate("settle()")

    thrust = page.get_by_role("slider", name="Thrust")
    touch("Start", thrust, .05, .5)
    touch("Move", thrust, .99, .5)
    touch("End")
    tick(60)
    assert thrust.input_value() == "100" and speed() == 0 and min(fans()) > 90
    tap("Park")
    for _ in range(30):
        if speed() >= 126:
            break
        tick(10)
    for _ in range(20):
        if speed() >= 131:
            break
        tick(1)
    print("rotation", speed(), height(), flush=True)
    assert 131 <= speed() < 141 and height() == 0
    yoke = page.locator(".flight-stick")
    touch("Start", yoke, .5, .5)
    touch("Move", yoke, .5, .97)
    tick(30)
    touch("End")
    assert height() > 0
    tap("Gear DN")
    tick(90)
    assert page.get_by_role("button", name="Gear UP").is_visible()
    print("climb", speed(), height(), hint(), flush=True)
    assert height() > 100 and "Hand flying" in hint()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--capture", type=Path, help="Render the stopped jet with full WebGL at eight sizes")
    mode.add_argument("--sweep", action="store_true", help="Check compact controls at all flight deck breakpoints")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args.port, args.capture, args.sweep)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
