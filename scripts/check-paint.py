"""Choose fleet paint, visit the Skyhawk, and check the actual returned car."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]

# Match the selected sRGB finish in Three's linear diffuse color uploads.
# Checking the shader as well as storage catches an unchanged car body.
PAINT = """
const linear=n=>n/255<=.04045 ? n/3294.6:((n/255+.055)/1.055)**2.4;
const colors={cobalt:[31,70,127].map(linear),stock:[195,33,50].map(linear)};
window.uploads={cobalt:0,stock:0};
const proto=WebGL2RenderingContext.prototype;
const diffuse=new WeakSet(), getUniform=proto.getUniformLocation;
proto.getUniformLocation=function(program,name) {
  const location=getUniform.apply(this,arguments);
  if(name==="diffuse" && location)diffuse.add(location);
  return location;
};
const uploadColor=proto.uniform3f;
proto.uniform3f=function(location,r,g,b) {
  if(diffuse.has(location)) {
    for(const key of ["cobalt","stock"]) {
      const [x,y,z]=colors[key];
      if(Math.abs(x-r)+Math.abs(y-g)+Math.abs(z-b)<.00001)uploads[key]++;
    }
  }
  return uploadColor.apply(this,arguments);
};
"""


def check(browser, port, capture):
    base = f"http://127.0.0.1:{port}"
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"] + PAINT)

    def selection(model, paint):
        page.locator(".vehicle-selector").wait_for(state="attached")
        page.evaluate("settle()")
        actual = page.evaluate("""()=>[document.querySelector('.vehicle-selector').value,
                           localStorage.getItem('sim.model'),localStorage.getItem('sim.paint')]""")
        print(page.url, actual, flush=True)
        assert actual == [model, model, paint], actual

    def frame(kind, label):
        page.evaluate("render=>advanceGraphics([3,50,render])", bool(capture))
        colors = page.evaluate("uploads")
        print(label, colors, flush=True)
        assert colors[kind] > 0, colors
        if capture:
            page.screenshot(path=capture / f"{label}.png")

    page.goto(base + "/fleet.html?car=miata")
    page.get_by_role("button", name="Cobalt paint").tap()
    page.get_by_role("link", name="Test drive").tap()
    selection("miata", "1f467f")
    page.get_by_role("button", name="Aircraft", exact=True).tap()
    page.get_by_role("link", name="Cessna 172S").tap()
    page.locator(".flight-stage.in-flight").wait_for(state="attached")
    page.get_by_role("link", name="Vehicle", exact=True).tap()
    selection("miata", "1f467f")
    page.evaluate("stepFrame()")
    frame("cobalt", "return-drive-390x844")
    page.get_by_role("button", name="Explore", exact=True).tap()
    page.evaluate("settle()")
    page.evaluate("uploads.cobalt=0")
    for w, h in (layout["VIEWS"] + [(320, 480), (400, 320)]) if capture else [(390, 844)]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        frame("cobalt", f"returned-{w}x{h}")
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(base + "/?vehicle=miata")
    selection("miata", "")
    page.evaluate("stepFrame()")
    frame("stock", "factory-390x844")
    assert page.evaluate("uploads.cobalt") == 0
    page.close()
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--port", type=int, default=4173)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args.port, args.capture)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
