"""Freeze a completed jet failure, inspect it and retry the same approach."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

covered = runpy.run_path(str(Path(__file__).with_name("check-covered.py")))
layout, quality = covered["layout"], covered["quality"]
tap_held = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))["tap_while_holding"]
sizes = [(400, 320), (320, 480)] + layout["VIEWS"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + covered["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=20000)
        page.evaluate("settle()")

    def advance(n):
        page.evaluate("steps=>advanceGraphics([steps,100,false])", n)

    def sample(n, render=False):
        return page.evaluate("v=>measure(v)", [n, render])

    def readings():
        return page.locator(".hud-tape span").evaluate_all("items=>items.map(e=>parseInt(e.textContent))")

    tap("Fly manually")
    page.evaluate("stepFrame()")
    tap("Flight menu")
    tap("Final")
    tap("1x speed")
    tap("2x speed")
    advance(90)
    height = readings()[2]
    assert 5 < height < 60, height
    tap("Take controls")
    tap("Gear DN")
    assert button("Gear UP").is_visible()
    advance(80)
    print("Manual handoff", height, "ft, ended", readings(), page.locator(".hud-message").all_text_contents(), flush=True)
    assert button("Try again").is_visible()
    assert page.locator(".hud-message").text_content() == "Gear up landing"
    end = readings()
    assert end[2] == 0
    frames, calls = sample(60)
    print("Waiting for retry", frames, "frames", calls, "draw calls", flush=True)
    assert readings() == end
    if args.baseline:
        assert frames == 60 and calls > 0
        page.keyboard.press("Space")
        page.evaluate("settle()")
        assert button("Resume").is_visible() and not button("Try again").is_visible()
        print("Pause hid the retry button", flush=True)
    else:
        assert (frames, calls) == (0, 0)
        page.keyboard.press("Space")
        page.evaluate("settle()")
        assert button("Try again").is_visible() and not button("Resume").count()
        assert not button("Pause").count() and sample(5) == [0, 0]
        for view in ["Chase", "Cockpit", "Nose"]:
            tap("Camera views")
            tap(view)
            assert sample(1)[0] == 1, view
            if view == "Chase":
                # Attaching the compact HUD's resize observer can schedule one fit.
                print("Chase layout update", sample(1), flush=True)
            idle = sample(5)
            assert idle == [0, 0], (view, idle)
        for w, h in sizes:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            tap("Camera views")
            tap("Chase")
            assert sample(1, bool(args.capture))[0] == 1
            assert readings() == end
            assert button("Try again").evaluate("""button=>{
                const r=button.getBoundingClientRect();
                return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
                  button.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5));
            }""")
            if args.capture:
                page.screenshot(path=args.capture / f"retry-{w}x{h}.png")
            sample(1)
            idle = sample(4)
            assert idle == [0, 0], (w, h, idle)
        tap("Flight menu")
        tap("Full panel")
        assert button("Try again").is_visible() and not button("Pause").count()
        assert "Gear up landing" in page.locator(".flight .status").text_content()
        tap("Flight view")
        # Inspect the stopped aircraft and restart without lifting the
        # finger that moved the orbit. Retry must return to this approach.
        cdp = page.context.new_cdp_session(page)
        eye = page.locator(".sim-stage canvas").first.bounding_box()
        owner = {"x": eye["x"]+eye["width"]*.5, "y": eye["y"]+eye["height"]*.5, "id": 1}
        cdp.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":[owner]})
        owner["x"] += 24
        cdp.send("Input.dispatchTouchEvent", {"type":"touchMove", "touchPoints":[owner]})
        tap_held(page, cdp, [owner], button("Try again"))
        cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
        page.evaluate("settle()")
        assert button("Take controls").is_visible() and button("Pause").is_visible()
        assert sample(5)[0] == 5
        start = readings()
        advance(10)
        assert readings()[2] < start[2] and start[2] > 420
        print("Retry resumed final", start, readings(), flush=True)
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
