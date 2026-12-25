"""Hold a Skyhawk approach across camera changes, interruptions and menus."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts = Path(__file__).parent
covered = runpy.run_path(str(scripts / "check-covered.py"))
insets = runpy.run_path(str(scripts / "check-insets.py"))
quality = covered["quality"]
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]
SNAPSHOT = """()=>{
  const read=s=>document.querySelector(s);
  return {
    gauges:[...document.querySelectorAll('.gauges dd')].map(e=>parseInt(e.textContent)),
    rpm:read('.digital-rpm').textContent, throttle:read('input[aria-label=Throttle]').value,
    trim:read('input[aria-label="Pitch trim"]').value, fuel:read('.engine-stats').textContent,
    yaw:read('.rudder-pedal').ariaValueNow, flaps:read('.flaps [aria-pressed=true]').textContent,
    running:read('.ignition').textContent, parked:read('.brake').ariaPressed,
  };
}"""


def check(browser, args):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                              reduced_motion="reduce")
    other, page = ctx.new_page(), ctx.new_page()
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"] + covered["PROBE"])
    cdp = ctx.new_cdp_session(page)
    page.goto(f"http://127.0.0.1:{args.port}/aircraft.html?city")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    cdp.send("Emulation.setFocusEmulationEnabled", {"enabled": False})
    page.evaluate("stepFrame()")

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    def tap(label):
        print("Tap", label, flush=True)
        button(label).tap(timeout=25000)
        page.evaluate("settle()")

    def advance(steps=1, render=False):
        page.evaluate("args=>advanceGraphics(args)", [steps, 80, render])
        return page.evaluate(SNAPSHOT)

    def locked():
        return page.locator(".flight-deck").evaluate("e=>e.inert")

    def measure(label, n, expected):
        frames, calls = page.evaluate("n=>measure([n,false])", n)
        print(label, frames, "of", n, "frames", calls, "draw calls", flush=True)
        assert frames == expected

    tap("Open city map")
    tap("Practice landing on runway 36")
    approach = advance(3)
    assert approach["gauges"][1] > 100
    measure("flying", 3, 3)
    tap("Pause")
    before = advance()
    assert locked() and page.locator(".flight-hint").inner_text() == "Paused"
    measure("paused", 60, 0)
    for key in ["w", "i", "f", "b", "BracketRight"]:
        page.keyboard.press(key)
    assert advance() == before
    tap("Cockpit")
    measure("seat change", 1, 1)
    tap("Look at instruments")
    measure("look down", 1, 1)
    tap("Chase")
    assert advance() == before
    for enter, leave in [("Open city map", "Close city map"),
                         ("Flight control settings", "Done"), ("Hide UI", "Show controls")]:
        tap(enter)
        advance(3)
        tap(leave)
        assert locked() and advance(3) == before, enter
        assert button("Resume").is_visible()
    other.bring_to_front()
    page.wait_for_function("!document.hasFocus()", polling=50, timeout=12000)
    advance(5)
    page.bring_to_front()
    page.wait_for_function("document.hasFocus()", polling=50, timeout=12000)
    assert advance(5) == before and locked()
    print("Approach held", before, flush=True)
    for w, h in SIZES:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        assert not page.evaluate(insets["HEADER"], [0, 0])
        tap("Reset view")
        assert advance(1, bool(args.capture)) == before
        measure(f"{w}x{h} still", 4, 0)
        if args.capture:
            page.screenshot(path=args.capture / f"paused-{w}x{h}.png")
    tap("Resume")
    assert not locked()
    after = advance(5)
    assert after["gauges"][1] < before["gauges"][1]
    print("Resumed", after["gauges"], flush=True)
    # Interrupt a live rudder drag and held throttle. Neither should carry
    # across a Space toggle or restart from a repeat event.
    page.set_viewport_size({"width": 390, "height": 844})
    page.evaluate("settle()")
    box = page.locator(".rudder-pedal").bounding_box()

    def finger(action, x=None):
        points = [] if x is None else [{"x": box["x"]+x*box["width"], "y": box["y"]+box["height"]/2, "id": 1}]
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+action, "touchPoints": points})

    finger("Start", .9)
    page.keyboard.down("w")
    assert int(advance(2)["yaw"]) > 40
    page.keyboard.press("Space")
    held = advance()
    assert locked() and int(held["yaw"]) == 0
    page.keyboard.press("Space")
    page.keyboard.down("w")
    finger("Move", .1)
    released = advance(3)
    assert not locked() and released["throttle"] == held["throttle"] and int(released["yaw"]) == 0
    finger("End")
    page.keyboard.up("w")
    page.keyboard.down("w")
    assert float(advance(4)["throttle"]) > float(held["throttle"])
    page.keyboard.up("w")
    tap("Pause")
    tap("Retry final")
    assert advance(3)["gauges"][1] > after["gauges"][1] and not locked() and button("Pause").is_visible()
    tap("Pause")
    tap("Hangar")
    assert not locked() and not button("Resume").count() and button("Start engine").is_visible()
    print("Interrupted rudder, held throttle, reset and hangar passed", flush=True)
    ctx.close()
    assert not errors, errors[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
