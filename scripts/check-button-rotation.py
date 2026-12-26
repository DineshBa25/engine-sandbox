"""Check that an interrupted press cannot shift, start an engine or release the parking brake."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
TARGET = {"road": "Select Reverse", "aircraft": "Start engine", "jet": "Release park"}


def check(browser, args):
    mode = args.mode
    road = mode == "road"
    page = browser.new_page(viewport={"width": 410, "height": 400}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"] + """
        window.turns=0;
        screen.orientation.addEventListener("change",()=>turns++);
        window.clicks=[];
        document.addEventListener("click",e=>{
            const b=e.target.closest("button");
            if(b)clicks.push(b.ariaLabel||b.textContent.trim());
        },true);
    """)
    path = "?city&vehicle=integra" if road else mode+".html"
    page.goto(f"http://127.0.0.1:{args.port}/{path}")
    button = lambda name: page.get_by_role("button", name=name, exact=True)
    if not road:
        button("Runway" if mode == "aircraft" else "Fly manually").tap()
    key = TARGET[mode]
    target = button(key)
    target.wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    def advance(draw=False):
        page.evaluate("v=>advanceGraphics(v)", [6, 50, draw])

    def resize(w, h):
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")

    def begin():
        page.evaluate("clicks.length=0")
        box=target.bounding_box()
        point={"x":box["x"]+box["width"]/2, "y":box["y"]+box["height"]/2, "id":1}
        cdp.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":[point]})
        page.evaluate("settle()")
        return point

    def release(point):
        assert target.evaluate(
            "(e,p)=>e.contains(document.elementFromPoint(p.x,p.y))", point), point
        cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
        page.evaluate("settle()")
        advance()
        return page.evaluate("key=>clicks.filter(v=>v===key).length", key)

    def active():
        if road:
            return target.get_attribute("aria-pressed") == "true"
        return not target.count()

    advance()
    assert not active()
    turns = page.evaluate("turns")
    held = begin()
    # The same action stays under the finger as the viewport changes orientation.
    resize(400, 410)
    # Under load Chromium can deliver the screen event after two animation frames.
    page.wait_for_function("n=>turns>n", arg=turns, polling=50, timeout=30000)
    count = release(held)
    print(mode, key, "turned while held", count, "activated", active(), flush=True)
    if args.baseline:
        assert count == 1 and active()
        page.close()
        assert not errors, errors[:5]
        return
    assert count == 0 and not active()

    for w, h in flight["SIZES"]:
        resize(w, h)
        advance()
        held = begin()
        resize(h, w)
        resize(w, h)
        count = release(held)
        assert count == 0 and not active(), (mode, w, h, count)
        if args.capture:
            advance(True)
            page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
        print(mode, w, h, "interrupted press canceled", flush=True)

    held = begin()
    resize(w, h+2)
    count = release(held)
    print(mode, "normal press through a toolbar resize", count, "activated", active())
    assert count == 1 and active()
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--mode", choices=list(TARGET), required=True)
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
            check(browser, args)
        finally:
            browser.close()
