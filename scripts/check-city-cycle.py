"""Measure JS retained after repeated visits to Port Alder on a local production build."""
import argparse
import json
from pathlib import Path
import runpy
import shutil
from statistics import median
from time import perf_counter

from playwright.sync_api import sync_playwright

layout = runpy.run_path(str(Path(__file__).with_name("check-layout.py")))
MODES = {
    "drive": ("/", "Drive", "Explore"),
    "skyhawk": ("/aircraft.html", "Runway", "Hangar"),
    "jet": ("/jet.html", "Fly manually", "Hangar"),
}
# Keep the production update, culling and material selection paths. Count draw
# submissions without rasterizing them. The timings exclude display and GPU time.
PROBE = """
let submitted=0;
window.readSubmissions=()=>submitted;
window.resetSubmissions=()=>{submitted=0};
for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
  WebGL2RenderingContext.prototype[key]=()=>submitted++;
window.sample=()=>new Promise(resolve=>raf(now=>{
  const batch=frames;
  frames=new Map();
  submitted=0;
  const start=performance.now();
  batch.forEach(fn=>fn(now));
  resolve([performance.now()-start,submitted]);
}));
"""


def run(browser, mode, port, cycles, capture):
    route, enter, leave = MODES[mode]
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(240000)
    session = page.context.new_cdp_session(page)
    errors = []
    urls = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("request", lambda r: urls.append(r.url) if r.url.endswith(".glb") else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + ("" if capture else PROBE))
    if not capture and mode=="drive":
        page.add_init_script("""window.addEventListener('engine:drivetrain',e=>{
          const car=e.detail;
          window.parkedStudio=!car.running && !car.vehicleSpeed && !car.engineRpm;
        });""")
    page.goto(f"http://127.0.0.1:{port}{route}")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")

    def click(label):
        page.get_by_role("button", name=label, exact=True).evaluate("e=>e.click()")
        page.evaluate("settle()")

    def record(state, visit, start):
        page.evaluate("resetSubmissions()")
        opening = page.evaluate("stepFrame()")
        assert opening == (state == "city" and visit == 1), (state, visit, opening)
        assert not page.locator(".city-loading").count()
        load = round((perf_counter() - start) * 1000)
        page.wait_for_load_state("networkidle")
        page.evaluate("stepFrame()")
        entry_draws = page.evaluate("readSubmissions()")
        session.send("HeapProfiler.collectGarbage")
        memory = session.send("Runtime.getHeapUsage")
        counts = session.send("Memory.getDOMCounters")
        frames = [page.evaluate("sample()") for _ in range(14)]
        elapsed, draws = zip(*frames[3:])
        line = dict(mode=mode, visit=visit, state=state, entry_ms=load,
                    heap_MB=round(memory["usedSize"] / 1e6, 2),
                    backing_MB=round(memory["backingStorageSize"] / 1e6, 2),
                    canvases=page.locator(".sim-stage canvas").count(),
                    nodes=counts["nodes"], listeners=counts["jsEventListeners"],
                    glb_requests=len(urls), median_callbacks_ms=round(median(elapsed), 2),
                    entry_draws=entry_draws, median_draws=median(draws))
        print(json.dumps(line), flush=True)
        assert line["canvases"] == 1 and entry_draws > 0, line
        # The stationary studio reuses its initial frame when the engine is off.
        parked = mode=="drive" and state=="studio" and page.evaluate("window.parkedStudio")
        assert (median(draws)==0 if parked else median(draws)>0), line
        if visit:
            assert urls and len(urls) == len(set(urls)), urls

    if capture:
        # Exercise a real round trip, then render the studio and the restored city.
        click(enter)
        page.evaluate("stepFrame()")
        for label, state in [(leave, "studio"), (enter, "return")]:
            click(label)
            page.evaluate("stepFrame()")
            page.wait_for_load_state("networkidle")
            for w, h in layout["VIEWS"]:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                page.evaluate("stepFrame()")
                assert page.locator(".sim-stage canvas").count() == 1
                page.screenshot(path=capture / f"{mode}-{state}-{w}x{h}.png")
                print(mode, state, w, h, flush=True)
        page.close()
        assert not errors, errors
        return

    for visit in range(cycles + 1):
        if visit:
            start = perf_counter()
            click(enter)
            record("city", visit, start)
        start = perf_counter()
        if visit:
            click(leave)
        # The Skyhawk intentionally stops drawing when parked with its engine off.
        if mode == "skyhawk" and page.get_by_role("button", name="Start engine", exact=True).count():
            click("Start engine")
        record("studio", visit, start)
    page.close()
    assert not errors, errors


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=MODES)
    parser.add_argument("--cycles", type=int, default=3)
    parser.add_argument("--capture", type=Path, help="Render the studio and return trip with full WebGL instead")
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else MODES:
                run(browser, mode, args.port, args.cycles, args.capture)
        finally:
            browser.close()
