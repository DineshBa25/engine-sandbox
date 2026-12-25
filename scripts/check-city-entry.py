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


OVERLAPS = """e=>{
  const box=e.getBoundingClientRect();
  const collisions=[];
  const selectors='button,input,select,[role=slider],.flight-stick,.road-stick';
  for(const item of e.closest('.sim-stage').querySelectorAll(selectors)){
    const r=item.getBoundingClientRect();
    if(!r.width || !r.height || getComputedStyle(item).visibility==='hidden')continue;
    const x=Math.min(r.right,box.right)-Math.max(r.left,box.left);
    const y=Math.min(r.bottom,box.bottom)-Math.max(r.top,box.top);
    if(x>1 && y>1)collisions.push([item.ariaLabel||item.textContent||item.className,Math.ceil(x),Math.ceil(y)]);
  }
  return collisions;
}"""


def check(browser, mode, port, directory, large=None):
    route, enter, leave = cycles["MODES"][mode]
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + (FAULT if large is None else cycles["PROBE"]))
    if large:
        page.add_init_script("""
          localStorage.setItem('sim.flight-controls.v1',JSON.stringify({large:true,swap:true}));
          localStorage.setItem('sim.road-controls.v1',JSON.stringify({large:true,leftHanded:true}));
        """)
    page.goto(f"http://127.0.0.1:{port}{route}")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")
    message = page.locator(".city-loading[role=status]")
    busy = page.locator('.sim-stage canvas[aria-busy="true"]')

    def click(label):
        page.get_by_role("button", name=label, exact=True).evaluate("e=>e.click()")
        page.evaluate("settle()")

    def begin():
        click(enter)
        page.evaluate("renderFrame()")
        assert message.is_visible() and busy.count() == 1
        assert "Port Alder" in message.inner_text()

    def advance():
        for _ in range(64):
            page.evaluate("renderFrame()")
            if message.inner_text().endswith("Downtown"):
                return
        raise AssertionError("Downtown loading step missing")

    def fits(w, h):
        box = message.bounding_box()
        assert box and box["x"] > 0 and box["x"] + box["width"] < w
        assert box["y"] > 0 and box["y"] + box["height"] < h
        overlaps = message.evaluate(OVERLAPS)
        assert not overlaps, (mode, w, h, large, overlaps)

    sizes = [(320, 480), (400, 320)] + layout["VIEWS"]
    if large is not None:
        # Hold the first frame while checking resize breakpoints without drawing.
        page.evaluate("renderFrame()")
        begin()
        assert bool(page.locator('[data-large="true"]').count()) == large
        sizes += [(360, 510), (412, 320), (480, 320), (500, 320), (500, 340),
                  (640, 360), (740, 375), (820, 1180)]
        for phase in ("Preparing", "Downtown"):
            if phase == "Downtown":
                advance()
            for w, h in sizes:
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate("settle()")
                fits(w, h)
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
        page.screenshot(path=directory / f"{mode}-preparing-{w}x{h}.png")
        if (w, h) in [(400, 320), (390, 844)]:
            advance()
            fits(w, h)
            page.screenshot(path=directory / f"{mode}-downtown-{w}x{h}.png")
        click(leave)
        page.evaluate("renderFrame()")
        assert not message.count() and not busy.count()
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
    click(leave)
    page.evaluate("renderFrame()")
    assert not message.count() and not busy.count()
    page.close()
    assert not errors, errors
    print(mode, "failure, reload and new entry passed", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--mode", choices=cycles["MODES"])
    parser.add_argument("--sweep", action="store_true", help="Only measure standard and swapped large controls at 16 sizes")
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
