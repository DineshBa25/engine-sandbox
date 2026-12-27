"""Fly the local 738 circuit from a cold J1 start to shutdown using touch commands."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width":320, "height":480}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(180000)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    if args.rain:
        page.add_init_script("""localStorage.setItem("port-alder.light","Night")
            localStorage.setItem("port-alder.weather","Rain")""")
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        button = page.get_by_role("button", name=name, exact=True)
        assert button.is_visible() and button.is_enabled(), (name, page.locator("body").inner_text())
        button.tap()
        page.evaluate("settle()")

    def advance(frames, stage, cue):
        # Step the live frame loop. Keep the same aircraft instance across
        # handoffs and render the checkpoints when collecting photographs.
        page.evaluate("a=>advanceGraphics(a)", [frames, 100, bool(args.capture)])
        text = " ".join(page.locator("body").inner_text().split())
        print(stage, text, flush=True)
        if args.capture:
            page.screenshot(path=args.capture / f"{stage}.jpg", quality=90)
        assert cue in text and "Try again" not in text and not errors, (stage, cue, text, errors)

    def fast():
        tap("1x speed")
        tap("2x speed")

    tap("Stand J1")
    page.evaluate("stepFrame()")
    advance(5, "stand", "Push back")
    tap("Push back")
    advance(580, "tow", "Set park")
    tap("Set park")
    advance(280, "clear", "Start engines")
    tap("Start engines")
    advance(400, "idle", "Release park")
    tap("Taxi A")
    fast()
    advance(100, "taxi", "Flaps 5")
    advance(96, "hold", "Depart 36")
    advance(30, "wait", "0 KT")
    tap("Depart 36")
    fast()
    tap("Camera views")
    tap("Cockpit")
    advance(126, "lineup", "Departure")
    advance(110, "climb", "Harbor turn")
    advance(139, "city", "Flaps 0")
    advance(312, "final", "Flaps 30")
    if args.go_around:
        tap("Flight menu")
        tap("Go around")
        advance(6, "missed", "Go-around")
        fast()
        advance(562, "second", "Final")
    tap("Camera views")
    tap("Chase")
    advance(72, "landing", "Rollout")
    advance(90, "stop", "Taxi to J1")
    tap("Taxi to J1")
    fast()
    advance(136 if args.rain else 189, "exit", "Taxi C")
    advance(110, "parallel", "Taxi J1")
    advance(430, "park", "J1 · Parked")
    tap("Flight menu")
    tap("Stop engines")
    advance(170, "shutdown", "Start engines")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--rain", action="store_true")
    cli.add_argument("--go-around", action="store_true")
    options = cli.parse_args()
    if options.capture:
        options.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, options)
        finally:
            browser.close()
