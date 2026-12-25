"""Time individual city construction steps with real canvas textures and no WebGL uploads."""
import argparse
from pathlib import Path
import shutil
from statistics import median
import subprocess

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = """
import {Group} from "three";
import {buildCity} from "./src/city/world";

// Model downloads and the live renderer are measured by check-city-progress.py.
window.fetch=()=>new Promise(()=>{});
window.measure=()=>{
  let seed=421;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const city=buildCity("plane",new Group()), samples=[];
  let area="Airfield";
  for (;;) {
    const start=performance.now();
    const step=city.next();
    samples.push([performance.now()-start,area]);
    if(step.done) {
      step.value.dispose();
      return samples;
    }
    // A label announces the work that follows it.
    if(step.value)area=step.value;
  }
};
"""


def bundle(root):
    return subprocess.run([root / "node_modules/.bin/esbuild", "--bundle", "--minify", "--format=esm"],
                          cwd=root, input=FIXTURE, check=True, text=True, stdout=subprocess.PIPE).stdout


def sample(pw, code):
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=["--disable-dev-shm-usage"])
    try:
        page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True, is_mobile=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("http://localhost/**", lambda r: r.fulfill(content_type="text/html", body="<html></html>"))
        page.goto("http://localhost/")
        page.add_script_tag(content=code, type="module")
        page.wait_for_function("!!window.measure")
        steps = page.evaluate("measure()")
        assert not errors, errors[:5]
        data = {}
        for ms, area in steps:
            data[area] = max(data.get(area, 0), ms)
        assert "Downtown" in data and "Estate" in data and "Lighting" in data
        return dict(data, longest=max(data.values()), total=sum(ms for ms, _ in steps),
                    over200=sum(ms > 200 for ms, _ in steps), steps=len(steps))
    finally:
        browser.close()


def report(label, stats):
    print(label, {k: round(v, 1) for k, v in stats.items()}, flush=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--compare", type=Path, help="Another checkout with dependencies installed")
    cli.add_argument("--runs", type=int, default=3)
    args = cli.parse_args()
    if args.runs < 1:
        cli.error("Use at least one run")
    builds = {"before": bundle(args.compare.resolve())} if args.compare else {}
    builds["current"] = bundle(ROOT)
    records = {name: [] for name in builds}
    print("Maximum milliseconds per area, longest step, total step time and counts", flush=True)
    with sync_playwright() as pw:
        for i in range(args.runs):
            for name in reversed(builds) if i % 2 else builds:
                result = sample(pw, builds[name])
                report(name, result)
                records[name].append(result)
    for name, rows in records.items():
        report("Median " + name, {k: median(row[k] for row in rows) for k in rows[0]})
