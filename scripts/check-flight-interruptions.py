"""Verify manual approaches and pause controls when switching Chromium tabs."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

quality = runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
layout = quality["layout"]


def check(browser, mode, port, capture):
    context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                                  has_touch=True, reduced_motion="reduce")
    other = context.new_page()
    page = context.new_page()
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.add_init_script(layout["DRIVER"] + layout["FULL_PANEL"] + quality["PROBE"] + """
      window.interruptions=0;
      window.addEventListener('blur',e=>{if(e.isTrusted)interruptions++});
      window.bufferClears=0;
      const clearBuffer=WebGL2RenderingContext.prototype.clear;
      WebGL2RenderingContext.prototype.clear=function(mask){
        bufferClears++;
        return clearBuffer.call(this,mask);
      };
    """)
    jet = mode == "jet"
    route = "/jet.html" if jet else "/aircraft.html?city"
    page.goto(f"http://127.0.0.1:{port}" + route)
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    cdp = context.new_cdp_session(page)
    cdp.send("Emulation.setFocusEmulationEnabled", {"enabled": False})

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def instruments():
        selector = ".instruments b" if jet else ".gauges dd"
        values = page.locator(selector).evaluate_all("items=>items.map(e=>parseInt(e.textContent))")
        assert len(values) >= 4, values
        return values

    def advance(count, draw=False):
        page.evaluate("args=>advanceGraphics(args)", [count, 100, draw])
        return instruments()

    def interrupt(label):
        initial = instruments()
        before = page.evaluate("interruptions")
        other.bring_to_front()
        page.wait_for_function("!document.hasFocus()", polling=50, timeout=10000)
        assert page.evaluate("interruptions") == before + 1
        clears = page.evaluate("bufferClears")
        assert clears > 0
        after = advance(30)
        assert page.evaluate("bufferClears") == clears
        page.bring_to_front()
        page.wait_for_function("document.hasFocus()", polling=50, timeout=10000)
        returned = advance(1)
        print(mode, label, "before", initial, "away", after, "first frame", returned, flush=True)
        assert initial == after == returned

    if jet:
        tap("Fly manually")
    page.evaluate("stepFrame()")
    if jet:
        tap("Final")
        tap("Take controls")
    else:
        tap("Open city map")
        tap("Practice landing on runway 36")
    advance(3)
    page.keyboard.down("d")
    initial = advance(2)
    assert initial[1] > 100
    interrupt("manual final")
    page.keyboard.up("d")
    assert advance(6)[1] < initial[1]
    if capture:
        for w, h in layout["VIEWS"]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            advance(2, True)
            page.screenshot(path=capture / f"{mode}-resumed-{w}x{h}.png")
    tap("Pause" if jet else "Open city map")
    paused = advance(2)
    interrupt("paused")
    assert advance(10) == paused
    tap("Resume" if jet else "Close city map")
    assert advance(10) != paused
    if jet:
        tap("Final")
        approach = advance(4)
        interrupt("guided final")
        assert advance(8)[1] < approach[1]
        assert "AUTO" in page.locator(".status").inner_text().upper()
    context.close()
    assert not errors, errors[:5]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--capture", type=Path)
    parser.add_argument("--mode", choices=["skyhawk", "jet"])
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for mode in [args.mode] if args.mode else ["skyhawk", "jet"]:
                check(browser, mode, args.port, args.capture)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
