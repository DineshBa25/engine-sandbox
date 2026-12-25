"""Exercise synthetic motion and real touch events against a locally served build."""
import argparse
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

# Keep scene construction and physics, but skip GPU draws in this input check.
DRIVER = """
for (const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]) {
  WebGL2RenderingContext.prototype[name]=()=>{};
}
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
    page.add_init_script(DRIVER)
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
    tap("Done")
    if mode == "jet":
        tap("Final")
        tap(settings)
        assert page.locator(".tilt-panel").count() == 0
        tap("Done")
    assert not errors, errors
    page.close()
    print(mode, "permission, calibration, rotation, touch and sensor loss passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--output", type=Path, default=Path(".cache/motion"))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode, route in [("skyhawk", "/aircraft.html"), ("drive", "/?city"), ("jet", "/jet.html")]:
                check(browser, f"http://127.0.0.1:{args.port}", mode, route, args.output)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
