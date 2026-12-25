"""Check Port Alder progress, cancellation and recovery from construction failure."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

cycles = runpy.run_path(str(Path(__file__).with_name("check-city-cycle.py")))
layout = cycles["layout"]

# Fail exactly one texture allocation during the first build after the prompt.
# Leave WebGL, the simulator loop, subsequent allocations and saved settings intact.
FAULT = """
const context=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(kind,...args) {
  if(kind==="2d" && window.failNextTexture && document.querySelector(".city-loading")) {
    window.failNextTexture=false;
    throw new Error("Test texture allocation failure");
  }
  return context.call(this,kind,...args);
};
"""


CHECK_DIALOG = """dialog=>{
  const rect=dialog.getBoundingClientRect();
  const failures=[];
  if(!dialog.matches(':modal') || rect.left || rect.top || rect.width!==innerWidth ||
      rect.height!==innerHeight || dialog.scrollHeight>dialog.clientHeight ||
      dialog.scrollWidth>dialog.clientWidth) failures.push("viewport");
  const back=dialog.querySelector("button");
  if(back.getBoundingClientRect().height<44) failures.push("back button");
  const root=getComputedStyle(document.documentElement);
  const inset=edge=>parseFloat(root.getPropertyValue('--safe-'+edge))||0;
  let bottom=inset('top');
  for(const item of [back,dialog.querySelector("h1"),dialog.querySelector("[role=status]")]){
    const b=item.getBoundingClientRect();
    const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
    if(b.top<bottom || b.left<inset('left') || b.bottom>innerHeight-inset('bottom') ||
       b.right>innerWidth-inset('right') || !item.contains(hit)) failures.push(item.outerHTML);
    bottom=b.bottom;
  }
  for(const point of [[.04,.86],[.96,.86],[.5,.5]]) {
    if(!dialog.contains(document.elementFromPoint(innerWidth*point[0],innerHeight*point[1])))
      failures.push("input reached the underlying simulator");
  }
  return failures;
}"""


def check(browser, mode, port, directory, large=None):
    route, enter, _ = cycles["MODES"][mode]
    leave = "Back to studio" if mode == "drive" else "Back to hangar"
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(180000)
    errors, photos = [], []
    page.on("request", lambda r: photos.append(r.url) if "port-alder-" in r.url else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + (layout["FULL_PANEL"] if large else "") +
                         (FAULT if large is None else cycles["PROBE"]))
    if large:
        page.add_init_script("""
          localStorage.setItem('sim.flight-controls.v1',JSON.stringify({large:true,swap:true}));
          localStorage.setItem('sim.road-controls.v1',JSON.stringify({large:true,leftHanded:true}));
        """)
    page.goto(f"http://127.0.0.1:{port}{route}")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")
    assert not photos, photos
    panel = page.get_by_role("dialog", name="Port Alder", exact=True)
    message = page.locator(".city-loading[role=status]")
    busy = page.locator('.sim-stage canvas[aria-busy="true"]')

    def click(label):
        page.get_by_role("button", name=label, exact=True).evaluate("e=>e.click()")
        page.evaluate("settle()")

    def begin():
        click(enter)
        page.evaluate("renderFrame()")
        assert message.is_visible() and busy.count() == 1
        assert panel.is_visible() and message.inner_text() == "Preparing the city"
        assert panel.get_by_role("button", name=leave).evaluate("e=>e===document.activeElement")

    def advance():
        for _ in range(64):
            page.evaluate("renderFrame()")
            if message.inner_text() == "Loading downtown":
                return
        raise AssertionError("Downtown loading step missing")

    def fits(w, h):
        errors = panel.evaluate(CHECK_DIALOG)
        assert not errors, (mode, w, h, large, errors)

    def cancel(escape=False):
        if escape:
            page.keyboard.press("Escape")
        else:
            panel.get_by_role("button", name=leave).tap()
        page.evaluate("settle()")
        page.evaluate("renderFrame()")
        assert not panel.count() and not message.count() and not busy.count()
        assert page.get_by_role("button", name=enter, exact=True).is_visible()

    sizes = [(320, 480), (400, 320)] + layout["VIEWS"]
    if large is not None:
        # Hold the first frame while checking resize breakpoints without drawing.
        page.evaluate("renderFrame()")
        begin()
        if large:
            page.add_style_tag(content=":root{--safe-left:38px;--safe-right:18px;--safe-top:27px;--safe-bottom:21px}")
        sizes += [(360, 510), (412, 320), (480, 320), (500, 320), (500, 340),
                  (640, 360), (740, 375), (820, 1180)]
        for phase in ("Preparing", "Downtown"):
            if phase == "Downtown":
                advance()
            for w, h in sizes:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                fits(w, h)
        cancel(escape=True)
        assert photos
        page.close()
        assert not errors, errors
        print(mode, "large" if large else "standard", len(sizes), "layouts passed at both phases", flush=True)
        return

    for w, h in sizes:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        page.evaluate("renderFrame()")
        begin()
        fits(w, h)
        page.wait_for_load_state("networkidle")
        assert photos and page.evaluate("getComputedStyle(document.querySelector('.city-opening')).backgroundImage.includes('port-alder-')")
        page.screenshot(path=directory / f"{mode}-preparing-{w}x{h}.png")
        if (w, h) in [(400, 320), (390, 844)]:
            advance()
            fits(w, h)
            page.screenshot(path=directory / f"{mode}-downtown-{w}x{h}.png")
        cancel(escape=w in (320, 768))
        print(mode, w, h, "first frame and cancellation passed", flush=True)

    page.set_viewport_size({"width": 320, "height": 568})
    page.evaluate("settle()")
    begin()
    page.evaluate("window.failNextTexture=true")
    for _ in range(32):
        page.evaluate("renderFrame()")
        if not page.evaluate("window.failNextTexture"):
            break
    assert not page.evaluate("window.failNextTexture")
    recovery = page.get_by_role("dialog", name="Port Alder couldn't open")
    recovery.wait_for()
    assert not message.count() and not busy.count()
    page.screenshot(path=directory / f"{mode}-recovery-320x568.png")
    with page.expect_navigation():
        recovery.get_by_role("button", name="Reload simulator").evaluate("e=>e.click()")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("renderFrame()")
    assert not recovery.count() and page.locator(".sim-stage canvas").count() == 1
    begin()
    cancel()
    page.close()
    assert not errors, errors
    print(mode, "failure, reload and new entry passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=cycles["MODES"])
    parser.add_argument("--sweep", action="store_true", help="Measure default and expanded layouts with safe areas at 16 sizes")
    parser.add_argument("--output", type=Path, default=Path(".cache/entry-layout"))
    args = parser.parse_args()
    if not args.sweep:
        args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else cycles["MODES"]:
                for large in [False, True] if args.sweep else [None]:
                    check(browser, mode, args.port, args.output, large)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
