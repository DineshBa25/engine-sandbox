"""Take over the 738 or change replay speed during a one-finger camera pan."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width":400, "height":320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    cdp = page.context.new_cdp_session(page)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + """
        window.presses=[];
        document.addEventListener("click",e=>{
          const b=e.target.closest("button");
          if(b)presses.push(b.ariaLabel||b.innerText.trim());
        },true);
    """)
    delayed = []
    page.route("**/assets/CityMap-*.js", lambda route: delayed.append(route))
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    canvas = page.locator(".sim-stage canvas").first
    canvas.wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    def tap(label):
        button(label).tap(timeout=12000)
        page.evaluate("settle()")

    def advance(n=4, draw=False):
        page.evaluate("v=>advanceGraphics(v)", [n, 70, draw])

    def touch(event, *points):
        cdp.send("Input.dispatchTouchEvent", {"type":"touch"+event, "touchPoints":list(points)})
        page.evaluate("settle()")

    def pan():
        point = canvas.evaluate("""e=>{
          const b=e.getBoundingClientRect();
          for(const y of [.5,.45,.58,.66])for(const x of [.5,.35,.65]){
            const px=b.x+x*b.width,py=b.y+y*b.height;
            if(document.elementFromPoint(px,py)===e)return {x:px,y:py,id:1};
          }
        }""")
        assert point, "No open area to move the camera"
        touch("Start", point)
        point["x"] += 24
        touch("Move", point)
        return point

    def second(point, label, expected=1):
        control = button(label)
        control.wait_for(state="visible", timeout=12000)
        control.evaluate("el=>el.scrollIntoView({block:'nearest',behavior:'instant'})")
        page.evaluate("settle()")
        assert control.evaluate("""e=>{
          const b=e.getBoundingClientRect();
          return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        }"""), label
        before = page.evaluate("presses.length")
        flight["tap_while_holding"](page, cdp, [point], control)
        count = page.evaluate("presses.length") - before
        print(label, count, flush=True)
        assert count == expected, (label, count, page.evaluate("presses.slice(-5)"))

    tap("Board flight")
    page.evaluate("stepFrame()")
    if args.shortcuts:
        def check_key(key, phase):
            tap("1x speed")
            tap("2x speed")
            page.evaluate("document.activeElement.blur()")
            page.keyboard.press(key)
            advance(2)
            guided = button("Take controls").is_visible()
            accelerated = button("4x speed").is_visible()
            print(phase, key, "guided", guided, "4x", accelerated, flush=True)
            assert guided == accelerated == (not args.baseline)

        # A gear change is unavailable on the runway. Reverse cannot be
        # selected in the air. Neither should give the pilot an override.
        check_key("g", "departure")
        tap("Camera views")
        tap("Nose")
        tap("Flight menu")
        tap("Final")
        advance(2)
        check_key("v", "final")
        if not args.baseline:
            for w, h in flight["SIZES"]:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                page.keyboard.press("v")
                advance(1, bool(args.capture))
                assert button("4x speed").is_visible() and button("Take controls").is_visible()
                sight = page.evaluate(flight["SIGHT"], [0]*4)
                assert not sight["errors"] and not sight["horizon"], sight
                if args.capture:
                    page.screenshot(path=args.capture / f"guided-{w}x{h}.png")
            # At this point the gear switch is available. It takes control
            # immediately and its movement must be visible to the pilot.
            page.keyboard.press("g")
            advance(3)
            assert not button("Take controls").is_visible()
            assert button("Gear UP").get_attribute("aria-description") == "Retracting"
            assert page.locator(".flight-stick").is_visible()
            page.keyboard.press("g")
            advance(1)
            assert button("Gear DN").get_attribute("aria-description") == "Lowering"
            tap("Flight menu")
            tap("Final")
            tap("Take controls")
            assert button("Gear DN").get_attribute("aria-description") == "Down"
            print("Valid gear command and touch takeover both restored manual flight", flush=True)
        page.close()
        assert not errors, errors[:5]
        return
    point = pan()
    if args.baseline:
        second(point, "1x speed", 0)
        second(point, "Take controls", 0)
        assert button("1x speed").is_visible() and button("Take controls").is_visible()
        touch("End")
        page.close()
        return
    second(point, "1x speed")
    second(point, "2x speed")
    second(point, "4x speed")
    second(point, "Take controls")
    touch("End")
    assert page.locator(".flight-stick").is_visible()
    print("Manual from cabin", flush=True)
    tap("Flight menu")
    tap("Board flight")
    tap("1x speed")
    tap("2x speed")
    point = pan()
    second(point, "Extend flaps")
    touch("End")
    assert "Flaps 10" in page.locator(".flap-step").text_content()
    assert not button("4x speed").is_visible() and page.locator(".flight-stick").is_visible()
    tap("Camera views")
    assert page.locator(".sim-cameras [aria-pressed=true]").text_content() == "Cockpit"
    tap("Cockpit")
    tap("Flight menu")
    tap("Final")
    tap("Adjust trim")
    assert button("Take controls").is_visible()
    tap("Retract flaps")
    assert "Flaps 25" in page.locator(".flap-step").text_content()
    assert page.locator(".flight-stick").is_visible()
    advance(12)
    assert 25 <= float(page.locator(".flap-step [role=meter]").get_attribute("aria-valuenow")) < 30
    tap("Flight menu")
    tap("Final")
    advance()
    for w,h in flight["SIZES"]:
        page.set_viewport_size({"width":w, "height":h})
        page.evaluate("settle()")
        advance(2)
        point = pan()
        second(point, "1x speed")
        second(point, "2x speed")
        second(point, "4x speed")
        second(point, "Take controls")
        assert page.locator(".flight-stick").is_visible()
        touch("End")
        advance(2, bool(args.capture))
        if args.capture:
            page.screenshot(path=args.capture/f"takeover-{w}x{h}.png")
        print("Takeover", w, h, flush=True)
        tap("Flight menu")
        tap("Final")
        advance()
    page.set_viewport_size({"width":400,"height":320})
    page.evaluate("settle()")
    tap("Flight menu")
    tap("Full panel")
    advance()
    tap("Nose up trim")
    assert button("Park").is_visible() and not button("Take controls").is_visible()
    tap("Final")
    point = pan()
    second(point, "1x speed")
    second(point, "Take controls")
    touch("End")
    assert button("Park").is_visible()
    tap("Final")
    advance()
    print("Full panel", flush=True)
    point = pan()
    second(point, "Guide")
    second(point, "Close")
    touch("End")
    assert not page.get_by_role("dialog", name="Flight guide").is_visible()
    point = pan()
    second(point, "Open city map")
    second(point, "Close map")
    touch("End")
    assert delayed and not page.locator(".jet-map").is_visible()
    for route in delayed:
        route.continue_()
    tap("Flight view")
    assert button("Take controls").is_visible()
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--shortcuts", action="store_true", help="Test invalid gear and reverse during guidance")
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
