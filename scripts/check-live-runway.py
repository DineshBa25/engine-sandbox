"""Open the 738 with fresh preferences, a real clock and unmodified WebGL."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

sight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))["SIGHT"]


def check(browser, args):
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, device_scale_factor=1, reduced_motion="reduce")
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def capture(name):
        if args.capture:
            page.screenshot(path=args.capture / f"live-{name}.png")

    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for()
    page.evaluate("document.fonts.ready")
    button("Fly manually").tap()
    opening = page.locator(".city-opening[open]")
    opening.wait_for()
    print("Opening Port Alder", flush=True)
    opening.wait_for(state="detached")
    page.locator(".flight-hud").wait_for()
    for name in ("Cockpit", "Nose"):
        if name == "Nose":
            button("Camera views").tap()
            button(name).tap()
        button("Flight menu").tap(trial=True)
        assert button("Release park").is_visible()
        assert page.locator(".sim-cameras [aria-pressed=true]").text_content() == name
        view = page.evaluate(sight, [0] * 4)
        print(name, view, flush=True)
        capture(name.lower())
        assert view["canvas"] == [400, 320] and view["open"] >= 60, view
        assert not view["horizon"] and not view["errors"], view
    button("Flight menu").tap()
    button("Hangar").tap()
    button("Aircraft").tap()
    chooser = page.get_by_role("dialog", name="Choose aircraft")
    active = chooser.get_by_role("button", name="Alder Air 738")
    assert active.get_attribute("aria-current") == "page"
    assert chooser.locator(".aircraft-choice").count() == 2
    picker = chooser.get_by_role("link", name="Cessna 172S")
    picker.wait_for()
    chooser.evaluate("e=>Promise.all([...e.querySelectorAll('img')].map(i=>i.decode()))")
    capture("chooser")
    picker.tap()
    page.wait_for_url("**/aircraft.html")
    button("Runway").wait_for()
    page.locator(".sim-stage canvas").wait_for()
    print("Switched to the Skyhawk", flush=True)
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            check(browser, args)
        finally:
            browser.close()
