"""Exercise synthetic motion, gamepads and browser touch events against a locally served build."""
import argparse
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

SCENES = {"skyhawk": "/aircraft.html", "drive": "/?city", "jet": "/jet.html"}

# Keep scene construction and physics, but skip GPU draws in this input check.
DRIVER = """
for (const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]) {
  WebGL2RenderingContext.prototype[name]=()=>{};
}
window.pad={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),
            index:0,connected:true,mapping:"standard"};
window.padReads=0;
window.connected=false;
Object.defineProperty(navigator,"getGamepads",{value:()=>{padReads++;return [connected ? pad : null]}});
"""
SENSORS = """
window.permission="denied";
window.DeviceOrientationEvent.requestPermission=async()=>window.permission;
window.pose=(beta,gamma)=>{
  window.angles={beta,gamma};
  window.dispatchEvent(Object.assign(new Event("deviceorientation"),window.angles));
};
window.angles={beta:0,gamma:0};
window.sendPose=()=>window.pose(angles.beta,angles.gamma);
window.samples=setInterval(sendPose,50);
window.rotation=0;
Object.defineProperty(screen.orientation,"angle",{configurable:true,get:()=>window.rotation});
"""


def check(browser, base, mode, route, output):
    road = mode == "drive"
    page = browser.new_page(viewport={"width": 320, "height": 568}, is_mobile=True, has_touch=True)
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)
    page.add_init_script("localStorage.setItem('sim.flight-panel.v1','full');")
    page.add_init_script(DRIVER + SENSORS)
    page.goto(base + route)
    page.wait_for_selector(".sim-stage canvas")
    settings = "Driving controls" if road else "Flight control settings"
    control = page.locator(".road-wheel" if road else ".flight-stick")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()

    def wait_for_axes(expression):
        control.wait_for()
        page.wait_for_function("""([css,check])=>{
          const el=document.querySelector(css);
          if (!el) return false;
          const stick=el.querySelector('i').style;
          const x=el.ariaValueNow!==null ? +el.ariaValueNow : parseFloat(stick.left)-50;
          const y=parseFloat(stick.top)-50;
          const active=el.dataset.tilt==="true";
          return check==="right" ? active && x>10 && (el.ariaValueNow!==null || y>8)
            : check==="left" ? active && x< -10
            : check==="neutral" ? !active && Math.abs(x)<1 && (el.ariaValueNow!==null || Math.abs(y)<1)
            : active;
        }""", arg=[".road-wheel" if road else ".flight-stick", expression], timeout=15000)

    if mode == "jet":
        tap("Fly manually")
    tap(settings)
    tap("Enable tilt")
    status = page.locator(".tilt-panel p")
    assert "denied" in status.inner_text()
    page.evaluate("permission='granted'")
    tap("Enable tilt")
    page.get_by_role("slider", name="Tilt smoothing").press("Home")
    page.evaluate("pose(0,-15)")
    tap("Recenter")
    page.evaluate("pose(12,0)")
    readings = page.locator(".tilt-meter span:last-child")
    assert readings.all_text_contents() == (["50%"] if road else ["50%", "40%"])
    page.locator(".tilt-readings").evaluate("e=>e.scrollIntoView({block:'center'})")
    page.screenshot(path=output / f"{mode}-settings.png")
    tap("Done")
    wait_for_axes("right")

    if mode == "skyhawk":
        assert page.get_by_role("button", name="Controls", exact=True).get_attribute("aria-expanded") == "true"
        assert control.is_visible()
    # A pedal touch must not switch off motion. Touching the wheel or yoke must.
    page.locator(".road-pedal.throttle" if road else ".rudder-pedal").tap()
    wait_for_axes("right")
    page.evaluate("""()=>{
      rotation=90;
      screen.orientation.dispatchEvent(new Event("change"));
      pose(0,0);
      pose(-15,0);
    }""")
    wait_for_axes("left")
    control.tap()
    wait_for_axes("neutral")

    tap(settings)
    tap("Enable tilt")
    page.get_by_role("button", name="Recenter").wait_for()
    tap("Done")
    page.evaluate("pose(-30,0)")
    wait_for_axes("left")
    page.evaluate("clearInterval(samples)")
    wait_for_axes("neutral")
    tap(settings)
    assert "lost" in status.inner_text()
    tap("Reset defaults")

    # The browser exposes a paired device only after an explicit wake-up.
    assert page.evaluate("padReads") == 0
    tap("Connect gamepad")
    assert "No controller" in page.locator(".controller-panel p").inner_text()
    page.evaluate("connected=true; pad.axes[0]=1; pad.buttons[7].value=.95")
    tap("Connect gamepad")
    page.locator(".controller-panel").evaluate("e=>e.scrollIntoView({block:'center'})")
    page.screenshot(path=output / f"{mode}-gamepad.png")
    tap("Done")
    page.locator('[data-controller="centering"]').wait_for()
    wait_for_axes("neutral")
    page.evaluate("pad.axes[0]=0; pad.buttons[7].value=0")
    page.locator('[data-controller="active"]').wait_for()
    page.evaluate("pad.axes[0]=-.56; pad.axes[1]=.56; pad.buttons[7].value=.52")
    if road:
        page.wait_for_function("document.querySelector('.road-wheel').ariaValueNow==='-42'")
        page.wait_for_function("document.querySelector('.road-pedal.throttle').ariaValueNow==='50'")
        page.evaluate("pad.buttons[6].value=.76")
        page.wait_for_function("document.querySelector('.road-pedal.brake').ariaValueNow==='75'")
        assert page.locator(".road-pedal.throttle").get_attribute("aria-valuenow")=="0"
    else:
        page.evaluate("pad.buttons[0].value=.76; pad.axes[3]=-.75")
        page.wait_for_function("""()=>{
          const thumb = document.querySelector(".flight-stick i").style;
          return parseFloat(thumb.left)<37 && parseFloat(thumb.top)>62
            && document.querySelector(".rudder-pedal").ariaValueNow==="50"
            && document.querySelector(".toe-brake").ariaValueNow==="75";
        }""")
    page.evaluate("connected=false")
    page.locator('[data-controller="disconnected"]').wait_for()
    wait_for_axes("neutral")
    page.wait_for_function("""()=>Array.from(document.querySelectorAll(
      '.flight-pedals [role=slider],.drive-pad [role=slider]')).every(el=>el.ariaValueNow==='0')""")
    stopped = page.evaluate("padReads")
    page.wait_for_timeout(300)
    assert page.evaluate("padReads") == stopped

    # A saved compact layout must always leave a way back to touch. Keep the
    # pads visible through centering and restore them on both kinds of exit.
    if road:
        # Isolate layout changes from traffic during the two reconnect sequences.
        tap("Select Neutral")
        page.locator('button[aria-label="Select Neutral"][aria-pressed="true"]').wait_for()
    checkbox = page.get_by_role("checkbox", name="Hide touch pads with gamepad")
    takeover = page.get_by_role("button", name="Use touch controls")
    pedal = page.locator(".road-pedal.throttle" if road else ".rudder-pedal")
    for disconnect in [False, True]:
        tap(settings)
        page.evaluate("""()=>{
          connected=true;pad.axes.fill(0);pad.axes[0]=1;
          pad.buttons.forEach(button=>{button.value=0;button.pressed=false});
        }""")
        tap("Connect gamepad")
        if disconnect:
            assert checkbox.is_checked()
        else:
            assert not checkbox.is_checked()
            checkbox.check()
        tap("Done")
        page.locator('[data-controller="centering"]').wait_for()
        assert control.is_visible() and pedal.is_visible()
        page.evaluate("pad.axes[0]=0")
        takeover.wait_for()
        assert not control.is_visible() and not pedal.is_visible()
        page.evaluate("pad.axes[0]=.6;pad.buttons[7].value=.48")
        if road:
            page.wait_for_function("document.querySelector('.road-pedal.throttle').ariaValueNow==='46'")
        if disconnect:
            page.evaluate("connected=false")
            page.locator('[data-controller="disconnected"]').wait_for()
        else:
            takeover.tap()
        wait_for_axes("neutral")
        assert pedal.is_visible() and not takeover.is_visible()
        page.wait_for_function("""()=>Array.from(document.querySelectorAll(
          '.flight-pedals [role=slider],.drive-pad [role=slider]')).every(el=>el.ariaValueNow==='0')""")
    tap(settings)
    tap("Reset defaults")
    tap("Done")
    if road:
        tap("Select Drive")
        page.locator('button[aria-label="Select Drive"][aria-pressed="true"]').wait_for()
    if mode == "jet":
        tap("Final")
        tap(settings)
        assert page.locator(".tilt-panel,.controller-panel").count() == 0
        tap("Done")
    assert not errors, errors
    page.close()
    print(mode, "motion, touch, gamepad and input release passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=SCENES)
    parser.add_argument("--output", type=Path, default=Path(".cache/motion"))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else SCENES:
                check(browser, f"http://127.0.0.1:{args.port}", mode, SCENES[mode], args.output)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
