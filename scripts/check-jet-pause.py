"""A pause must preserve jet configuration, guidance and the current approach."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    def tap(label):
        button(label).tap()
        page.evaluate("settle()")

    def advance(steps=2, render=False):
        page.evaluate("args=>advanceGraphics(args)", [steps, 100, render])

    def snapshot():
        return page.locator(".flight").evaluate("""p=>[
          ...[...p.querySelectorAll('.instruments b')].map(e=>e.textContent),
          ...[...p.querySelectorAll('input,button,.step')].map(e=>[e.value,e.textContent,e.ariaPressed])
        ]""")

    def locked():
        return page.locator(".flight .tools").evaluate("""e=>
          [...e.querySelectorAll('button,input')].every(b=>b.matches(':disabled'))""")

    def hit(control):
        r = control.bounding_box()
        page.touchscreen.tap(r["x"]+.72*r["width"], r["y"]+r["height"]/2)
        page.evaluate("settle()")

    thrust = page.get_by_role("slider", name="Thrust", exact=True)
    tap("Fly manually")
    tap("Pause")
    before = snapshot()
    assert button("Park").get_attribute("aria-pressed") == "true"
    hit(button("Park"))
    hit(thrust)
    page.keyboard.press("f")
    changed = snapshot() != before
    print("Paused runway", "Park", button("Park").get_attribute("aria-pressed"),
          "thrust", thrust.input_value(), page.locator(".step").first.text_content(), flush=True)
    assert changed == args.baseline
    if not args.baseline:
        assert locked()
        tap("Flight control settings")
        assert button("Stop left engine").is_disabled() and button("Stop right engine").is_disabled()
        tap("Done")
        assert snapshot() == before
    tap("Final")
    tap("Pause")
    assert button("Take controls").is_visible()
    page.keyboard.press("b")
    auto = button("Take controls").is_visible()
    print("Guidance held", auto, flush=True)
    assert auto != args.baseline
    if not args.baseline:
        assert locked()
        hit(button("Take controls"))
        assert button("Take controls").is_visible()
        tap("Resume")
        tap("Take controls")
        if not args.quick:
            page.evaluate("stepFrame()")
            advance()
        assert not button("Park").evaluate("e=>e===document.activeElement")
        page.keyboard.down("w")
        page.keyboard.press("Space")
        page.evaluate("settle()")
        assert locked() and button("Resume").is_visible()
        held = snapshot()
        for key in ["f", "g", "z", "b", "1", "2", "BracketRight"]:
            page.keyboard.press(key)
        assert snapshot() == held
        tap("Chase")
        tap("Hide UI")
        tap("Show controls")
        if not args.quick:
            advance(6)
            for w, h in SIZES:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                tap("Reset view")
                advance(1, bool(args.capture))
                assert snapshot() == held and locked()
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
                assert button("Resume").evaluate("""e=>{
                  const r=e.getBoundingClientRect();
                  return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                }""")
                print(w, h, "held", held[:2], flush=True)
                if args.capture:
                    page.screenshot(path=args.capture / f"paused-{w}x{h}.png")
        power = thrust.input_value()
        tap("Resume")
        assert not locked()
        page.keyboard.down("w")
        if not args.quick:
            advance(3)
            assert thrust.input_value() == power and snapshot()[1] != held[1]
        page.keyboard.up("w")
        tap("Extend flaps")
        assert "40" in page.locator(".step").first.text_content()
        tap("Pause")
        tap("Runway")
        assert not locked() and button("Pause").is_visible()
        print("Resumed, fresh flaps and new runway passed", flush=True)
    page.close()
    assert not errors, errors[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--quick", action="store_true", help="Dispatch controls before loading the city")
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
