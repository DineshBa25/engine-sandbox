"""Watch every normal animation frame through a change between driving and walking."""
import argparse
import shutil

from playwright.sync_api import sync_playwright

# Track final WebGL operations with normal RAF scheduling and rasterization.
# A drawing-buffer write after the final draw clears that frame before paint.
PROBE = """
window.presentations=[];
let serial=0, last="";
function tick() {
  if(last) presentations.push([serial,last]);
  ++serial;
  last="";
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
for(const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){
  const draw=WebGL2RenderingContext.prototype[name];
  WebGL2RenderingContext.prototype[name]=function(...args){
    last="draw";
    if (!window.commandsOnly) return draw.apply(this,args);
  };
}
for(const key of ["width","height"]) {
  const prototype=HTMLCanvasElement.prototype;
  const original=Object.getOwnPropertyDescriptor(prototype,key);
  Object.defineProperty(prototype,key,{...original,set(value){
    original.set.call(this,value);
    if(this.closest(".converter-stage"))last="resize";
  }});
}
window.afterPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
"""


def check(browser, args):
    page = browser.new_page(viewport={"width":400,"height":320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(PROBE + ("window.commandsOnly=true;" if args.commands_only else ""))
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.locator(".city-loading").wait_for(state="detached")
    page.evaluate("afterPaint()")
    print("City ready", flush=True)
    action = page.locator(".street-actions > button").first
    results = []
    for destination in [".walk-pad", ".road-wheel"]:
        page.evaluate("presentations.length=0")
        action.evaluate("button=>button.click()")
        page.locator(destination).wait_for()
        page.evaluate("afterPaint()")
        frames = page.evaluate("presentations")
        clears = [i for i, op in frames if op == "resize"]
        print(destination, len(frames), "frames, cleared at", clears, flush=True)
        assert frames and frames[-1][1] == "draw"
        results.extend(clears)
    assert bool(results) == args.baseline, results
    assert not errors, errors[:5]
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--commands-only", action="store_true", help="Observe draw submissions without rasterization")
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
