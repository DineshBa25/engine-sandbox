"""Check player-visible progress, cancellation and recovery during a real city code request."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

entry = runpy.run_path(str(Path(__file__).with_name("check-city-entry.py")))
quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
modes = entry["cycles"]["MODES"]
sizes = [(400, 320), (320, 480)] + entry["layout"]["VIEWS"]


def run(browser, args, mode, fault=False):
    route, enter, _ = modes[mode]
    page = browser.new_page(viewport={"width": 400, "height": 320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(240000)
    errors, responses, pending, scripts = [], [], [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: responses.append(r) if r.url.endswith(".js") else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    def log(message):
        if message.type == "error":
            if fault and pending and message.location["url"] == pending[0].request.url and "ERR_FAILED" in message.text:
                return
            errors.append(message.text)

    def intercept(request):
        scripts.append(request.request.url)
        if len(scripts) == 1:
            pending.append(request)
        else:
            request.continue_()

    page.on("console", log)
    page.add_init_script(entry["layout"]["DRIVER"] + quality["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}{route}")
    page.wait_for_selector(".sim-stage canvas", state="attached")
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    button = page.get_by_role("button", name=enter, exact=True)
    assert button.is_visible()
    boot = {r.url:len(r.body()) for r in responses}
    print(mode, "startup JS bytes", sum(boot.values()), len(boot), "requests", flush=True)
    if args.baseline:
        page.close()
        assert not errors, errors
        return

    # No initial request must depend on the standalone scenery module.
    assert not any("/world-" in url for url in boot), list(boot)
    page.route("**/assets/world-*.js", intercept)
    panel = page.get_by_role("dialog", name="Port Alder", exact=True)
    message = page.locator(".city-loading[role=status]")
    busy = page.locator('.sim-stage canvas[aria-busy="true"]')
    leave = "Back to studio" if mode == "drive" else "Back to hangar"

    def start():
        button.tap()
        page.evaluate("settle()")
        page.evaluate("renderFrame()")
        assert panel.is_visible() and busy.count() == 1
        assert message.inner_text() == "Preparing the city"
        page.evaluate("renderFrame()")

    start()
    for _ in range(120):
        page.evaluate("renderFrame()")
        if pending:
            break
    assert pending and message.inner_text() == "Loading city files", scripts
    if fault:
        pending[0].abort("failed")
        recovery = page.get_by_role("dialog", name="Port Alder couldn't open")
        for _ in range(120):
            page.evaluate("renderFrame()")
            if recovery.count():
                break
        assert recovery.is_visible() and not busy.count() and not message.count()
        page.unroute("**/assets/world-*.js", intercept)
        with page.expect_navigation():
            recovery.get_by_role("button", name="Reload simulator").tap()
        button.wait_for()
        print(mode, "intentional request failure showed recovery and reloaded", flush=True)
    else:
        for w, h in sizes:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            page.evaluate("renderFrame()")
            assert message.inner_text() == "Loading city files" and busy.count() == 1
            failures = panel.evaluate(entry["CHECK_DIALOG"])
            assert not failures, (mode, w, h, failures)
            if args.capture:
                page.screenshot(path=args.capture/f"loading-{mode}-{w}x{h}.png")
        panel.get_by_role("button", name=leave, exact=True).tap()
        page.evaluate("settle()")
        page.evaluate("renderFrame()")
        assert not busy.count() and not message.count() and button.is_visible()
        pending[0].continue_()
        page.wait_for_load_state("networkidle")
        page.set_viewport_size({"width": 400, "height": 320})
        page.evaluate("settle()")
        page.evaluate("renderFrame()")
        assert not busy.count() and not message.count() and button.is_visible()
        start()
        page.evaluate("stepFrame()")
        assert not message.count() and not busy.count() and not button.is_visible()
        assert len(scripts) == 1, scripts
        if args.capture:
            page.evaluate("advanceGraphics([4,50,true])")
            page.screenshot(path=args.capture/f"entered-{mode}-400x320.png")
        print(mode, "canceled and entered with one city request across", len(sizes), "sizes", flush=True)
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--mode", choices=list(modes))
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else modes:
                run(browser, args, mode)
                if not args.baseline:
                    run(browser, args, mode, True)
        finally:
            browser.close()
