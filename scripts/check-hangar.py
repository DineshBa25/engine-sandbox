"""Measure the parked Skyhawk against its controls using the active WebGL camera."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]
PROBE = """
const gl = WebGL2RenderingContext.prototype;
const locate = gl.getUniformLocation, upload = gl.uniformMatrix4fv, names = new WeakMap();
gl.getUniformLocation=function(program,name){
  const loc=locate.apply(this,arguments);
  if(loc && (name==="projectionMatrix" || name==="viewMatrix"))names.set(loc,name);
  return loc;
};
gl.uniformMatrix4fv=function(id,transpose,m){
  const name=names.get(id);
  if(name && (name==="viewMatrix" || m[11]===-1) && this.canvas.closest('.flight-canvas'))
    window[name]=Array.from(m);
  return upload.apply(this,arguments);
};
const bounds=Element.prototype.getBoundingClientRect;
window.reads=0;
Element.prototype.getBoundingClientRect=function(){
  if(this.matches('.sim-heading,.sim-camera-row'))reads++;
  return bounds.call(this);
};
"""
MEASURE = """()=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const stage=rect('.flight-canvas'), tools=rect('.sim-heading'), cameras=rect('.sim-camera-row');
  const top=tools.height ? tools.bottom : stage.top, bottom=cameras.height ? cameras.top : stage.bottom;
  const parts=[[-2.68,1.18,0],[-1.56,0,0],[.81,2.37,0],[5.92,2.72,0],[6.09,2.66,0],
    ...[-1,1].flatMap(s=>[[.32,0,1.27*s],[-.19,2.22,5.32*s],[1.04,2.22,5.5*s],[5.81,1.26,1.71*s]])];
  const matrix=new DOMMatrix(projectionMatrix).multiply(new DOMMatrix(viewMatrix));
  const points=parts.map(p=>matrix.transformPoint(new DOMPoint(...p)));
  const rows=points.map(p=>stage.top+(1-p.y/p.w)*stage.height/2);
  const sides=points.map(p=>(1-Math.abs(p.x/p.w))*stage.width/2);
  return {above:Math.floor(Math.min(...rows)-top), below:Math.floor(bottom-Math.max(...rows)),
          sides:Math.floor(Math.min(...sides)), space:Math.round(bottom-top),
          span:Math.round(Math.max(...rows)-Math.min(...rows)), scale:+(projectionMatrix[5]*Math.tan(16*Math.PI/180)).toFixed(3)};
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            reduced_motion="reduce")
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + PROBE)
    page.goto(f"http://127.0.0.1:{args.port}/aircraft.html")
    page.locator(".flight-canvas canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def advance(render=False):
        page.evaluate("render=>advanceGraphics([1,50,render])", render)

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")

    def measure():
        box = page.evaluate(MEASURE)
        print(view, w, h, box, flush=True)
        return box

    failures = []
    sizes = SIZES if args.capture else list(dict.fromkeys(SIZES + deck["VIEWS"]))
    if args.capture:
        tap("Start engine")
    for view in ["Orbit", "Side"]:
        tap(view)
        for w, h in sizes:
            resize(w, h)
            advance(bool(args.capture))
            box = measure()
            if min(box["above"], box["below"], box["sides"]) < 4:
                failures.append((view, w, h, box))
            if args.capture:
                page.screenshot(path=args.capture / f"{view.lower()}-{w}x{h}.png")
            if not args.baseline and (w, h) in [(390, 844), (1366, 768)]:
                assert box["scale"] == 1
        if not args.baseline:
            w, h = 320, 480
            resize(w, h)
            advance()
            saved = measure()
            tap("Reset view")
            advance()
            assert measure() == saved
            tap("Hide UI")
            advance()
            assert measure()["scale"] == 1
            tap("Show controls")
            advance()
            assert measure() == saved
            for other in ["Cockpit", "Engine"]:
                tap(other)
                advance()
                assert abs(page.evaluate("projectionMatrix[9]")) < .0001
                tap(view)
                advance()
                assert measure() == saved
            # After Engine remounts the heading, let ResizeObserver deliver
            # the initial dimensions. Each bar can be measured once more.
            page.evaluate("reads=0")
            advance()
            assert page.evaluate("reads") <= 2
            page.evaluate("reads=0")
            page.evaluate("advanceGraphics([30,16,false])")
            assert page.evaluate("reads") == 0
    print("frames", len(sizes)*2, "failures", len(failures), flush=True)
    page.close()
    assert not errors, errors[:5]
    if args.baseline:
        assert len(failures) > 0
    else:
        assert not failures, failures[:5]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
