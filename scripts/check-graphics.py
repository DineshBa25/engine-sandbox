"""Run with Python Playwright and Chromium after npm run build. Uses only the local build."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
from threading import Thread

from playwright.sync_api import sync_playwright

# Schedule identical poses on either side of a graphics reset, including on software GPUs.
DRIVER = """
const original = HTMLCanvasElement.prototype.getContext;
window.denyGL = true;
HTMLCanvasElement.prototype.getContext = function(kind,...args) {
  if (kind.startsWith("webgl") && window.denyGL) return null;
  const ctx = original.call(this,kind,...args);
  if (kind === "webgl2" && ctx) window.gl = ctx;
  return ctx;
};
let id=0, jobs=new Map(), raf=window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = job=>{jobs.set(++id,job);return id};
window.cancelAnimationFrame = id=>jobs.delete(id);
window.stepFrame = ()=>new Promise(resolve=>raf(now=>{
  const ready=jobs;
  jobs=new Map();
  ready.forEach(fn=>fn(now));
  raf(()=>raf(resolve));
}));
window.readouts=0;
window.addEventListener("engine:drivetrain",()=>window.readouts++);
"""


class LocalBuild(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(browser, base, name, path, output):
    # Resolve half-pixel SVG gauge edges consistently when the browser
    # repaints the whole page after the recovery dialog closes.
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, device_scale_factor=2, reduced_motion="reduce")
    page.set_default_timeout(120000)
    failures = []
    page.on("pageerror", lambda exc: failures.append(str(exc)))
    page.on("response", lambda r: failures.append(r.url) if r.status >= 400 else None)
    page.add_init_script(DRIVER)
    page.goto(base + path, wait_until="load")
    notice = page.get_by_role("dialog", name="3D graphics unavailable")
    notice.wait_for()
    page.evaluate("document.fonts.ready")
    page.screenshot(path=output / f"{name}-unavailable.png")
    page.evaluate("window.denyGL = false")
    notice.get_by_role("button", name="Try again").evaluate("el=>el.click()")
    page.wait_for_function("window.gl && gl.canvas.isConnected", polling=100)
    if name == "fleet":
        page.wait_for_selector("footer dd")
    page.evaluate("stepFrame()")
    page.evaluate("stepFrame()")
    before = page.screenshot(path=output / f"{name}-before.png")
    page.evaluate("""window.loss = gl.getExtension('WEBGL_lose_context'); loss.loseContext()""")
    restoring = page.get_by_role("dialog", name="Restoring the 3D view")
    restoring.wait_for()
    reads = page.evaluate("readouts")
    page.evaluate("stepFrame()")
    assert reads == page.evaluate("readouts"), "Drivetrain advanced during context loss"
    page.evaluate("loss.restoreContext()")
    restoring.wait_for(state="detached")
    page.evaluate("stepFrame()")
    page.evaluate("stepFrame()")
    assert page.evaluate("!gl.isContextLost() && gl.canvas.isConnected")
    if name == "vehicle":
        assert page.evaluate("readouts") > reads > 0
    after = page.screenshot(path=output / f"{name}-after.png")
    # The parked vehicle and unpowered Skyhawk must recover even with no user input.
    if name in ("vehicle", "aircraft"):
        assert before == after, f"{name} changed after restoration. Inspect the two screenshots."
    assert not failures, failures
    print(name, "startup retry, pause and restore passed", flush=True)
    page.close()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--site", type=Path, default=Path("dist"))
    cli.add_argument("--output", type=Path, default=Path(".cache/graphics"))
    options = cli.parse_args()
    if not (options.site / "index.html").is_file():
        cli.error("Build the site first with npm run build")
    options.output.mkdir(parents=True, exist_ok=True)
    handler = partial(LocalBuild, directory=str(options.site.resolve()))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for name, path in (("vehicle", "/"), ("aircraft", "/aircraft.html"),
                               ("jet", "/jet.html"), ("fleet", "/fleet.html")):
                verify(browser, f"http://127.0.0.1:{server.server_port}", name, path, options.output)
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
