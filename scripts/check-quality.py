"""Exercise shared city resolution in Chromium with controlled animation intervals."""
import argparse
from pathlib import Path
import runpy
import shutil
from statistics import median

from playwright.sync_api import sync_playwright

cycle = runpy.run_path(str(Path(__file__).with_name("check-city-cycle.py")))
layout = cycle["layout"]
# Exercise the production renderer and active physics clock. Synthetic intervals
# test the feedback loop only. Rasterize selected frames on the software GPU.
PROBE = """
let clock, present=false;
for(const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){
  const draw=WebGL2RenderingContext.prototype[name];
  WebGL2RenderingContext.prototype[name]=function(...args){
    if(present)return draw.apply(this,args);
  };
}
window.watchBuffer=()=>{
  const canvas=document.querySelector('.sim-stage canvas');
  window.writes=0;
  new MutationObserver(changes=>writes+=changes.length)
    .observe(canvas,{attributes:true,attributeFilter:['width']});
};
window.advanceGraphics=async ([n,ms,render])=>{
  // A staged city visit can advance native frames between simulated ones.
  // Never replay older timestamps and leave the instruments stuck in the past.
  clock=Math.max(clock??performance.now()+1500,window.lastRenderTime??0);
  // A stopped car or paused cockpit control may only redraw on the first callback after an input.
  // Keep that real frame for screenshots even when the final callback is idle.
  const onDemand=render && !!document.querySelector('.explore-mode .ignition[aria-pressed=false],.jet-computer[open],.jet-light-controls[open]');
  for(let i=0;i<n;i++) {
    present=render && (onDemand || i===n-1);
    clock+=ms;
    const batch=frames;
    frames=new Map();
    batch.forEach(fn=>fn(clock));
  }
  await settle();
};
"""
# The React renderer calls this hook on commits, including those that do not
# change any DOM text. No component names or private state are needed.
READOUTS = """
window.commits=0;
window.__REACT_DEVTOOLS_GLOBAL_HOOK__={
  supportsFiber:true,
  inject(){return 1;},
  onCommitFiberRoot(){commits++;},
  onCommitFiberUnmount(){}
};
window.readouts=async (n,render=false)=>{
  const start=commits;
  // Settle each callback separately so React can publish every sample.
  for(let i=0;i<n;i++)await advanceGraphics([1,60,render]);
  return commits-start;
};
"""


DIMENSIONS = """e=>[e.clientWidth,e.clientHeight,e.width,e.height]"""
# A one-pixel read waits for the submitted scene to finish. This includes the
# software GPU and readback costs, so the results are specific to the test host.
TIMING = """
window.timedFrame=()=>{
  const gl=document.querySelector('.sim-stage canvas').getContext("webgl2");
  const pixel=new Uint8Array(4);
  present=true;
  const batch=frames;
  frames=new Map();
  clock+=16;
  const start=performance.now();
  batch.forEach(fn=>fn(clock));
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const ms=performance.now()-start;
  if(gl.getError()!==gl.NO_ERROR || gl.isContextLost())throw Error("WebGL readback failed");
  return Math.round(ms*10)/10;
}"""


def check(browser, port, mode, capture, timing):
    route, enter, leave = cycle["MODES"][mode]
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            device_scale_factor=2)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + PROBE + TIMING)
    page.goto(f"http://127.0.0.1:{port}{route}")
    canvas = page.locator(".sim-stage canvas").first
    canvas.wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    panel = page.get_by_role("group", name="City resolution")
    settings = "Driving controls" if mode == "drive" else "Flight control settings"

    def click(name):
        page.get_by_role("button", name=name, exact=True).evaluate("e=>e.click()")
        page.evaluate("settle()")

    def option(name):
        target = panel.get_by_role("button", name=name, exact=True)
        panel.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.evaluate("settle()")
        target.tap()
        page.evaluate("settle()")
        assert target.get_attribute("aria-pressed") == "true", (mode, name)

    def advance(n=1, ms=16, render=False):
        page.evaluate("args=>advanceGraphics(args)", [n, ms, render])

    def scale(expected):
        w, h, x, y = canvas.evaluate(DIMENSIONS)
        print(mode, "CSS", w, h, "buffer", x, y, "writes", page.evaluate("writes"), flush=True)
        assert x == int(w * expected) and y == int(h * expected), (mode, expected, w, h, x, y)

    def picture(label):
        page.screenshot(path=capture / f"{mode}-{label}.png", scale="css")

    click(enter)
    page.evaluate("stepFrame()")
    page.evaluate("watchBuffer()")
    advance(render=bool(capture))
    scale(2)
    if capture:
        picture("high")
    click(settings)
    assert panel.get_by_role("button", name="Auto").get_attribute("aria-pressed") == "true"
    option("Performance")
    advance()
    scale(1)
    click("Done")
    advance(render=bool(capture))
    if timing:
        measurements = {"High": [], "Performance": []}
        for name in ["High", "Performance", "Performance", "High"]:
            click(settings)
            option(name)
            click("Done")
            advance()
            scale(2 if name == "High" else 1)
            page.evaluate("timedFrame()")
            batch = [page.evaluate("timedFrame()") for _ in range(3)]
            measurements[name].extend(batch)
            print(mode, name, "ms including readback", batch, flush=True)
        print(mode, "medians in ms", {k: median(v) for k, v in measurements.items()}, flush=True)
    elif capture:
        picture("performance")
        click(settings)
        for w, h in layout["VIEWS"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            advance(render=True)
            scale(1)
            option("Performance")
            assert panel.evaluate("""p=>Array.from(p.querySelectorAll('button')).every(e=>{
              const b=e.getBoundingClientRect();
              return b.height>=44 && b.left>=0 && b.right<=innerWidth && e.scrollWidth<=e.clientWidth+1 &&
                     e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
            })"""), (mode, w, h)
            picture(f"controls-{w}x{h}")
        click("Done")
    else:
        click(settings)
        option("High")
        advance()
        scale(2)
        option("Auto")
        click("Done")
        advance(1, 1500)
        page.evaluate("window.writes=0")
        for n, ms, expected in [(61, 45, 1.5), (61, 45, 1), (157, 16, 1.5), (157, 16, 2)]:
            advance(n, ms)
            scale(expected)
        assert page.evaluate("writes") == 4
        click(settings)
        option("Performance")
        click("Done")
        advance()
        scale(1)
        click(leave)
        advance()
        scale(2)
        click(enter)
        advance()
        scale(1)
        click(settings)
        click("Reset defaults")
        assert panel.get_by_role("button", name="Auto").get_attribute("aria-pressed") == "true"
        click("Done")
        advance()
        scale(2)
    page.close()
    assert not errors, errors
    print(mode, "passed", flush=True)


def persistence(browser, port):
    # Use one browsing context to exercise the same preference in each page.
    page = browser.new_page(viewport={"width": 320, "height": 480}, is_mobile=True,
                            has_touch=True, device_scale_factor=2)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"])
    page.set_default_timeout(120000)
    for url, expected, change in [("/?city","Auto","Performance"), ("/aircraft.html","Performance","High"),
                                  ("/jet.html","High","Auto"), ("/?city","Auto",None)]:
        page.goto(f"http://127.0.0.1:{port}{url}")
        if url == "/jet.html":
            page.get_by_role("button", name="Fly manually", exact=True).tap()
        settings = "Driving controls" if url == "/?city" else "Flight control settings"
        page.get_by_role("button", name=settings, exact=True).tap()
        group = page.get_by_role("group", name="City resolution")
        assert group.get_by_role("button", name=expected).get_attribute("aria-pressed") == "true"
        print(url, "restored", expected, flush=True)
        if change:
            group.evaluate("e=>e.scrollIntoView({block:'center'})")
            page.evaluate("settle()")
            group.get_by_role("button", name=change).tap()
            page.get_by_role("button", name="Done", exact=True).tap()
    page.close()
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=cycle["MODES"])
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--capture", type=Path, help="Render high and performance views and six controls layouts")
    group.add_argument("--timing", action="store_true", help="Measure rendered frames including one-pixel readback")
    group.add_argument("--preferences", action="store_true", help="Check sharing across all three simulator pages")
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            if args.preferences:
                persistence(browser, args.port)
            else:
                for mode in [args.mode] if args.mode else cycle["MODES"]:
                    check(browser, args.port, mode, args.capture, args.timing)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
