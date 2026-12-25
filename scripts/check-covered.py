"""Count scene draws behind flight dialogs and check the first frame after closing."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
# Count calls into the WebGL API. As in check-quality, rasterize only screenshots.
PROBE = """
let calls=0;
for(const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){
  const draw=WebGL2RenderingContext.prototype[name];
  WebGL2RenderingContext.prototype[name]=function(...args){
    calls++;
    if(present)return draw.apply(this,args);
  };
}
window.measure=async ([length,render])=>{
  clock??=performance.now()+1500;
  let scenes=0;
  calls=0;
  for(let i=0;i<length;i++){
    const before=calls;
    present=render && i===length-1;
    clock+=1000/60;
    const batch=frames;
    frames=new Map();
    batch.forEach(fn=>fn(clock));
    if(calls>before)scenes++;
  }
  await settle();
  return [scenes,calls];
};
"""


def check(browser, mode, args):
    jet = mode == "jet"
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True,
                            device_scale_factor=2, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(240000)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + "let clock, present=false;" + PROBE)
    route = "/jet.html" if jet else "/aircraft.html?city"
    page.goto(f"http://127.0.0.1:{args.port}{route}")
    canvas = page.locator(".sim-stage canvas").first
    canvas.wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def measure(label, steps=1, expected=None, render=False):
        count, calls = page.evaluate("args=>measure(args)", [steps, render])
        print(mode, label, count, "of", steps, "frames", calls, "draw calls", flush=True)
        assert count == (steps if expected is None else expected), (label, count, calls)
        assert (calls > 0) == (count > 0)

    if jet:
        tap("Fly manually")
    page.evaluate("stepFrame()")
    measure("active", 3)
    tap("Flight control settings")
    covered = 60 if args.baseline else 4 if args.covered_baseline or args.idle_baseline else 0
    measure("settings", 60, covered)
    measure("new interval", 15, 15 if args.baseline else 1 if args.covered_baseline or args.idle_baseline else 0)
    panel = page.get_by_role("group", name="City resolution")
    panel.evaluate("e=>e.scrollIntoView({block:'center'})")
    panel.get_by_role("button", name="Performance", exact=True).tap()
    page.evaluate("settle()")
    measure("quality changed")
    assert canvas.evaluate("e=>e.width===e.clientWidth && e.height===e.clientHeight")
    if args.capture:
        for w, h in [(320,480),(400,320)]+layout["VIEWS"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            measure(f"resize {w}x{h}", render=True)
            page.screenshot(path=args.capture / f"{mode}-dialog-{w}x{h}.png", scale="css")
    tap("Done")
    measure("resumed", 3)
    if not args.baseline and not args.idle_baseline:
        tap("Aircraft")
        measure("chooser",60,covered)
        tap("Close aircraft selector")
        measure("chooser closed",3)
    tap("Guide" if jet else "Open city map")
    measure("guide" if jet else "map", 60, covered)
    if not jet and not (args.baseline or args.covered_baseline or args.idle_baseline):
        tap("Night")
        # Scene time is capped. Yield frames until the lamp transition ends.
        assert page.evaluate("measure([16,false])")[0] >= 1
        for _ in range(60):
            if page.evaluate("measure([18,false])")[0]==0:
                break
        measure("night settled under map",60,0)
    tap("Close" if jet else "Close city map")
    measure("resumed", 3)
    if jet:
        tap("Pause")
        tap("Chase")
        measure("paused camera")
        full = args.baseline or args.idle_baseline
        measure("paused idle", 60, 60 if full else 0)
        if not full:
            canvas.evaluate("""e=>{
              const r=e.getBoundingClientRect();
              e.dispatchEvent(new WheelEvent("wheel",{clientX:r.x+r.width/2,
                clientY:r.y+r.height/2,deltaY:-95,cancelable:true,bubbles:true}));
            }""")
            measure("orbit zoom")
            measure("after zoom", 5, 0)
            for label in ["Cockpit", "panel", "right", "Cabin", "24A", "Look in", "Chase"]:
                tap(label)
                measure(label)
                measure("after " + label, 4, 0)
            if args.paused_capture:
                for w, h in [(320, 480), (400, 320)] + layout["VIEWS"]:
                    page.set_viewport_size({"width": w, "height": h})
                    page.evaluate("settle()")
                    measure(f"paused {w}x{h}", render=True)
                    measure("after resize", 4, 0)
                    page.screenshot(path=args.paused_capture / f"chase-{w}x{h}.png", scale="css")
            for label in ["Day", "Clear"]:
                tap(label)
                measure(label + " transition")
                for _ in range(12):
                    if page.evaluate("measure([10,false])")[0] == 0:
                        break
                measure("settled", 5, 0)
            tap("Reset view")
            measure("reset")
        tap("Resume")
        measure("resumed", 3)
    page.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=["skyhawk", "jet"])
    parser.add_argument("--baseline", action="store_true", help="Expect the original full-rate redraws")
    parser.add_argument("--covered-baseline", action="store_true", help="Expect the previous 4 Hz refresh under dialogs")
    parser.add_argument("--idle-baseline", action="store_true", help="Expect continuous redraws during jet pause")
    parser.add_argument("--paused-capture", type=Path)
    parser.add_argument("--capture", type=Path)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["skyhawk", "jet"]:
                check(browser, mode, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
