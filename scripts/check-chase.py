"""Compare rendered chase projections to the live touch controls on short screens."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]
# Read the perspective matrix that Three sends to the main WebGL canvas.
# Count layout reads independently of the geometry probe below.
PROBE = """
const gl=WebGL2RenderingContext.prototype;
const locate=gl.getUniformLocation, upload=gl.uniformMatrix4fv, use=gl.useProgram;
const projections=new WeakMap(), matrices=new WeakMap(), active=new WeakMap();
const views=new WeakMap(), bearings=new WeakMap();
gl.getUniformLocation=function(program,name) {
  const id=locate.call(this,program,name);
  if(id && name==='projectionMatrix')projections.set(id,program);
  if(id && name==='viewMatrix')views.set(id,program);
  return id;
};
gl.uniformMatrix4fv=function(id,transpose,m) {
  const program=projections.get(id);
  if(program && m[11]===-1 && this.canvas.closest('.sim-stage'))
    matrices.set(program,[m[5],m[9]]);
  const view=views.get(id);
  if(view)bearings.set(view,[m[2],m[6],m[10]]);
  return upload.apply(this,arguments);
};
// Three reuses the previous program's matrix when a camera returns to its
// earlier pose. Sample the active draw even when there was no new upload.
gl.useProgram=function(program) {
  active.set(this,program);
  return use.apply(this,arguments);
};
for (const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]) {
  const draw=gl[name];
  gl[name]=function() {
    const program=active.get(this), matrix=matrices.get(program);
    if(matrix)window.projection=matrix;
    if(matrix && bearings.has(program))window.bearing=bearings.get(program);
    return draw.apply(this,arguments);
  };
}
const bounds=Element.prototype.getBoundingClientRect;
window.reads=0;
Element.prototype.getBoundingClientRect=function(){
  if(this.classList.contains('road-wheel'))reads++;
  return bounds.call(this);
};
"""
# Sample a low rear bumper and the rear wheels of the default Integra.
MEASURE = """()=>{
  const stage=document.querySelector('.converter-stage canvas').getBoundingClientRect();
  const [zoom,offset]=projection;
  const scale=zoom*Math.tan(53*Math.PI/360), mid=stage.x+stage.width/2;
  const span=.168*stage.height*scale;
  const rear=stage.top+stage.height*((1+offset)/2+.193*scale);
  const covers=[...document.querySelectorAll('.road-actions button,.road-wheel,.road-pedals')].map(e=>e.getBoundingClientRect())
    .filter(r=>r.width && r.right>mid-span && r.left<mid+span);
  const gap=Math.min(...covers.map(r=>r.top),stage.bottom)-rear;
  return {scale:+scale.toFixed(3),rise:Math.round(-offset*stage.height/2),gap:Math.floor(gap)};
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["ROAD_PANEL"] + quality["PROBE"] + PROBE)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for(state="visible")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def click(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def advance(render=False):
        page.evaluate("window.projection=null")
        page.evaluate("render=>advanceGraphics([3,50,render])", render)
        return page.evaluate(MEASURE)

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")

    for w, h in SIZES:
        resize(w, h)
        frame = advance(bool(args.capture))
        print(w, h, frame, flush=True)
        if args.capture:
            page.screenshot(path=args.capture / f"chase-{w}x{h}.png")
        if args.baseline:
            if (w, h) in [(320, 480), (400, 320), (568, 320)]:
                assert frame["gap"] < 0
            continue
        assert frame["gap"] >= 4
        if w >= 768 or h >= 800:
            assert frame["scale"] == 1 and frame["rise"] == 0
    if not args.baseline:
        resize(568, 320)
        initial = advance()
        assert initial["rise"] > 0
        page.evaluate("reads=0")
        page.evaluate("advanceGraphics([30,16,false])")
        assert page.evaluate("reads") == 0
        for hide, show in [("Driver", "Chase"), ("Hide UI", "Show controls"), ("Explore", "Drive")]:
            click(hide)
            frame = advance()
            print(hide, frame, flush=True)
            assert frame["rise"] == 0
            click(show)
            frame = advance()
            assert frame == initial, (show, frame, initial)
        click("Driving controls")
        for label in ["Larger controls", "Pedals on left"]:
            page.get_by_role("checkbox", name=label).check()
        click("Done")
        click("Switch to manual")
        page.wait_for_timeout(200)
        advance()
        assert page.locator(".gear-buttons .clutch").count()
        for w, h in SIZES[:5]:
            resize(w, h)
            frame = advance()
            print("manual", w, h, frame, flush=True)
            assert frame["gap"] >= 4
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--baseline", action="store_true")
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
