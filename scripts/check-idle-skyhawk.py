"""Count Skyhawk hangar UI commits and check controls with the engine stopped."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
# The React renderer calls this hook on commits, including those that do not
# change any DOM text. No component names or private state are needed.
COUNT = """
window.commits=0;
window.__REACT_DEVTOOLS_GLOBAL_HOOK__={
  supportsFiber:true,
  inject(){return 1;},
  onCommitFiberRoot(){commits++;},
  onCommitFiberUnmount(){}
};
window.presented=0;
for(const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){
  const original=WebGL2RenderingContext.prototype[name];
  WebGL2RenderingContext.prototype[name]=function(...args){
    if(present)presented++;
    return original.apply(this,args);
  };
}
window.readouts=async (n,render=false)=>{
  const start=commits;
  // Settle each callback separately so React can publish every sample.
  for(let i=0;i<n;i++)await advanceGraphics([1,60,render]);
  return commits-start;
};
"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + COUNT)
    page.goto(f"http://127.0.0.1:{args.port}/aircraft.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def advance(n=1, render=False):
        page.evaluate("a=>advanceGraphics(a)", [n, 60, render])

    def idle(label):
        advance(6)
        assert page.locator(".digital-rpm").text_content() == "0 RPM"
        commits = page.evaluate("readouts(30)")
        print(label, commits, "commits in 30 callbacks", flush=True)
        assert commits >= 25 if args.baseline else commits == 0, commits

    advance(1, True)
    assert page.evaluate("commits") > 0
    idle("engine off")
    if args.capture:
        for w, h in [(400, 320), (320, 480)] + flight["layout"]["VIEWS"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            # Resize can trigger a second draw after the toolbar moves.
            # Preserve every submitted frame through the idle interval.
            page.evaluate("presented=0")
            page.evaluate("readouts(8,true)")
            assert page.evaluate("presented") > 0
            assert page.evaluate("readouts(4,true)") == 0
            page.screenshot(path=args.capture / f"parked-{w}x{h}.png")
            print(w, h, "idle", flush=True)
        page.set_viewport_size({"width": 390, "height": 844})
        page.evaluate("settle()")

    if button("Controls").is_visible():
        button("Controls").tap()
    throttle = page.get_by_role("slider", name="Throttle", exact=True)
    assert throttle.is_visible()
    page.keyboard.down("w")
    page.keyboard.down("x")
    advance(10)
    power = int(throttle.input_value())
    assert 20 <= power <= 25, power
    brake = page.get_by_role("slider", name="Wheel brake", exact=True)
    assert brake.get_attribute("aria-valuenow") == "100"
    page.keyboard.up("x")
    page.keyboard.up("w")
    advance(2)
    assert brake.get_attribute("aria-valuenow") == "0"
    idle("brake released")
    button("10°").tap()
    advance(15)
    angle = page.locator(".switches .section-label output")
    assert angle.text_content() in ["4°", "5°"], angle.text_content()
    advance(22)
    assert angle.text_content() == "10°"
    idle("flaps extended")
    button("Start engine").tap()
    advance(20)
    assert button("Stop engine").is_visible()
    rpm = int(page.locator(".digital-rpm").text_content().split()[0])
    assert rpm > 900, rpm
    running = page.evaluate("readouts(10)")
    assert running >= 8, running
    print("power", power, "rpm", rpm, "running commits", running, flush=True)
    button("Stop engine").tap()
    advance(100)
    idle("stopped again")
    assert button("Start engine").is_visible()
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=shutil.which("chromium"),
                               args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(b, args)
        finally:
            b.close()
