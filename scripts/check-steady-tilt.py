"""Check that held steering and yoke angles need fresh, consistent sensor evidence."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

axes = runpy.run_path(str(Path(__file__).with_name("check-tilt-axes.py")))
layout = axes["layout"]
# Send a single orientation change. Only the accelerometer reports the steady hold.
SENSORS = axes["motion"]["SENSORS"] + """
clearInterval(samples);
permission="granted";
window.hold=(sign)=>{
  pose(0,0);
  pose(12,0);
  window.beta=12;
  window.confirmations=0;
  window.samples=setInterval(()=>{
    const a=beta*Math.PI/180;
    window.dispatchEvent(Object.assign(new Event("devicemotion"),{accelerationIncludingGravity:{
      x:0,y:sign*9.81*Math.sin(a),z:sign*9.81*Math.cos(a)
    }}));
    confirmations++;
  },50);
};
"""


def rotate(page, args, mode, sign, tap, readings):
    road = mode == "drive"
    # The first orientation reading calibrated the previous screen axes.
    # After turning the phone, send only accelerometer data in the new axes.
    page.evaluate("""sign=>{
      clearInterval(samples);
      window.bank=0;
      window.sampleGravity=()=>{
        const a=bank*Math.PI/180, r=rotation*Math.PI/180;
        const g=9.81*sign;
        window.dispatchEvent(Object.assign(new Event("devicemotion"),{accelerationIncludingGravity:{
          x:-g*Math.sin(a)*Math.cos(r),y:g*Math.sin(a)*Math.sin(r),z:g*Math.cos(a)
        }}));
      };
      window.rotateTo=angle=>{
        bank=0;
        rotation=angle;
        screen.orientation.dispatchEvent(new Event("change"));
        sampleGravity();
      };
      rotateTo(270);
      samples=setInterval(sampleGravity,50);
    }""",sign)
    if args.baseline:
        page.wait_for_function("document.querySelector('.tilt-panel p').textContent.includes('No motion data')",
                               polling=100, timeout=6500)
        print(mode, "lost tilt despite fresh acceleration after rotation", flush=True)
        page.evaluate("clearInterval(samples)")
        return
    page.locator(".tilt-panel[data-active=true]").wait_for(timeout=4500)
    assert readings.all_text_contents() == (["0%"] if road else ["0%", "0%"])
    page.evaluate("bank=15")
    page.wait_for_function("document.querySelector('.tilt-meter span:last-child').textContent==='50%'",
                           polling=100, timeout=3500)
    if not road:
        assert readings.all_text_contents()[1] == "0%"
    tap("Done")
    control = page.locator(".road-wheel" if road else ".flight-stick")
    for w, h in [(320, 480), (400, 320)] + layout["VIEWS"]:
        page.set_viewport_size({"width":w, "height":h})
        page.evaluate("settle()")
        page.evaluate("angle=>rotateTo(angle)", 90 if w>h else 0)
        page.evaluate("settle()")
        page.evaluate("bank=-18")
        page.wait_for_timeout(600)
        page.evaluate("args=>advanceGraphics(args)",[14, 80, bool(args.capture)])
        assert control.get_attribute("data-tilt") == "true"
        if road:
            reading = int(control.get_attribute("aria-valuenow"))
        else:
            reading = round(control.locator("i").evaluate("e=>parseFloat(e.style.left)-50"))
        print(mode, w, h, "left", reading, flush=True)
        assert reading < -10
        if args.capture:
            page.screenshot(path=args.capture / f"{mode}-{w}x{h}.png")
    page.evaluate("clearInterval(samples)")
    control.tap()
    page.evaluate("advanceGraphics([14,80,false])")
    assert control.get_attribute("data-tilt") == "false"


def check(browser, args, mode, sign):
    road = mode == "drive"
    page = browser.new_page(viewport={"width": 568, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    errors = []
    page.set_default_timeout(300000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + axes["quality"]["PROBE"] + SENSORS)
    page.goto(f"http://127.0.0.1:{args.port}" + axes["motion"]["SCENES"][mode])

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    if mode == "jet":
        tap("Fly manually")
    if args.rotate and args.capture:
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("stepFrame()")
    tap("Driving controls" if road else "Flight control settings")
    tap("Enable tilt")
    page.evaluate("sign=>{rotation=90;hold(sign)}", sign)
    active = page.locator(".tilt-panel[data-active=true]")
    active.wait_for()
    page.wait_for_timeout(2450)
    count = page.evaluate("confirmations")
    assert count >= 5, count
    status = page.locator(".tilt-panel p")
    values = page.locator(".tilt-meter span:last-child")
    readings = values.all_text_contents()
    print(mode, sign, count, readings or status.inner_text(), flush=True)
    if args.rotate:
        assert readings == (["40%"] if road else ["40%", "0%"]), readings
        rotate(page, args, mode, sign, tap, values)
        page.close()
        assert not errors, errors[:5]
        return
    if args.baseline:
        assert "lost" in status.inner_text()
    else:
        assert readings == (["40%"] if road else ["40%", "0%"]), readings
        # No new orientation sample. Changing gravity must never steer on its own.
        page.evaluate("beta=-10")
        page.wait_for_function("document.querySelector('.tilt-panel p').textContent.includes('lost')",
                               polling=100, timeout=5000)
        assert not active.count()
        page.evaluate("pose(20,0)")
        assert not active.count()
    page.evaluate("clearInterval(samples)")
    tap("Done")
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--rotate", action="store_true", help="Switch to gravity samples after screen rotation")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode, sign in [("drive", 1), ("skyhawk", -1), ("jet", 1)]:
                check(browser, args, mode, sign)
        finally:
            browser.close()
