"""Time production city callbacks and check cancellation during construction."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

cycles = runpy.run_path(str(Path(__file__).with_name("check-city-cycle.py")))
layout = cycles["layout"]
STAGES = ["Preparing the city", "Loading city files"] + ["Loading " + area.lower() for area in (
    "Airfield", "Streets", "Downtown", "Transit", "Harbor", "Highlands", "Estate", "Roof garden", "Sky lounge", "Lakeside",
    "Garages", "Buildings", "Vehicles", "Lighting")] + [
    "Preparing materials", "Loading textures", "Drawing the city"]
# Step actual page callbacks. The native frames used to settle React and the
# display time between callbacks are excluded, as is GPU rasterization.
SAMPLE = """
const storageListeners=new Set();
for (const name of ["addEventListener","removeEventListener"]) {
  const original=window[name];
  window[name]=function(type, listener, ...rest) {
    if (type==="storage") {
      if (name==="addEventListener") storageListeners.add(listener);
      else storageListeners.delete(listener);
    }
    return original.call(this,type,listener,...rest);
  };
}
window.citySample=async()=>{
  const start=performance.now();
  const batch=frames;
  frames=new Map();
  submitted=0;
  batch.forEach(fn=>fn(start));
  const ms=Math.round(performance.now()-start);
  const status=document.querySelector('.city-loading');
  const result=[ms,submitted,status?.textContent||'',storageListeners.size];
  await settle();
  return result;
};
"""


# Keep the first fence pending until the player leaves, even on a fast GPU.
# The retry uses the real driver. Count only the fence issued by the loader.
PENDING = """
const gl=WebGL2RenderingContext.prototype;
const fence=gl.fenceSync, poll=gl.clientWaitSync, drop=gl.deleteSync;
let ticket;
window.syncCheck={polls:0,releases:0};
gl.fenceSync=function(...args) {
  const sync=fence.apply(this,args);
  if(!ticket && document.querySelector('.city-loading')?.textContent==='Preparing materials')
    ticket=sync;
  return sync;
};
gl.clientWaitSync=function(sync,flags,timeout) {
  if(sync===ticket) {
    if(flags || timeout)throw Error("Blocking GPU wait");
    syncCheck.polls++;
    return this.TIMEOUT_EXPIRED;
  }
  return poll.call(this,sync,flags,timeout);
};
gl.deleteSync=function(sync) {
  if(sync===ticket)syncCheck.releases++;
  return drop.call(this,sync);
};
"""


# Let the real driver answer the first query, then advance the clock past
# the frame budget so we can cancel between programs even on fast hardware.
PROGRAMS = """
const inspect=WebGL2RenderingContext.prototype.getProgramInfoLog;
const clock=performance.now.bind(performance);
window.programChecks=0;
WebGL2RenderingContext.prototype.getProgramInfoLog=function(...args) {
  const result=inspect.apply(this,args);
  if(document.querySelector('.city-loading')?.textContent==='Preparing materials' && ++programChecks===1)
    performance.now=()=>clock()+16;
  return result;
};
"""


def run(browser, args, mode):
    route, enter, leave = cycles["MODES"][mode]
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(240000)
    errors, downloads = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("request", lambda r: downloads.append(r.url) if r.url.endswith(".glb") else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + cycles["PROBE"] + SAMPLE
                         + (PENDING if args.shaders else PROGRAMS if args.programs else ""))
    page.goto(f"http://127.0.0.1:{args.port}{route}")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    busy = page.locator('.sim-stage canvas[aria-busy="true"]')

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    _, _, _, initial = page.evaluate("citySample()")
    if args.area:
        area = args.area
        page.wait_for_load_state("networkidle")
        before = downloads.copy()
        tap(enter)
        # The map and weather widgets have their own storage subscriptions.
        # Sample them before the first piece of the world is constructed.
        _, _, label, widgets = page.evaluate("citySample()")
        assert label == STAGES[0]
        # Abandon a real partially built world. Neither a completed scene nor
        # a failure path should be needed to release the flight companion.
        for _ in range(4096):
            _, draws, label, listeners = page.evaluate("citySample()")
            assert label and not draws, label
            if label == "Loading " + area:
                break
        else:
            raise AssertionError("Never reached " + area)
        if area != "estate":
            # Advance past the announcement into the actual work.
            _, draws, label, listeners = page.evaluate("citySample()")
            assert label == "Loading " + area and not draws, (mode,label,draws)
        assert busy.count() == 1 and listeners == widgets + int(mode != "drive"), (mode, widgets, listeners)
        tap("Back to studio" if mode == "drive" else "Back to hangar")
        _, _, label, remaining = page.evaluate("citySample()")
        assert not label and not busy.count() and remaining == initial, (label, initial, remaining)
        assert downloads == before, downloads
        print(mode, f"cancelled at {area}, no model requests or storage listener leaks", flush=True)

    tap(enter)
    retry = args.materials or args.shaders or args.programs
    if retry:
        stage = "Loading textures" if args.materials else "Preparing materials"
        for _ in range(4096):
            _, draws, label, listeners = page.evaluate("citySample()")
            assert label and not draws, (mode, label, draws)
            if label == stage:
                break
        else:
            raise AssertionError("Never reached " + stage)
        _, draws, label, _ = page.evaluate("citySample()")
        assert label == stage and not draws
        if args.programs:
            for _ in range(4096):
                if page.evaluate("programChecks"):
                    break
                _, draws, label, _ = page.evaluate("citySample()")
                assert label == stage and not draws, (draws, label)
            assert page.evaluate("programChecks") == 1
        if args.shaders:
            assert page.evaluate("syncCheck") == {"polls": 1, "releases": 0}
        tap("Back to studio" if mode == "drive" else "Back to hangar")
        _, _, label, _ = page.evaluate("citySample()")
        assert not label and not busy.count()
        assert page.get_by_role("button", name=enter, exact=True).is_visible()
        tap(enter)
        if args.shaders:
            assert page.evaluate("syncCheck") == {"polls": 1, "releases": 1}
        print(mode, "left during", stage.lower(), "and retried the resident city", flush=True)

    samples, labels = [], []
    for i in range(4096):
        ms, draws, label, _ = page.evaluate("citySample()")
        samples.append(ms)
        if args.verbose:
            print(mode, i, ms, draws, label, flush=True)
        if not label:
            assert draws > 0 and not busy.count() and not page.locator(".city-opening[open]").count()
            break
        # The loading dialog still owns input during the first render.
        if label == "Drawing the city":
            assert busy.count() and page.locator(".city-opening[open]").count()
            assert (draws > 0) == (label not in labels)
        else:
            assert draws == 0
        if not labels or labels[-1] != label:
            labels.append(label)
    else:
        raise AssertionError("City did not open")
    stages = [*STAGES[:2], "Loading parked aircraft", *STAGES[2:]] if mode=="drive" else STAGES
    expected = [STAGES[0], *STAGES[-3:]] if retry else stages
    assert labels == (["Preparing Port Alder"] if args.baseline else expected), labels
    if retry:
        _, _, _, current = page.evaluate("citySample()")
        assert current == listeners, (mode, listeners, current)
        if args.programs:
            checked = page.evaluate("programChecks")
            assert checked > 1
            print(mode, checked, "programs checked before drawing", flush=True)
        assert len(downloads) == len(set(downloads)), downloads
    tap(leave)
    page.evaluate("citySample()")
    tap(enter)
    warm, draws, label, _ = page.evaluate("citySample()")
    assert not label and not busy.count() and draws > 0
    assert page.locator(".sim-stage canvas").count() == 1
    print(mode, "frames", len(samples), "max", max(samples), "total", sum(samples), "return", warm, flush=True)
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--mode", choices=cycles["MODES"])
    cli.add_argument("--verbose", action="store_true")
    options = cli.add_mutually_exclusive_group()
    options.add_argument("--baseline", action="store_true", help="Time the former one-step loader")
    options.add_argument("--cancel", dest="area", action="store_const", const="estate", help="Leave during the first visit before retrying")
    options.add_argument("--highlands", dest="area", action="store_const", const="highlands",
                         help="Leave during Ridge Highway construction, then retry")
    options.add_argument("--parked", dest="area", action="store_const", const="parked aircraft",
                         help="Leave while building the parked Skyhawk in Drive, then retry")
    options.add_argument("--airfield", dest="area", action="store_const", const="airfield", help="Leave during runway and terrain preparation, then retry")
    options.add_argument("--downtown", dest="area", action="store_const", const="downtown",
                         help="Leave during the construction of city blocks and retry")
    options.add_argument("--transit", dest="area", action="store_const", const="transit",
                         help="Leave while building transit and streetside shops, then retry")
    options.add_argument("--roof", dest="area", action="store_const", const="roof garden",
                         help="Leave during roof garden construction and retry")
    options.add_argument("--lakeside", dest="area", action="store_const", const="lakeside", help="Leave during shoreline construction, then retry")
    options.add_argument("--vehicles", dest="area", action="store_const", const="vehicles", help="Leave while preparing the traffic models, then retry")
    options.add_argument("--shaders", action="store_true", help="Leave with shader work pending and retry")
    options.add_argument("--programs", action="store_true", help="Leave after the first shader log check and retry")
    options.add_argument("--materials", action="store_true", help="Leave after the first batch of textures")
    args = cli.parse_args()
    if args.area == "parked aircraft":
        if args.mode not in (None,"drive"):
            cli.error("--parked is only available in drive mode")
        args.mode = "drive"
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=shutil.which("chromium"),
                               args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else cycles["MODES"]:
                run(b, args, mode)
        finally:
            b.close()
