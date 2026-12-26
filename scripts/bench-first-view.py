"""Compare first city entry in two served builds using fresh Chromium processes."""
from argparse import ArgumentParser
from pathlib import Path
import runpy
import shutil
from statistics import median

from playwright.sync_api import sync_playwright

cycle = runpy.run_path(str(Path(__file__).with_name("check-city-cycle.py")))
# Drive the simulator once per native frame, including the gaps between
# callbacks. A separate real-time test taps Back while the first draw runs.
ENTRY = """
window.measureEntry=()=>new Promise((resolve,reject)=>{
  const start=performance.now();
  let first=0,peak=0,callbacks=0,busy=0,material=0;
  let uploadPeak=0,materialFrames=0,materialPeak=0,drawPeak=0;
  let previous="";
  const step=now=>{
    if(++callbacks>4096)return reject(Error('City did not open'));
    const batch=frames;
    frames=new Map();
    const before=performance.now();
    batch.forEach(fn=>fn(now));
    const elapsed=performance.now()-before;
    const label=document.querySelector('.city-loading')?.textContent;
    if(!first && ['Preparing materials','Loading textures','Drawing the city'].includes(label))first=before;
    if(first) {
      peak=Math.max(peak,elapsed);
      busy+=elapsed;
      if(label==='Loading textures')material++;
      if(previous==='Preparing materials') {
        materialFrames++;
        materialPeak=Math.max(materialPeak,elapsed);
      }
      if(previous==='Loading textures' && label===previous)uploadPeak=Math.max(uploadPeak,elapsed);
      if(label==='Drawing the city')drawPeak=Math.max(drawPeak,elapsed);
    }
    previous=label;
    if(label)return raf(step);
    const duration=performance.now();
    if(!first || callbacks<3)return reject(Error("No initial render"));
    resolve({elapsed:Math.round(duration-start),view:Math.round(duration-first),
      busy:Math.round(busy),peak:Math.round(peak),uploads:material,callbacks,
      materialFrames,materialPeak:Math.round(materialPeak),
      uploadPeak:Math.round(uploadPeak),drawPeak:Math.round(drawPeak)});
  };
  raf(step);
});
"""


def run(pw, mode, port, render):
    route, enter, _ = cycle["MODES"][mode]
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
    try:
        page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                                has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(240000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.add_init_script(cycle["layout"]["DRIVER"] + ("" if render else cycle["PROBE"]) + ENTRY)
        page.goto(f"http://127.0.0.1:{port}{route}")
        page.locator(".sim-stage canvas").wait_for()
        page.evaluate("document.fonts.ready")
        page.evaluate("stepFrame()")
        page.get_by_role("button", name=enter, exact=True).tap()
        result = page.evaluate("measureEntry()")
        page.close()
        assert not errors, errors[:5]
        return result
    finally:
        browser.close()


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--compare", type=int, help="Port serving the previous build")
    cli.add_argument("--runs", type=int, default=3)
    cli.add_argument("--mode", choices=cycle["MODES"], default="jet")
    cli.add_argument("--render", action="store_true", help="Also rasterize the WebGL draws")
    args = cli.parse_args()
    if args.runs < 1:
        cli.error("Need at least one run")
    samples = {port: [] for port in [args.compare, args.port] if port is not None}
    with sync_playwright() as pw:
        for pair in range(args.runs):
            for port in reversed(samples) if pair % 2 else samples:
                row = run(pw, args.mode, port, args.render)
                samples[port].append(row)
                print(args.mode, port, row, flush=True)
    for port, results in samples.items():
        print("Median", port, {key: median(row[key] for row in results) for key in results[0]})


if __name__ == "__main__":
    main()
