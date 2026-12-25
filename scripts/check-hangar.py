"""Measure the parked aircraft against its controls using the active WebGL camera."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
deck = runpy.run_path(str(Path(__file__).with_name("check-flight-deck.py")))
insets = runpy.run_path(str(Path(__file__).with_name("check-insets.py")))
layout = quality["layout"]
SIZES = [(320, 480), (400, 320)] + layout["VIEWS"]
# Cross the phone and small tablet breakpoints with the same parked airframe.
RESIZE = [(320, 581), (375, 625), (390, 581), (499, 581), (520, 595), (610, 600), (710, 581),
          (711, 581), (760, 581), (761, 581), (768, 601), (880, 600), (960, 581), (710, 681)]
PROBE = """
const gl = WebGL2RenderingContext.prototype;
const locate = gl.getUniformLocation, upload = gl.uniformMatrix4fv, names = new WeakMap();
// The renderer reuses unchanged uniforms on returning from engine inspection.
// Read the matrices for the active shader, even when no new upload is needed.
const use=gl.useProgram, matrices=new WeakMap();
function active(program) {
  const pair=matrices.get(program);
  if(pair?.projectionMatrix?.[11]===-1 && pair.viewMatrix)Object.assign(window,pair);
}
gl.useProgram=function(program){
  active(program);
  return use.apply(this,arguments);
};
gl.getUniformLocation=function(program,name){
  const loc=locate.apply(this,arguments);
  if(loc && (name==="projectionMatrix" || name==="viewMatrix"))names.set(loc,{program,name});
  return loc;
};
gl.uniformMatrix4fv=function(id,transpose,m){
  const uniform=names.get(id);
  if(uniform && this.canvas.closest('.sim-stage')){
    const {program,name}=uniform;
    if(!matrices.has(program))matrices.set(program,{});
    matrices.get(program)[name]=Array.from(m);
    active(program);
  }
  return upload.apply(this,arguments);
};
const bounds=Element.prototype.getBoundingClientRect;
window.reads=0;
Element.prototype.getBoundingClientRect=function(){
  if(this.matches('.sim-heading,.sim-camera-row'))reads++;
  return bounds.call(this);
};
"""
MEASURE = """([jet,right,left])=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const stage=rect('.sim-stage canvas'), tools=rect('.sim-heading'), cameras=rect('.sim-camera-row');
  const top=tools.height ? tools.bottom : stage.top, bottom=cameras.height ? cameras.top : stage.bottom;
  const parts=jet ? [[-18.73,3.06,0],[20.82,4.8,0],[-13.93,0,.24],[17.72,12.55,0],[20.3,12.55,0],
    ...[-1,1].flatMap(s=>[[1.67,0,3.15*s],[5.11,6.41,17.9*s],[5.48,6.41,17.9*s],[19.66,5.36,7.18*s]])]
    : [[-2.68,1.18,0],[-1.56,0,0],[.81,2.37,0],[5.92,2.72,0],[6.09,2.66,0],
    ...[-1,1].flatMap(s=>[[.32,0,1.27*s],[-.19,2.22,5.32*s],[1.04,2.22,5.5*s],[5.81,1.26,1.71*s]])];
  const matrix=new DOMMatrix(projectionMatrix).multiply(new DOMMatrix(viewMatrix));
  const points=parts.map(p=>matrix.transformPoint(new DOMPoint(...p)));
  const rows=points.map(p=>stage.top+(1-p.y/p.w)*stage.height/2);
  const sides=points.map(p=>Math.min(stage.left+(1+p.x/p.w)*stage.width/2-left,
    innerWidth-right-stage.left-(1+p.x/p.w)*stage.width/2));
  return {above:Math.floor(Math.min(...rows)-top), below:Math.floor(bottom-Math.max(...rows)),
          sides:Math.floor(Math.min(...sides)), space:Math.round(bottom-top),
          span:Math.round(Math.max(...rows)-Math.min(...rows)),
          scale:+(projectionMatrix[5]*Math.tan((jet ? 20:16)*Math.PI/180) /
            (jet ? Math.max(.64,Math.min(1,stage.width/stage.height/1.59)):1)).toFixed(3)};
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + quality["PROBE"] + PROBE)
    route = "jet" if args.jet else "aircraft"
    page.goto(f"http://127.0.0.1:{args.port}/{route}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def advance(render=False):
        page.evaluate("render=>advanceGraphics([1,50,render])", render)

    def resize(w, h, safe=()):
        page.set_viewport_size({"width": w, "height": h})
        if args.jet:
            cdp.send("Emulation.setSafeAreaInsetsOverride", {
                "insets": dict(zip(["top", "right", "bottom", "left"], safe or (0, 0, 0, 0)))})
        page.evaluate("settle()")

    def measure():
        box = page.evaluate(MEASURE, [args.jet, safe[1] if safe else 0, safe[3] if safe else 0])
        print(view, w, h, box, flush=True)
        return box

    failures = []
    sizes = SIZES if args.capture else list(dict.fromkeys(SIZES + deck["VIEWS"]))
    if not args.jet:
        sizes = list(dict.fromkeys(sizes + RESIZE))
    if args.jet and not args.capture:
        sizes.extend(insets["VIEWS"])
    if args.capture and not args.jet:
        tap("Start engine")
    views = ["Orbit"] if args.jet else ["Orbit", "Side"]
    for view in views:
        tap(view)
        for w, h, *safe in sizes:
            resize(w, h, safe)
            advance(bool(args.capture))
            box = measure()
            if min(box["above"], box["below"], box["sides"]) < 4:
                failures.append((view, w, h, box))
            if not args.baseline and not safe:
                if not args.jet and (w, h) in RESIZE:
                    assert box["space"] >= 235 and box["span"] >= 74, (view, w, h, box)
                if (w, h) == (400, 320):
                    assert box["space"] >= 135 and box["span"] >= 75, (view, box)
                if (w, h) == (320, 480):
                    assert box["space"] >= 250, (view, box)
            if args.capture:
                page.screenshot(path=args.capture / f"{view.lower()}-{w}x{h}.png")
            if not args.baseline and (w, h) in [(390, 844), (1366, 768)]:
                assert box["scale"] == 1
        if not args.baseline:
            w, h, safe = (400, 320, []) if args.jet else (320, 480, [])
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
            for other in (["Cockpit", "Cabin", "Engine"] if args.jet else ["Cockpit", "Engine"]):
                tap(other)
                advance()
                assert abs(page.evaluate("projectionMatrix[9]")) < .0001
                tap(view)
                assert page.get_by_role("button", name=view, exact=True).get_attribute("aria-pressed") == "true"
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
            page.locator(".sim-stage canvas").evaluate("""e=>{
              const r=e.getBoundingClientRect();
              e.dispatchEvent(new WheelEvent('wheel', {clientX:r.left+r.width/2,
                clientY:r.top+r.height/2,deltaY:-180,bubbles:true,cancelable:true}));
            }""")
            page.evaluate("advanceGraphics([12,16,false])")
            closer = measure()
            assert closer["span"] > saved["span"]
            resize(390, 844)
            advance()
            resize(w, h)
            advance()
            assert abs(measure()["span"] - closer["span"]) <= 1
            tap("Reset view")
            advance()
            assert measure() == saved
    print("frames", len(sizes)*len(views), "failures", len(failures), flush=True)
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
    cli.add_argument("--jet", action="store_true")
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
