"""Check Neutral coasting and automatic hill starts on Ridge Highway."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
sight = runpy.run_path(str(Path(__file__).with_name("check-road-view.py")))["SIGHT"]
readings = runpy.run_path(str(Path(__file__).with_name("check-readings.py")))["MEASURE"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]
# Start from a saved vehicle pose on the highway. The production terrain
# sampler supplies the grade. Observe the same position sent to aircraft.
ROAD = """
const printDial = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
  if(this.canvas.width===640 && /^(FORWARD|BACKWARD)$/.test(text))window.lastDial = text;
  return printDial.call(this, text, ...args);
};
window.startOnWetTrail=uphill=>{
  // Centerline on the first sustained climb after Cedar Pass. Use the
  // same four wheel contacts facing either way on the fully wet trail.
  localStorage.setItem('port-alder.weather','Rain');
  localStorage.setItem('port-alder.v1.truck',JSON.stringify({
    x:-990.26689,z:4721,height:211.186,heading:-1.46888+(uphill ? 0:Math.PI),pitch:0,bank:0,
  }));
};
window.startOnHill=uphill=>{
  localStorage.setItem('port-alder.v1.truck',JSON.stringify({
    x:-1003,z:1455,height:13.5,heading:(uphill ? -1:1)*Math.PI/2,pitch:0,bank:0,
  }));
};
window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
window.addEventListener("engine:drive-input",e=>{
  if(e.detail.tuning?.grip!=null)window.roadGrip=e.detail.tuning.grip;
  if(e.detail.tuning?.grade!=null)window.grade=e.detail.tuning.grade;
});
// Record the pose at send time. A receiver may still be draining messages
// from the previous step after a batch of simulated frames.
const post = BroadcastChannel.prototype.postMessage;
BroadcastChannel.prototype.postMessage = function(data) {
  if(this.name==='port-alder.v1' && data?.vehicle==='truck')window.pose={...data.pose};
  return post.call(this, data);
};
window.roll=async ([steps,draw])=>{
  if(!clock) {
    clock=performance.now()+1000;
    performance.now=()=>clock;
  }
  await advanceGraphics([steps,50,draw]);
  return {speed:car.vehicleSpeed,gear:car.transmission,direction:car.rollingGear,
          rpm:car.outputRpm,brake:car.brake,grade,pose};
};
"""


def check(browser, args, uphill):
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    start_at = "startOnWetTrail" if args.wet_pass else "startOnHill"
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + ROAD + start_at +
                         ("(true)" if uphill else "(false)"))
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")

    def roll(steps, draw=False):
        return page.evaluate("v=>roll(v)", [steps, draw])

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    def brake(held):
        b = page.locator(".road-pedal.brake").bounding_box()
        contact = {"x": b["x"] + b["width"] / 2, "y": b["y"] + 5, "id": 1}
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if held else "touchEnd",
            "touchPoints": [contact] if held else []})
        page.evaluate("settle()")
        assert page.locator(".road-pedal.brake").get_attribute("aria-valuenow") == ("100" if held else "0")

    opposite = "Drive" if uphill else "Reverse"
    selector = page.get_by_role("button", name="Select " + opposite, exact=True)
    if not uphill:
        selector.tap()
    page.evaluate("stepFrame()")
    if args.cold:
        entry = page.evaluate("[car.vehicleSpeed,car.outputRpm,car.transmission]")
        print(opposite, "entry", entry, flush=True)
        if args.check_entry:
            assert entry == [0, 0, opposite[0]], entry
    brake(True)
    parked = roll(16)
    assert parked["speed"] == 0 and parked["brake"] == 100, parked
    assert parked["gear"] == opposite[0] and parked["grade"] * (1 if uphill else -1) > .09, parked
    if args.wet_pass:
        assert abs(abs(parked["grade"])-.2) <= .005, parked
        assert page.evaluate("Math.abs(roadGrip-.74*.72)<.001")
        brake(False)
        tap("Select Neutral")
        tap("Parking brake")
        start = roll(8)
        end = roll(40)
        assert end["gear"] == "N" and end["brake"] == 0 and page.evaluate("car.parkingBrake")
        print("facing", "uphill" if uphill else "downhill", parked["grade"], "speed", end["speed"],
              "lost height", round(start["pose"]["height"]-end["pose"]["height"], 3))
        if uphill:
            assert end["speed"] == 0 and end["pose"]["z"] == start["pose"]["z"], end
        else:
            assert end["speed"] > .2 and end["pose"]["height"] < start["pose"]["height"], end
        cue = page.locator(".road-tape .motion-cue")
        for w, h in (SIZES[::2] if uphill else SIZES[1::2]):
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            roll(3, bool(args.capture))
            assert page.get_by_role("button", name="Parking brake").get_attribute("aria-pressed") == "true"
            assert cue.count() == int(not uphill)
            if not uphill:
                assert cue.text_content() == "Sliding"
            view = page.evaluate(sight, [0]*4)
            assert not view["center"] and not view["errors"], view
            if args.capture:
                name = "held" if uphill else "slide"
                page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
        brake(True)
        stopped = roll(25)
        assert stopped["speed"] == 0 and stopped["brake"] == 100 and not cue.count(), stopped
        brake(False)
        tap("Parking brake")
        assert not page.evaluate("car.running") and not errors, errors[:4]
        page.close()
        return
    if args.automatic or args.cold:
        if not args.cold:
            # Change ignition between physics steps, then let it idle on the brake.
            brake(False)
            tap("Start engine")
            brake(True)
        held = roll(40)
        assert held["speed"] == 0
        assert page.evaluate("!car.running && !car.outputTorque" if args.cold else
                             "car.running && car.outputTorque>0")
        brake(False)
        steps = 56
        if args.cold and not args.baseline:
            # A powered-off selector cannot brake the car. Let the brake
            # pressure decay, coast, then engage against the rolling wheels.
            tap("Select Neutral")
            before = roll(15)
            assert before["gear"] == "N" and .15 < before["speed"] < .55, before
            for _ in range(2):
                tap("Select " + opposite)
                after = roll(1)
                print(opposite, "coasting through selection", round(before["speed"], 3),
                      "to", round(after["speed"], 3), "m/s")
                assert after["direction"] == before["direction"] != after["gear"] == opposite[0]
                assert after["speed"] >= before["speed"] and after["rpm"] >= before["rpm"]
                before = after
            steps -= 17
        coast = roll(steps)
        moved = held["pose"]["z"] - coast["pose"]["z"]
        print(opposite, "off" if args.cold else "idle", coast["grade"], round(moved, 3), "m in 2.8s",
              round(coast["speed"], 3), "m/s", flush=True)
        if args.baseline:
            assert coast["speed"] == 0 and moved == 0
        else:
            assert coast["gear"] == opposite[0] and coast["direction"] != coast["gear"]
            assert moved > .7 and coast["speed"] > .65 and selector.is_disabled(), coast
            if args.cold:
                assert page.evaluate("!car.running && !car.outputTorque && !car.lockup && car.outputRpm>0")
            else:
                assert page.evaluate("car.turbineRpm<0 && car.lockup===0 && car.slipRpm>car.engineRpm")
            cue = page.locator(".road-tape .motion-cue")
            expected = "Backward" if uphill else "Forward"
            for w, h in SIZES if args.capture else [(400, 320)]:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                state = roll(3, bool(args.capture))
                assert state["direction"] != state["gear"] and cue.text_content() == expected
                view = page.evaluate(sight, [0]*4)
                assert not view["center"] and view["open"] >= 54 and not view["errors"], view
                if args.capture:
                    page.screenshot(path=args.capture / f"{opposite.lower()}-{w}x{h}.png")
            gas = page.locator(".road-pedal.throttle").bounding_box()
            contact = {"x": gas["x"] + gas["width"]/2, "y": gas["y"] + 13, "id": 2}
            cdp.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":[contact]})
            if args.cold:
                starting = roll(7)
                assert starting["speed"] > state["speed"] and starting["direction"] != opposite[0], starting
                assert page.evaluate("car.running && !car.outputTorque && !car.lockup")
            climb = roll(136 if args.cold else 68)
            assert climb["gear"] == climb["direction"] == opposite[0], climb
            assert climb["pose"]["height"] > state["pose"]["height"]
            assert climb["speed"] > 1 and page.evaluate("car.turbineRpm>0")
            assert not cue.count()
            print(opposite, "climbing", round(climb["speed"], 2), "m/s", flush=True)
            cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
            brake(True)
            stopped = roll(90 if args.cold else 60)
            assert stopped["speed"] == 0 and stopped["brake"] == 100, stopped
            brake(False)
        assert not errors, errors[:5]
        page.close()
        return
    # Release the captured finger before the tap. Both inputs precede the
    # next physics step, so the selector changes while the wheels are stopped.
    brake(False)
    page.get_by_role("button", name="Select Neutral", exact=True).tap()
    coast = roll(48)
    assert coast["brake"] == 0 and coast["gear"] == "N", coast
    moved = parked["pose"]["z"] - coast["pose"]["z"]
    print(opposite, "to Neutral", "grade", coast["grade"], "moved", round(moved, 2),
          "m in 2.4s", coast, flush=True)
    if not args.baseline:
        assert coast["gear"] == "N" and coast["direction"] == ("R" if uphill else "D")
        assert moved > 1 and coast["speed"] > 1 and coast["rpm"] > 0, coast
        assert coast["pose"]["height"] < parked["pose"]["height"]
        assert selector.is_disabled(), "Opposite gear available while coasting"
        label = "Backward" if uphill else "Forward"
        cue = page.locator(".road-tape .motion-cue")
        assert cue.is_visible() and cue.text_content() == label
        if not uphill:
            tap("Driver")
            roll(5, True)
            assert page.evaluate("window.lastDial") == label.upper()
            if args.capture:
                page.screenshot(path=args.capture / "driver-400x320.png")
            tap("Chase")
            tap("Vehicle tools")
        for w, h in SIZES if args.capture else [(400, 320)]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            state = roll(3, bool(args.capture))
            assert state["gear"] == "N" and state["direction"] == coast["direction"]
            assert selector.is_disabled()
            if uphill:
                view = page.evaluate(sight, [0]*4)
                assert not view["center"] and view["open"] >= 54, view
                assert cue.is_visible() and cue.text_content() == label
            else:
                view = page.evaluate(readings)
                assert view["visible"][:2] == [label, "Gear"], view
                assert page.locator(".instrument-strip dt.motion-cue").is_visible()
            assert not view["errors"], (w, h, view)
            print(w, h, label, view.get("open", view.get("visible")), flush=True)
            if args.capture:
                name = "coast" if uphill else "panel"
                page.screenshot(path=args.capture / f"{name}-{w}x{h}.png")
        if not uphill:
            tap("Road view")
    brake(True)
    stopped = roll(25)
    assert stopped["speed"] == 0 and stopped["brake"] == 100 and selector.is_enabled(), stopped
    if not args.baseline:
        assert cue.count() == 0
    brake(False)
    selector.tap()
    engaged = roll(6)
    assert engaged["speed"] == 0 and engaged["gear"] == opposite[0], engaged
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--baseline", action="store_true")
    parser.add_argument("--check-entry", action="store_true", help="Require a stationary first playable frame")
    parser.add_argument("--cold", action="store_true", help="Roll with engine off, then start and drive uphill")
    parser.add_argument("--wet-pass", action="store_true", help="Face both ways on a wet slope in Cedar Pass")
    parser.add_argument("--automatic", action="store_true", help="Test rollback with Drive and Reverse engaged")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for uphill in [True, False]:
                check(browser, args, uphill)
        finally:
            browser.close()
