"""Coast down Cedar Pass on wet gravel, turn with touch and brake to a stop."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

hill = runpy.run_path(str(Path(__file__).with_name("check-neutral-grade.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    # Listen to the same rounded contact forces as the transmission.
    page.add_init_script(hill["layout"]["DRIVER"] + hill["quality"]["PROBE"] + hill["ROAD"] + """
        startOnWetTrail(false);
        window.turns=[];
        window.resets=0;
        window.addEventListener("engine:drive-input",e=>{
          if(e.detail.reset)resets++;
          const road=e.detail.tuning;
          if(road?.lateral>0)turns.push([road.lateral,road.grip,road.grade]);
        });
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=runner")
    wheel = page.locator(".road-wheel")
    wheel.wait_for()
    page.evaluate("document.fonts.ready")
    page.get_by_role("button", name="Select Neutral", exact=True).tap()
    page.evaluate("stepFrame()")

    def roll(n, draw=False):
        return page.evaluate("v=>roll(v)", [n, draw])

    def touch(event, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": "touch"+event, "touchPoints": list(points)})
        page.evaluate("settle()")

    def contact(target, index, x, y):
        rect = target.bounding_box()
        return {"id": index, "x": rect["x"]+rect["width"]*x, "y": rect["y"]+rect["height"]*y}

    state = roll(1)
    print("entry", state, flush=True)
    assert state["gear"] == "N" and state["grade"] < -.12
    assert page.evaluate("Math.abs(roadGrip-.74*.72)<.001")
    for _ in range(40):
        if state["speed"] >= 4.8:
            break
        state = roll(3)
    print("rolling", state, flush=True)
    assert 4.8 <= state["speed"] < 5.6, state
    hand = contact(wheel, 1, .96, .5)
    touch("Start", hand)
    assert int(wheel.get_attribute("aria-valuenow")) == 100
    # The longer turn deliberately reaches the road edge under braking.
    page.evaluate("resets=0")
    turn = roll(16 if args.impact else 12)
    forces = page.evaluate("turns")
    print("turn", turn, "forces", forces, flush=True)
    assert abs(turn["pose"]["heading"]-state["pose"]["heading"]) > .12
    assert max(v for v, _, _ in forces) >= 3
    if not args.baseline:
        for force, grip, grade in forces:
            # Force messages are quantized to .2 m/s² and use the previous frame.
            assert force <= .82*9.81*grip+.101, (force, grip, grade)
    brake = contact(page.locator(".road-pedal.brake"), 2, .5, .04)
    touch("Start", hand, brake)
    assert page.locator(".road-pedal.brake").get_attribute("aria-valuenow") == "100"
    # The pedal requests full braking immediately. Pressure rises over time.
    if not args.impact:
        touch("End", hand)
    pressure = roll(3)["brake"]
    assert 0 < pressure < 100, pressure
    print("pressure after 150 ms", pressure, flush=True)
    if args.impact:
        touch("End", hand)
    assert roll(10)["brake"] == 100
    stopped = roll(90)
    print("braking", stopped, "resets", page.evaluate("resets"), flush=True)
    pedal = page.locator(".road-pedal.brake")
    if args.impact:
        assert page.evaluate("resets") > 0
        print("pedal after impact", pedal.get_attribute("aria-valuenow"), flush=True)
        if args.baseline and not args.rest:
            assert stopped["brake"] == 0 and pedal.get_attribute("aria-valuenow") == "0"
            assert not errors, errors[:5]
            page.close()
            return
        assert pedal.get_attribute("aria-valuenow") == "100"
    else:
        assert page.evaluate("resets") == 0
    assert stopped["speed"] == 0 and stopped["brake"] == 100
    touch("End")
    assert pedal.get_attribute("aria-valuenow") == "0"
    if args.rest:
        # Release the service brake without engaging Park. Gravity continues
        # to push the vehicle toward the same tree on the downhill side.
        page.evaluate("resets=0")
        rest = roll(65)
        hits = page.evaluate("resets")
        print("off brake", rest, "resets", hits, flush=True)
        if args.baseline:
            assert hits > 10 and rest["brake"] == 0, rest
            assert not errors, errors[:5]
            page.close()
            return
        assert rest["speed"] == rest["rpm"] == rest["brake"] == hits == 0
        assert rest["pose"]["z"] == stopped["pose"]["z"]
        assert not page.evaluate("car.parkingBrake")
        page.get_by_role("button", name="Select Reverse", exact=True).tap()
        assert roll(1)["gear"] == "R"
        gas = contact(page.locator(".road-pedal.throttle"), 3, .5, .04)
        touch("Start", gas)
        away = roll(75)
        touch("End")
        print("backing uphill", away, "resets", page.evaluate("resets"), flush=True)
        assert away["direction"] == "R" and away["speed"] > .1
        assert away["pose"]["z"] > rest["pose"]["z"]+.05
        assert page.evaluate("resets") == 0
        touch("Start", brake)
        assert roll(40)["speed"] == 0
        touch("End")
    page.get_by_role("button", name="Parking brake", exact=True).tap()
    if args.capture:
        for w, h in hill["SIZES"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            position = roll(2, True)
            assert position["speed"] == 0 and page.evaluate("car.parkingBrake"), position
            view = page.evaluate(hill["sight"], [0]*4)
            assert not view["center"] and not view["errors"], (w, h, view)
            page.screenshot(path=args.capture / f"{'reverse' if args.rest else 'impact' if args.impact else 'trail'}-{w}x{h}.png")
            print(w, h, "clear", view["open"], flush=True)
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--impact", action="store_true")
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--rest", action="store_true", help="Release the brake after contact and back uphill")
    args = cli.parse_args()
    if args.rest:
        args.impact = True
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
