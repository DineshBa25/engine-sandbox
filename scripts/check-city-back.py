"""Tap the visible Back control during first-frame WebGL work in real time."""
import argparse
import asyncio
from pathlib import Path
import runpy
import shutil

from playwright.async_api import async_playwright

cycle = runpy.run_path(str(Path(__file__).with_name("check-city-cycle.py")))
# Leave the animation loop and input dispatch on native time. Signal the test
# at the first clear so Chromium receives the tap while the page is still busy.
PROBE = """
window.probe = { events: [] };
for (const type of ["pointerdown","pointerup","click"]) {
  window.addEventListener(type, e=>{
    if (!probe.started || !e.isTrusted) return;
    const button=e.target.closest("button");
    probe.events.push({type, at:e.timeStamp, delivered:performance.now(),
                       back:!!button?.closest(".city-opening")});
  }, true);
}
const clear=WebGL2RenderingContext.prototype.clear;
WebGL2RenderingContext.prototype.clear=function(...args){
  if(probe.armed && !probe.started && this.canvas.closest(".sim-stage")) {
    probe.started=performance.now();
    window.drawing();
    queueMicrotask(()=>probe.ended=performance.now());
  }
  return clear.apply(this,args);
};
"""


async def check(browser, args, mode):
    route, enter, _ = cycle["MODES"][mode]
    page = await browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                                  is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(180000)
    # Attach before loading so debugger setup cannot delay the held press.
    cdp = await page.context.new_cdp_session(page) if args.hold else None
    started = asyncio.Event()
    await page.expose_function("drawing", started.set)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    await page.add_init_script(("" if args.render else cycle["PROBE"]) + PROBE)
    await page.goto(f"http://127.0.0.1:{args.port}{route}")
    await page.locator(".sim-stage canvas").wait_for()
    await page.evaluate("document.fonts.ready")
    begin = page.get_by_role("button", name=enter, exact=True)
    await begin.tap()
    back = page.locator("dialog.city-opening[open] button")
    await back.wait_for()
    # This point also overlaps the simulator menu underneath the preview.
    assert await back.evaluate("""b=>{
      probe.armed=true;
      return b.contains(document.elementFromPoint(32,32));
    }""")
    await asyncio.wait_for(started.wait(), timeout=180)
    if cdp:
        await cdp.send("Input.dispatchTouchEvent", {
            "type": "touchStart", "touchPoints": [{"x": 32, "y": 32}]})
        await page.evaluate("""async()=>{
          for(let i=0;i<4;i++) await new Promise(requestAnimationFrame);
        }""")
        assert await back.is_visible(), ("Back disappeared while pressed", await page.evaluate("probe"))
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    else:
        await page.touchscreen.tap(32, 32)
    data = await page.evaluate("probe")
    events = data["events"]
    print(mode, "first draw", round(data["ended"] - data["started"]), "ms", events, flush=True)
    assert events and data["started"] <= events[0]["at"] < data["ended"], "Tap missed the first draw"
    assert [e["type"] for e in events] == ["pointerdown", "pointerup", "click"] and all(
        e["back"] for e in events), "Touch escaped the visible Back button"
    await begin.wait_for()
    await back.wait_for(state="detached")
    assert not await page.locator('.city-loading, .sim-stage canvas[aria-busy="true"]').count()
    await page.close()
    assert not errors, errors[:5]


async def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--mode", choices=cycle["MODES"])
    cli.add_argument("--render", action="store_true", help="Also rasterize the WebGL draws")
    cli.add_argument("--hold", action="store_true", help="Keep the finger down for four more frames")
    args = cli.parse_args()
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=shutil.which("chromium"),
                                            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else cycle["MODES"]:
                await check(browser, args, mode)
        finally:
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
