"""Select gears with a pedal held. Exercise real concurrent Chromium touch contacts."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

shifter = runpy.run_path(str(Path(__file__).with_name("check-shifter.py")))
quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
horn_probe = runpy.run_path(str(Path(__file__).with_name("check-road-audio.py")))["HORN_PROBE"]
layout = shifter["layout"]
SIZES = [(320, 480), (400, 320), (450, 320), (480, 320), (497, 320)] + layout["VIEWS"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + horn_probe + """
      window.addEventListener("engine:drivetrain", e=>window.car=e.detail);
      window.commands=[];
      window.addEventListener("engine:shift", e=>commands.push(e.detail));
      window.clicks=[];
      document.addEventListener("click", e=>{
        const button=e.target.closest(".gear-buttons button,.signal-buttons button,.pad-tools button,.road-hud button");
        if(button)clicks.push(button.ariaLabel);
      },true);
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={args.model}")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def advance(n=4, draw=False):
        page.evaluate("v=>advanceGraphics(v)", [n, 50, draw])
        return page.evaluate("""()=>({manual:car.manual,gear:car.transmission,index:car.gear,
          clutch:car.clutchPressure,brake:car.brake,clicks:[...clicks],commands:[...commands]})""")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def point(locator, finger, y=.5):
        box = locator.bounding_box()
        return {"x": box["x"]+box["width"]*.5, "y": box["y"]+box["height"]*y, "id": finger}

    def touch(action, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+action, "touchPoints": list(points)})
        page.evaluate("settle()")

    # The horn uses pointer capture, not a click on release. Check both notes
    # while a second finger holds the brake or steering, then their release.
    def check_horn(start, released):
        notes = page.evaluate("n=>customVoices.slice(n).map(v=>!!v.stopped)", start)
        assert notes == [released, released], (notes, released)

    def chord(name, pedal=".road-pedal.brake", cancel=False, slide=False, first=False, photo=None):
        page.evaluate("commands.length=clicks.length=0")
        # Release the selector independently and sample the still-held pedal.
        held = point(page.locator(pedal), 3, .06 if pedal.endswith("brake") else .5)
        tap = point(button(name), 1)
        if name == "Horn":
            start = page.evaluate("customVoices.length")
        if photo and pedal==".clutch":
            # Contact just inside the newly extended edges, keeping away from
            # the rounded corners. Alternate contact order with the clutch.
            box = button(name).bounding_box()
            assert min(box["width"],box["height"])>=44, box
            if first:
                tap["x"] = box["x"]+box["width"]-2
            else:
                tap["y"] = box["y"]+2
        touch("Start", tap if first else held)
        touch("Start", tap, held)
        during = advance(11, bool(photo))
        if name == "Horn":
            check_horn(start, False)
        if pedal.endswith("brake"):
            assert during["brake"] == 100, during
        else:
            assert during["clutch"] == 1, during
        assert not during["clicks"], during
        if slide:
            touch("Move", dict(tap, y=tap["y"]-68), held)
            touch("Move", tap, held)
        if cancel:
            touch("Cancel")
            return advance()
        touch("End", tap)
        state = advance(3, bool(photo))
        if name == "Horn":
            check_horn(start, True)
        if pedal.endswith("brake"):
            assert state["brake"] == 100, state
        else:
            assert state["clutch"] == 1, state
        if photo:
            page.screenshot(path=photo)
        touch("End")
        released = advance()
        assert released["clutch"] == 0 and released["clicks"] == state["clicks"], released
        return state

    if args.gear_keys:
        page.evaluate("""()=>{
          window.gearKeys=[];
          addEventListener('keydown',e=>gearKeys.push([e.code,e.key]));
        }""")
        page.keyboard.down("Shift")
        page.keyboard.down("s")
        advance(10)
        selected=[]
        for code in ("Digit1", "Digit2", "Digit3"):
            page.keyboard.press(code)
            selected.append(advance(6)["gear"])
        print("Automatic with Shift",page.evaluate("gearKeys"),selected,flush=True)
        assert selected == (["D"]*3 if args.baseline else ["R","N","D"])
        page.keyboard.up("s")
        page.keyboard.up("Shift")
        button("Switch to manual").tap()
        page.evaluate("settle()")
        assert advance(8)["manual"]
        for w,h in ([(320,480),(400,320),*layout["VIEWS"]] if args.capture else [(400,320)]):
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            assert not page.evaluate(shifter["MEASURE"])["errors"]
            page.keyboard.down("Shift")
            page.keyboard.down("s")
            touch("Start", point(button("Clutch"), 1))
            advance(12)
            page.evaluate("gearKeys.length=commands.length=0")
            gears=[]
            for code in ("Period", "Comma", "Digit3", "Digit1"):
                page.keyboard.press(code)
                state=advance(6, bool(args.capture and code=="Digit3"))
                gears.append(state["index"])
                assert state["clutch"]==1 and state["brake"]==32, state
                if args.capture and code=="Digit3":
                    page.screenshot(path=args.capture/f"manual-{w}x{h}.png")
            print(w,h,"held clutch and fine brake",page.evaluate("gearKeys"),gears,flush=True)
            assert gears == ([1]*4 if args.baseline else [2,1,3,1]), state
            assert state["commands"] == ([] if args.baseline else ["up","down",3,1])
            touch("End")
            page.keyboard.up("s")
            page.keyboard.up("Shift")
            state=advance(12)
            assert state["clutch"]==0 and state["brake"]==0, state
        page.close()
        assert not errors, errors[:5]
        return

    if args.model == "sierra" and args.baseline:
        for width in [400, 470, 568]:
            page.set_viewport_size({"width": width, "height": 320})
            page.evaluate("settle()")
            measure = page.evaluate(shifter["MEASURE"])
            print(width, measure)
            assert len(measure["errors"]) == 6
            assert all(e[1] in ("narrow signal", "narrow shift") for e in measure["errors"])
        page.close()
        assert not errors, errors[:5]
        return

    selected = chord("Select Reverse")
    print("Brake and Reverse", selected, flush=True)
    button("Select Drive").tap()
    assert advance()["gear"] == "D"
    if not args.baseline:
        for width, height in SIZES:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("settle()")
            advance()
            measure = page.evaluate(shifter["MEASURE"])
            assert not measure["errors"], (width, height, measure)
            photo = args.capture / f"auto-{width}x{height}.png" if args.capture else None
            for label, gear in [("Select Reverse", "R"), ("Select Neutral", "N"), ("Select Drive", "D")]:
                state = chord(label, photo=photo if gear == "R" else None)
                assert state["gear"] == gear and state["clicks"] == [label], state
            print(width, height, "automatic, pedal and wheel widths",
                  button("Select Reverse").bounding_box()["width"], measure["pedal"], measure["wheel"])
            if args.model == "sierra" or (height <= 540 and 400 <= width < 690):
                for name in ["Left signal", "Right signal", "Hazard lights", "Horn"]:
                    state = chord(name)
                    assert state["gear"] == "D", state
                    if name != "Horn":
                        assert state["clicks"] == [name], (name, state)
                        assert button(name).get_attribute("aria-pressed") == "true"
        if args.model == "sierra":
            assert not errors, errors[:5]
            page.close()
            return
    button("Switch to manual").tap()
    assert advance()["manual"]
    shifted = chord("Upshift", ".clutch")
    print("Clutch and upshift", shifted, flush=True)
    if args.baseline:
        assert selected["gear"] == "D" and shifted["index"] == 1
        assert selected["clicks"] == shifted["clicks"] == []
    else:
        assert selected["gear"] == "R" and selected["clicks"] == ["Select Reverse"], selected
        assert shifted["index"] == 2 and shifted["clicks"] == ["Upshift"], shifted
        button("Downshift").tap()
        assert advance()["index"] == 1
        for i, (width, height) in enumerate(SIZES):
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("settle()")
            advance()
            assert not page.evaluate(shifter["MEASURE"])["errors"], (width, height)
            photo = args.capture / f"shift-{width}x{height}.png" if args.capture else None
            up = chord("Upshift", ".clutch", photo=photo, first=bool(i % 2))
            assert up["index"] == 2 and up["clicks"] == ["Upshift"], up
            assert up["clutch"] == 1 and up["commands"].count("up") == 1, up
            assert page.locator('.road-tape [aria-label="Gear"]').text_content() == "M2"
            down = chord("Downshift", ".clutch")
            assert down["index"] == 1 and down["clicks"] == ["Downshift"], down
            print(width, height, "up and down", up["commands"], down["commands"],
                  "width", button("Upshift").bounding_box()["width"], flush=True)
        for change in [{"cancel": True}, {"slide": True}]:
            aborted = chord("Upshift", ".clutch", **change)
            assert aborted["index"] == 1 and not aborted["clicks"], aborted
        for action in ["tap", "click", "Enter", "Space"]:
            page.evaluate("commands.length=clicks.length=0")
            if action in ["Enter", "Space"]:
                button("Upshift").press(action)
            else:
                getattr(button("Upshift"), action)()
            up = advance()
            assert up["index"] == 2 and up["commands"] == ["up"], (action, up)
            button("Downshift").tap()
            assert advance()["index"] == 1
        print("Cancel, slide out and back, single tap, mouse and keyboard passed", flush=True)
        held = point(page.locator(".clutch"), 1)
        touch("Start", held)
        assert advance()["clutch"] == 1
        for name, gear in [("Upshift", 2), ("Downshift", 1)]:
            tap = point(button(name), 2)
            touch("Start", held, tap)
            touch("End", tap)
            gear_state = advance()
            assert gear_state["index"] == gear and gear_state["clutch"] == 1, gear_state
        touch("End")
        assert advance()["clutch"] == 0
        wheel = page.locator(".road-wheel")
        steering = dict(point(wheel, 1), x=wheel.bounding_box()["x"]+wheel.bounding_box()["width"]*.85)
        touch("Start", steering)
        for name in ["Left signal", "Right signal", "Hazard lights", "Horn", "Driver", "Chase"]:
            page.evaluate("clicks.length=0")
            tap = point(button(name), 2)
            if name == "Horn":
                start = page.evaluate("customVoices.length")
            touch("Start", steering, tap)
            if name == "Horn":
                advance()
                check_horn(start, False)
            touch("End", tap)
            state = advance()
            assert int(wheel.get_attribute("aria-valuenow")) > 45, (name, state)
            if name == "Horn":
                check_horn(start, True)
            else:
                assert state["clicks"] == [name], (name, state)
            if "signal" in name or name == "Hazard lights":
                assert button(name).get_attribute("aria-pressed") == "true"
            if name == "Chase":
                assert button("Driver").is_visible()
        touch("End")
        assert wheel.get_attribute("aria-valuenow") == "0"
        print("Retained clutch through two changes, steering through signals, horn and both cameras", flush=True)
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--model", choices=["integra", "sierra"], default="integra")
    parser.add_argument("--gear-keys", action="store_true", help="Change gear while holding Shift and Brake")
    parser.add_argument("--baseline", action="store_true")
    args = parser.parse_args()
    if args.gear_keys and args.model != "integra":
        parser.error("--gear-keys needs the manual transmission in the Integra")
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
