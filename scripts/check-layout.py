"""Measure compact controls and save full WebGL frames from a local production build."""
import argparse
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

VIEWS = [(320, 568), (568, 320), (844, 390), (390, 844), (768, 1024), (1366, 768)]
TABLETS = [(711, 860), (940, 740), (961, 760), (1024, 768), (1180, 790)]
SCENES = {
    "skyhawk": ("/aircraft.html", ".flight-deck"),
    "jet": ("/jet.html", ".hands"),
    "drive": ("/?city", ".road-actions"),
}

# Keep actual GPU draw calls. Stepping the animation queue lets software WebGL
# produce frames on demand and holds the same controller state through resizes.
# Full instrument-panel regressions explicitly select the saved expanded mode.
# Default visibility and touch behavior are covered by check-flight-view.
ROAD_PANEL = """localStorage.setItem('sim.road-panel.v1','full');"""
FULL_PANEL = ROAD_PANEL + """localStorage.setItem('sim.flight-panel.v1','full');"""
DRIVER = """
const pad = {axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false})),
             connected:true,index:0,mapping:"standard"};
Object.defineProperty(navigator,"getGamepads",{value:()=>[pad]});
const raf=window.requestAnimationFrame.bind(window);
let next=0, frames=new Map();
window.requestAnimationFrame=fn=>{frames.set(++next,fn);return next};
window.cancelAnimationFrame=id=>frames.delete(id);
window.settle=()=>new Promise(resolve=>raf(()=>raf(resolve)));
window.renderFrame=()=>new Promise(resolve=>raf(now=>{
  window.lastRenderTime=now;
  const batch=frames;
  frames=new Map();
  batch.forEach(fn=>fn(now));
  raf(()=>raf(resolve));
}));
// Port Alder construction spans multiple frames on the first visit. Stop
// exactly at the first playable frame, even when the controlled clock is slow.
window.stepFrame=async()=>{
  await renderFrame();
  const opening=!!document.querySelector('.city-loading');
  for(let n=0;document.querySelector('.city-loading');n++){
    if(n>=4096)throw Error("City entry did not complete");
    await renderFrame();
  }
  return opening;
};
"""

METRICS = """panel=>{
  const errors=[];
  for (const e of panel.querySelectorAll("button,input")) {
    const b=e.getBoundingClientRect();
    if (!b.width || !b.height) continue;
    const center=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    if (b.x< -1 || b.y< -1 || b.right>innerWidth+1 || b.bottom>innerHeight+1 || !e.contains(center))
      errors.push(e.ariaLabel||e.textContent);
  }
  const toggle=panel.querySelector(".use-touch").getBoundingClientRect();
  if (Math.min(toggle.width,toggle.height)<44) errors.push("small takeover target");
  if (document.documentElement.scrollWidth>innerWidth+1) errors.push("horizontal scroll");
  return {height:panel.getBoundingClientRect().height,errors};
}"""


def show_panel_cameras(page):
    toggle = page.locator(".sim-tools .panel-views")
    if toggle.is_visible() and toggle.get_attribute("aria-expanded") == "false":
        toggle.tap()
        page.evaluate("settle()")
        assert page.locator(".sim-cameras").is_visible()


def check(browser, mode, port, directory):
    route, selector = SCENES[mode]
    sizes = VIEWS + TABLETS if mode == "skyhawk" else VIEWS
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, device_scale_factor=1)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(DRIVER + FULL_PANEL)

    def click(name):
        page.get_by_role("button", name=name, exact=True).evaluate("el=>el.click()")

    def resize(width, height):
        page.set_viewport_size({"width": width, "height": height})
        page.evaluate("settle()")

    page.goto(f"http://127.0.0.1:{port}{route}", timeout=240000)
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")
    if mode == "jet":
        click("Fly manually")
    page.evaluate("stepFrame()")
    panel = page.locator(selector)
    click("Driving controls" if mode == "drive" else "Flight control settings")
    click("Connect gamepad")
    checkbox = page.get_by_role("checkbox", name="Hide touch pads with gamepad")
    checkbox.evaluate("el=>el.click()")
    assert checkbox.is_checked()
    click("Done")
    page.evaluate("settle()")

    # While centering, the normal touch pads must still work. Do not advance
    # the simulation until this reference layout is measured at every width.
    normal = {}
    for w, h in sizes:
        resize(w, h)
        assert page.locator(".flight-stick,.road-wheel").is_visible()
        normal[w] = panel.evaluate("el=>el.getBoundingClientRect().height")
    page.evaluate("stepFrame()")
    page.locator(".use-touch").wait_for(state="visible")
    for w, h in sizes:
        resize(w, h)
        page.evaluate("stepFrame()")
        assert not page.locator(".flight-stick,.road-wheel").is_visible()
        assert not page.locator(".flight-pedals,.road-pedals").is_visible()
        metrics = panel.evaluate(METRICS)
        compact = metrics["height"]
        print(f"{mode} {w}x{h}  {normal[w]:.1f} -> {compact:.1f} px", flush=True)
        page.screenshot(path=directory / f"{mode}-{w}.png")
        if compact > normal[w] + 1:
            errors.append(f"{mode} {w} compact panel got taller")
        errors.extend(f"{mode} {w} {issue}" for issue in metrics["errors"])
    click("Use touch controls")
    page.evaluate("settle()")
    assert page.locator(".flight-stick,.road-wheel").is_visible()
    assert page.locator(".flight-pedals,.road-pedals").is_visible()
    page.close()
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=SCENES)
    parser.add_argument("--output", type=Path, default=Path(".cache/layout"))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else SCENES:
                check(browser, mode, args.port, args.output)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
