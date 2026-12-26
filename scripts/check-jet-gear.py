"""Warn about the jet gear before impact and distinguish the handle from wheel position."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args):
    page = browser.new_page(viewport={"width":400,"height":320},is_mobile=True,
                            has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status>=400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        assert button(name).is_visible(), name
        button(name).tap()
        page.evaluate("settle()")

    def advance(n, present=False):
        page.evaluate("a=>advanceGraphics(a)", [n,100,present])

    def status(label):
        text = page.locator(".hud-message").all_text_contents()
        height = page.locator(".hud-tape span").nth(2).text_content()
        print(height,label,text,flush=True)
        assert text == ([label] if label and not args.baseline else []), text

    def travel(name, description):
        target = button(name)
        assert target.is_visible()
        if args.baseline:
            return
        assert target.get_attribute("aria-description")==description
        stripe = target.locator("span[aria-hidden=true]")
        if description in ("Up","Down"):
            assert stripe.count()==0
            return
        b,mark = target.bounding_box(),stripe.bounding_box()
        assert 0<mark["width"]<b["width"] and mark["height"]>=2,(b,mark)
        assert b["y"]+b["height"]>=mark["y"]+mark["height"]
        return mark["width"]/b["width"]

    tap("Fly manually")
    page.evaluate("stepFrame()")
    tap("Flight menu")
    tap("Final")
    tap("Camera views")
    tap("Nose")
    advance(3)
    tap("Take controls")
    status(None)
    travel("Gear DN","Down")
    tap("Gear DN")
    status("Lower gear")
    assert button("Gear UP").is_visible()
    advance(8)
    status("Lower gear")
    travel("Gear UP","Retracting")
    if args.warning_tools:
        flight["check_warning_tools"](page, "jet", "Lower gear", lambda: advance(1, True), args.capture)
        page.close()
        assert not errors, errors[:4]
        return
    if not args.baseline:
        for w,h in flight["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            if args.capture:
                advance(1,True)
            sight = page.evaluate(flight["SIGHT"], [0]*4)
            assert not sight["horizon"] and not sight["errors"], (w,h,sight)
            assert page.locator(".hud-message").text_content()=="Lower gear"
            travel("Gear UP","Retracting")
            print("warning",w,h,sight["open"],flush=True)
            if args.capture:
                page.screenshot(path=args.capture/f"jet-gear-{w}x{h}.png")
        page.set_viewport_size({"width":400,"height":320})
        page.evaluate("settle()")
        tap("Pause")
        status("Paused")
        tap("Resume")
        status("Lower gear")
    tap("Flight menu")
    tap("Full panel")
    panel = page.locator(".flight .status strong")
    assert panel.text_content()==("Hand flying" if args.baseline else "Lower gear")
    travel("Gear UP","Retracting")
    tap("Gear UP")
    travel("Gear DN","Lowering")
    assert panel.text_content()==("Hand flying" if args.baseline else "Gear lowering")
    tap("Flight view")
    assert button("Gear DN").is_visible()
    status("Gear lowering")
    start = travel("Gear DN","Lowering")
    advance(4)
    status("Gear lowering")
    if not args.baseline:
        assert travel("Gear DN","Lowering")>start
    advance(20)
    status(None)
    travel("Gear DN","Down")
    page.close()
    assert not errors,errors[:4]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--warning-tools", action="store_true", help="Check toolbars during a gear warning")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
