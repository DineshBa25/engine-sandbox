"""Fly the Skyhawk short final, flare, stop and retry using touch alone."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
chart = runpy.run_path(str(Path(__file__).with_name("check-flight-map.py")))
layout = deck["layout"]
views = [(320, 480), (400, 320), *layout["VIEWS"], (768, 360)]

# Keep the live flight model, cameras, city and collision checks on every frame.
# Only rasterize frames requested for inspection on the software renderer.
DRIVER = """
let present=false, flightTime;
for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
  const original=WebGL2RenderingContext.prototype[key];
  WebGL2RenderingContext.prototype[key]=function(...args){
    if(present)return original.apply(this,args);
  };
}
window.flyFrames=async ([steps,draw])=>{
  flightTime??=performance.now();
  for(let i=0;i<steps;i++){
    present=draw && i===steps-1;
    flightTime+=100;
    const batch=frames;
    frames=new Map();
    batch.forEach(fn=>fn(flightTime));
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
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + DRIVER)
    page.goto(f"http://127.0.0.1:{port}/aircraft.html?city")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")
    session = page.context.new_cdp_session(page)
    if capture:
        capture.mkdir(parents=True, exist_ok=True)

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.evaluate("settle()")

    def advance(n=1, photo=None):
        page.evaluate("args=>flyFrames(args)", [n, bool(photo and capture)])
        if photo and capture:
            page.screenshot(path=capture / (photo + ".png"))

    def contact(action, selector=None, x=.5, y=.5):
        points = []
        if selector:
            box = page.locator(selector).bounding_box()
            points.append(dict(id=1, x=box["x"]+x*box["width"], y=box["y"]+y*box["height"]))
        session.send("Input.dispatchTouchEvent", {"type": "touch"+action, "touchPoints": points})
        page.evaluate("settle()")

    def instruments():
        return page.locator(".gauges dd").evaluate_all("items=>items.map(d=>parseInt(d.textContent))")

    def hint():
        return page.locator(".flight-hint").inner_text()

    page.evaluate("stepFrame()")
    tap("Open city map")
    tap("Practice landing on runway 36")
    advance()
    print("short final", instruments(), hint(), flush=True)
    assert "Retry final" in page.locator(".flight-stage").inner_text()
    assert instruments()[0] == 65 and 123 < instruments()[1] < 130
    assert page.locator('.flaps [aria-pressed="true"]').inner_text() == "20°"

    if capture or sweep:
        sizes = views + ([(400, 351), (400, 352), (559, 351), (559, 352), (560, 320)] if sweep else [])
        for w, h in sizes:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            tap("Retry final")
            advance(1, f"final-{w}x{h}")
            issues = page.evaluate(deck["MEASURE"])
            assert not issues, (w, h, issues)
            height = page.locator(".sim-stage").bounding_box()["height"]
            tap("Open city map")
            # Inspect the paused scene over the same rendered flight frame.
            if capture:
                page.screenshot(path=capture / f"map-{w}x{h}.png")
            panel = page.locator(".city-map")
            assert panel.evaluate("e=>e.scrollTop") == 0, (w, h)
            stats = panel.evaluate(chart["MEASURE"])
            assert stats["overflow"] <= 1 and stats["visible"] >= stats["height"] - 1, (w, h, stats)
            target = page.locator(".runway-final")
            if w < 560 and h < 352:
                target.evaluate("e=>e.scrollIntoView({block:'center'})")
                page.evaluate("settle()")
                if capture:
                    page.screenshot(path=capture / f"choice-{w}x{h}.png")
            assert target.evaluate("""e=>{
              const b=e.getBoundingClientRect(), panel=e.closest('.city-map');
              const top=panel.querySelector('.city-head').getBoundingClientRect().bottom;
              return b.height>=44 && b.top>=top && b.bottom<=panel.getBoundingClientRect().bottom &&
                     e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
            }"""), (w, h)
            tap("Practice landing on runway 36")
            print("retry", w, h, "flight view", height, "chart", stats["visible"], flush=True)
        page.set_viewport_size({"width": 390, "height": 844})
        page.evaluate("settle()")
        tap("Retry final")
    tap("Cockpit")
    advance(5, "cockpit")
    for _ in range(50):
        if instruments()[1] <= 12:
            break
        advance(5)
    print("over runway", instruments(), hint(), flush=True)
    assert 7 <= instruments()[1] <= 12
    contact("Start", 'input[aria-label="Throttle"]', .46)
    contact("Move", 'input[aria-label="Throttle"]', .01)
    contact("End")
    assert page.get_by_role("slider", name="Throttle").input_value() == "0"
    contact("Start", ".flight-stick")
    contact("Move", ".flight-stick", .5, .795)
    advance(4, "flare")
    for _ in range(42):
        if instruments()[1] == 0 and "touchdown" in hint().lower():
            break
        advance()
    contact("End")
    print("contact", instruments(), hint(), flush=True)
    assert "touchdown" in hint().lower()
    contact("Start", ".toe-brake", .99)
    advance(6, "touchdown")
    for _ in range(22):
        if instruments()[0] == 0:
            break
        advance(10)
    assert instruments()[0] == 0
    tap("Parking brake")
    contact("End")
    tap("Stop engine")
    advance(40, "parked")
    print("stopped", instruments(), hint(), flush=True)
    assert "engine off" in hint().lower()
    tap("Retry final")
    advance()
    assert instruments()[0] == 65 and instruments()[1] > 123
    tap("Hangar")
    advance()
    assert page.get_by_role("button", name="Runway", exact=True).is_visible()
    page.close()
    assert not errors, errors
    print("landing, braking, shutdown, retry and hangar passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--sweep", action="store_true", help="Check the approach around map layout breakpoints")
    parser.add_argument("--capture", type=Path, help="Render WebGL screenshots of the map, approach, landing and stop")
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
