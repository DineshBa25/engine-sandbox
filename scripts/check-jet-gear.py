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
    if args.spoilers:
        page.add_init_script("""localStorage.setItem('sim.flight-controls.v1',
            JSON.stringify({large:true,swap:true,jetInset:64}))""")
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
    if args.spoilers:
        tap("Flight menu")
        assert not button("Deploy spoilers").count()
        tap("City")
        advance(3)
        assert button("Gear UP").is_visible()
        assert button("Spoilers").get_attribute("aria-pressed")=="false"
        before=page.locator(".hud-power").bounding_box()
        tap("Spoilers")
        assert button("Spoilers").get_attribute("aria-pressed")=="true"
        tap("Spoilers")
        assert button("Spoilers").get_attribute("aria-pressed")=="false"
        tap("Flight menu")
        tap("Deploy spoilers")
        advance(4)
        assert button("Spoilers").get_attribute("aria-pressed")=="true"
        assert page.locator(".hud-power").bounding_box()==before
        assert not button("Reverse thrust").count()
        for w,h in flight["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            advance(1,bool(args.capture))
            sight=page.evaluate(flight["SIGHT"],[0]*4)
            assert not sight["errors"] and not sight["horizon"],sight
            for name in ["Spoilers","Gear UP"]:
                assert button(name).evaluate("""b=>{
                    const r=b.getBoundingClientRect()
                    return r.width>=44 && r.height>=44 && b.scrollWidth<=b.clientWidth &&
                        b.scrollHeight<=b.clientHeight && [3,r.height-3].every(y=>
                        b.contains(document.elementFromPoint(r.x+r.width/2,r.y+y)))
                }"""),(w,h,name,button(name).bounding_box())
            if args.capture:
                page.screenshot(path=args.capture/f"spoilers-{w}x{h}.png")
            print("spoilers",w,h,sight["open"],flush=True)

        # Reach the stow control without lifting the hand flying the jet.
        cdp=page.context.new_cdp_session(page)
        yoke=page.locator(".flight-stick").bounding_box()
        p={"id":1,"x":yoke["x"]+.78*yoke["width"],"y":yoke["y"]+.5*yoke["height"]}
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[p]})
        advance(3)
        def roll():
            return page.locator(".flight-stick i").evaluate("e=>parseFloat(e.style.left)")
        assert roll()>60
        flight["tap_while_holding"](page,cdp,[p],button("Spoilers"))
        advance(2)
        assert roll()>60
        assert button("Spoilers").get_attribute("aria-pressed")=="false" and button("Gear UP").is_visible()
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        tap("Flight menu")
        tap("Full panel")
        assert button("Spoilers").get_attribute("aria-pressed")=="false"
        tap("Spoilers")
        tap("Flight view")
        assert button("Spoilers").get_attribute("aria-pressed")=="true"
        tap("Gear UP")
        advance(3)
        travel("Gear DN","Lowering")
        tap("Spoilers")
        assert button("Spoilers").get_attribute("aria-pressed")=="false"
        travel("Gear DN","Lowering")
        print("Stow with yoke held, full panel handoff and gear travel passed",flush=True)
        page.close()
        assert not errors,errors[:5]
        return
    tap("Flight menu")
    tap("Final")
    if not args.baseline:
        assert button("Take controls").is_visible()
        assert "Flaps 30" in page.locator(".flap-step").text_content()
        assert button("Extend flaps").is_visible() and button("Retract flaps").is_enabled()
    tap("Camera views")
    tap("Nose")
    advance(3)
    tap("Take controls")
    if not args.baseline:
        assert button("Extend flaps").is_visible() and button("Retract flaps").is_visible()
        assert "Flaps 30" in page.locator(".flap-step").text_content()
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
    cli.add_argument("--spoilers", action="store_true", help="Deploy and stow airborne spoilers by touch")
    cli.add_argument("--warning-tools", action="store_true", help="Check toolbars during a gear warning")
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
