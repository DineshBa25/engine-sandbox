"""Render the road map, measure its SVG and check controls after scrolling."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

layout = runpy.run_path(str(Path(__file__).with_name("check-layout.py")))

# Check actual hit targets. The first layout had a visible map panel with
# every road and marker squeezed into one 18 px toolbar icon.
MEASURE = """(panel,chartVisible)=>{
  const errors=[];
  const chart=panel.querySelector("svg.city-chart");
  const box=panel.getBoundingClientRect();
  const hit=e=>{
    const b=e.getBoundingClientRect();
    const target=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    if (!b.width || b.left<box.left-1 || b.right>box.right+1 || !e.contains(target))
      errors.push(e.ariaLabel||e.textContent.trim().slice(0,24));
  };
  panel.querySelectorAll(".city-head button").forEach(hit);
  if(panel.scrollWidth>panel.clientWidth+1 || box.right>innerWidth+1 || box.bottom>innerHeight+1)
    errors.push("overflow");
  if (!chartVisible) return {errors};
  const r=chart.getBoundingClientRect();
  const visible=Math.min(r.bottom,box.bottom)-Math.max(r.top,box.top);
  if (r.width<225 || r.height<135 || visible<130 || getComputedStyle(chart).stroke!=="none")
    errors.push("chart size or inherited icon style");
  return {size:[Math.round(r.width), Math.round(r.height)],errors};
}"""


def check(browser, port, folder):
    page = browser.new_page(viewport={"width": 320, "height": 568}, is_mobile=True,
                            has_touch=True, device_scale_factor=1)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.add_init_script(layout["DRIVER"])
    page.goto(f"http://127.0.0.1:{port}/?city")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    panel = page.locator(".city-map")
    page.get_by_role("button", name="Open city map", exact=True).evaluate("e=>e.click()")
    page.evaluate("settle()")
    folder.mkdir(exist_ok=True, parents=True)
    for w, h in layout["VIEWS"] + [(540, 320), (760, 360)]:
        page.set_viewport_size({"width": w, "height": h})
        panel.evaluate("e=>e.scrollTop=0")
        page.evaluate("settle()")
        page.evaluate("stepFrame()")
        state = panel.evaluate(MEASURE, True)
        page.screenshot(path=folder / f"chart-{w}.png")
        if state["errors"]:
            errors.append((w, state["errors"]))
        # Bring a real destination into view, then look for any obscured controls.
        for i, element in enumerate([panel.locator(".map-stop").first, panel.locator(".map-stop").last]):
            element.evaluate("e=>e.scrollIntoView({block:'center'})")
            page.evaluate("settle()")
            info = panel.evaluate(MEASURE, False)
            if not element.evaluate("""e=>{
                 const b=e.getBoundingClientRect();
                 return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
               }"""):
                info["errors"].append("destination")
            if info["errors"]:
                errors.append((w, i, info["errors"]))
            if i == 0:
                page.screenshot(path=folder / f"places-{w}.png")
        print(w, h, state["size"], [e for e in errors if e[0] == w], flush=True)
    page.close()
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--out", type=Path, default=Path(".cache/map-layout"))
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args.port, args.out)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
