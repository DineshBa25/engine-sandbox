"""Check Skyhawk input, map navigation and visibility on a local production build."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
layout = flight["layout"]
VIEWS = [(320, 480), (400, 320), *layout["VIEWS"], (768, 360), (761, 581)]
# Keep WebGL and the normal update loop in captures. For repeated input, skip rasterization.
SKIP_DRAWS = """
for (const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"])
  WebGL2RenderingContext.prototype[name]=()=>{};
"""
MEASURE = """panel=>{
  const svg=panel.querySelector('.city-chart').getBoundingClientRect();
  const header=panel.querySelector('.city-head').getBoundingClientRect();
  const box=panel.getBoundingClientRect();
  const visible=Math.min(box.bottom,svg.bottom,innerHeight)-Math.max(svg.top,header.bottom);
  return {width:Math.round(svg.width),height:Math.round(svg.height),visible:Math.round(visible),
          overflow:Math.max(0,box.right-innerWidth,box.bottom-innerHeight,panel.scrollWidth-panel.clientWidth)};
}"""
HIT = """e=>{
  const r=e.getBoundingClientRect();
  return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
}"""
STATE = """()=>{
  const el=s=>document.querySelector(s);
  return {
    throttle: +el('input[aria-label=Throttle]').value,
    engine:el('.ignition').innerText,
    flaps:el('.flaps [aria-pressed=true]').textContent,
    rpm:el('.digital-rpm').textContent,
    trim:el('input[aria-label="Pitch trim"]').value,
    yaw:el('.rudder-pedal').ariaValueNow,
    marker:el('.city-chart > g[transform]:has(circle[stroke="#75deff"])')?.getAttribute('transform')
  };
}"""


def check(browser, port, capture):
    page = browser.new_page(viewport={"width": 320, "height": 480}, has_touch=True, is_mobile=True)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + ("" if capture else SKIP_DRAWS))
    page.goto(f"http://127.0.0.1:{port}/aircraft.html?city")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")
    panel = page.locator(".city-map")

    def step(n=1):
        for _ in range(n):
            page.evaluate("stepFrame()")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def open_map():
        button("Open city map").tap()
        page.evaluate("settle()")
        assert panel.get_by_text("Flight paused").is_visible()
        assert page.locator(".flight-deck").evaluate("e=>e.inert")

    def resumed():
        page.evaluate("settle()")
        assert not page.locator(".city-map.expanded").count()
        assert not page.locator(".flight-deck").evaluate("e=>e.inert")

    step(2)
    if capture:
        capture.mkdir(exist_ok=True, parents=True)
        open_map()
        for w, h in VIEWS:
            page.set_viewport_size({"width": w, "height": h})
            panel.evaluate("e=>e.scrollTop=0")
            page.evaluate("settle()")
            step()
            stats = panel.evaluate(MEASURE)
            print(w, h, stats, flush=True)
            page.screenshot(path=capture / f"map-{w}x{h}.png")
            assert stats["overflow"] <= 1 and stats["width"] >= 200
            assert stats["visible"] >= stats["height"] - 1 and stats["visible"] >= 140
            assert button("Close city map").evaluate(HIT)
            for target in [panel.locator('[title="Start on runway"]'), panel.locator(".city-travel button").last]:
                target.evaluate("e=>e.scrollIntoView({block:'center'})")
                page.evaluate("settle()")
                assert target.evaluate(HIT) and button("Close city map").evaluate(HIT), (w, h)
            page.screenshot(path=capture / f"destinations-{w}x{h}.png")
        button("Close city map").tap()
        resumed()
    else:
        inputs(page, step, open_map, resumed, button)
    page.close()
    assert not errors, errors


def inputs(page, step, open_map, resumed, button):
    def state():
        return page.evaluate(STATE)

    # Hold a rudder contact and keyboard throttle across a map open and close.
    session = page.context.new_cdp_session(page)
    pedal = page.locator(".rudder-pedal").bounding_box()

    def finger(action, x=None):
        points = [] if x is None else [dict(id=1, x=pedal["x"] + pedal["width"] * x,
                                          y=pedal["y"] + pedal["height"] * .5)]
        session.send("Input.dispatchTouchEvent", {"type": "touch" + action, "touchPoints": points})
        return points

    held = finger("Start", .9)
    page.keyboard.down("w")
    step()
    assert int(state()["yaw"]) > 40
    flight["tap_while_holding"](page, session, held, button("Open city map"))
    step(2)
    page.wait_for_timeout(200)
    before = state()
    assert before["marker"] and int(before["yaw"]) == 0
    assert page.locator(".flight-deck").evaluate("e=>e.inert")
    for key in ("b", "f", "i", "BracketRight", "ArrowLeft"):
        page.keyboard.press(key)
    finger("Move", .1)
    step(10)
    page.wait_for_timeout(200)
    assert state() == before, (state(), before)
    print("flight held", before, flush=True)
    page.keyboard.press("Escape")
    resumed()
    page.keyboard.down("w")  # An OS repeat while the original key is still held.
    finger("Move", .8)
    step(3)
    assert state()["throttle"] == before["throttle"] and int(state()["yaw"]) == 0
    finger("End")
    page.keyboard.up("w")
    page.keyboard.down("w")
    step(3)
    page.keyboard.up("w")
    assert state()["throttle"] > before["throttle"]
    finger("Start", .1)
    assert int(state()["yaw"]) < -40
    finger("End")
    print("held input ignored until fresh contact", flush=True)

    # An attached gamepad must pass through neutral after reading the map.
    button("Flight control settings").tap()
    button("Connect gamepad").tap()
    button("Done").tap()
    step(2)
    stick = page.locator(".flight-stick")
    assert stick.get_attribute("data-controller") == "active"
    page.evaluate("navigator.getGamepads()[0].buttons[7].value=.85")
    step(2)
    assert int(state()["yaw"]) > 40
    open_map()
    step()
    button("Close city map").tap()
    resumed()
    step(2)
    assert int(state()["yaw"]) == 0 and stick.get_attribute("data-controller") == "centering"
    page.evaluate("navigator.getGamepads()[0].buttons[7].value=0")
    step(2)
    assert stick.get_attribute("data-controller") == "active"
    print("controller rearmed at neutral", flush=True)

    open_map()
    button("Hide UI").tap()
    button("Show controls").tap()
    resumed()
    open_map()
    page.locator('[title="Start on runway"]').tap()
    resumed()
    step()
    assert state()["throttle"] == 0 and button("Start engine").is_visible()
    open_map()
    page.locator('.city-travel button', has_text="Harbor Pier").first.tap()
    resumed()
    step()
    assert state()["throttle"] == 76 and button("Stop engine").is_visible()
    button("Hangar").tap()
    step()
    assert not page.locator(".city-map").count() and button("Runway").is_visible()
    print("UI toggle, runway, Harbor Pier and hangar passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path, help="Render software WebGL frames and check the chart at ten sizes")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args.port, args.capture)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
