"""Exercise active sessions and denied fullscreen transitions in Chromium."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]
MODES = {
    "drive": ("/?city&vehicle=integra", ".gear-buttons .clutch", "Switch to manual"),
    "skyhawk": ("/aircraft.html?city", ".flight-deck", None),
    "jet": ("/jet.html", ".hands", "Fly manually"),
}


def open_page(browser, errors):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(180000)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"])
    return page


def check(page, base, mode, capture):
    url, deck, action = MODES[mode]
    page.goto(base + url)
    page.locator(".sim-header").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    if mode == "drive":
        page.evaluate("stepFrame()")
    if action:
        tap(action)
    page.evaluate("stepFrame()")
    page.evaluate("advanceGraphics([6,50,false])")
    page.locator(deck).wait_for(state="visible")
    page.locator(deck).evaluate("e => { window.originalDeck=e }")
    canvas = page.locator(".sim-stage canvas").first
    canvas.evaluate("e => { window.originalCanvas=e }")
    if mode != "drive":
        power = page.get_by_role("slider", name="Thrust" if mode=="jet" else "Throttle", exact=True)
        power.fill("27")
        page.evaluate("settle()")
    marker = page.locator(".sim-nav [aria-current=page]")
    assert marker.count() == 1 and page.locator(".sim-nav .sim-tab").count() == 2
    assert not marker.get_attribute("href")

    def session():
        assert page.url == base + url, page.url
        assert canvas.evaluate("e => e === window.originalCanvas"), mode
        if mode != "drive":
            assert power.input_value()=="27", mode
        assert page.locator(deck).evaluate("e => e === window.originalDeck"), mode

    for w, h in layout["VIEWS"]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        marker.tap()
        if mode != "drive":
            picker = page.get_by_role("dialog", name="Choose aircraft")
            assert picker.is_visible()
            assert picker.get_by_role("link").count() == 1
            # The picker pauses flight and deliberately retires the old
            # input surfaces. The scene and the lever setting must survive.
            page.evaluate("settle()")
            assert picker.get_by_role("status").inner_text()=="Flight paused"
            assert not page.evaluate("originalDeck.isConnected")
            picker.locator("[aria-current=page]").tap()
            page.evaluate("settle()")
            page.locator(deck).wait_for(state="visible")
            page.locator(deck).evaluate("e => { window.originalDeck=e }")
        page.evaluate("advanceGraphics([2,16,false])")
        session()
        if capture:
            page.evaluate("advanceGraphics([1,16,true])")
        # Deny only the entry request. A second tap must use the native API.
        page.evaluate("""()=>{ document.documentElement.requestFullscreen=async()=>{
          throw new DOMException('Simulated denial','NotAllowedError')
        }}""")
        tap("Full screen")
        notice = page.locator("#screen-status[role=status]")
        assert "unavailable" in notice.text_content()
        retry = page.locator(".sim-tools .screen-retry")
        assert retry.inner_text() == "Retry"
        assert retry.evaluate("""e=>{
          const r=e.getBoundingClientRect();
          return e.scrollWidth<=e.clientWidth && e.scrollHeight<=e.clientHeight &&
                 [...e.children].every(c=>{
                   const b=c.getBoundingClientRect();
                   return b.x>=r.x && b.y>=r.y && b.right<=r.right && b.bottom<=r.bottom;
                 }) && e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }""")
        if capture:
            page.screenshot(path=capture / f"{mode}-denied-{w}x{h}.png")
        page.evaluate("delete document.documentElement.requestFullscreen")
        tap("Full screen")
        page.get_by_role("button", name="Exit full screen", exact=True).wait_for()
        assert page.evaluate("document.fullscreenElement===document.documentElement")
        assert not notice.text_content() and retry.count() == 0
        page.evaluate("""()=>{ document.exitFullscreen=async()=>{
          throw new DOMException('Simulated denial','NotAllowedError')
        }}""")
        tap("Exit full screen")
        assert "exit" in notice.text_content() and page.evaluate("!!document.fullscreenElement")
        page.evaluate("delete document.exitFullscreen")
        tap("Exit full screen")
        page.get_by_role("button", name="Full screen", exact=True).wait_for()
        assert page.evaluate("!document.fullscreenElement") and not notice.text_content() and retry.count() == 0
        session()
        print(mode, w, h, "session retained, native entry and exit after denial", flush=True)
    tap("Hide UI")
    tap("Show controls")
    # Releasing focus deliberately remounts the flight controls.
    page.locator(deck).wait_for(state="visible")
    assert page.url == base + url and canvas.evaluate("e => e === window.originalCanvas")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--mode", choices=MODES)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    base = f"http://127.0.0.1:{args.port}"
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else MODES:
                page = open_page(browser, errors)
                check(page, base, mode, args.capture)
                page.close()
            page = open_page(browser, errors)
            page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
            page.goto(base + "/fleet.html")
            page.locator(".sim-nav [aria-current=location]").tap()
            page.locator(".instrument-strip").wait_for(state="attached")
            assert page.url == base + "/"
            assert page.get_by_role("button", name="Full screen", exact=True).count() == 0
            print("fleet link to studio, unsupported full screen hidden", flush=True)
        finally:
            browser.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    main()
