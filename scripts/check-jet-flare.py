"""Take over at the start of final. Use the touchscreen to idle, flare and brake."""
import argparse
from pathlib import Path
import runpy
import shutil
import re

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

    def height():
        return page.locator(".hud-tape span").nth(2).evaluate("e=>parseInt(e.textContent)")

    def cue():
        return page.locator(".hud-message").all_text_contents()

    session=page.context.new_cdp_session(page)

    def touch(event,element=None,x=.5,y=.5):
        points=[]
        if element:
            box=element.bounding_box()
            points=[dict(id=1,x=box["x"]+x*box["width"],y=box["y"]+y*box["height"])]
        session.send("Input.dispatchTouchEvent",{"type":"touch"+event,"touchPoints":points})
        page.evaluate("settle()")

    tap("Flight control settings")
    toggle=page.get_by_role("checkbox",name="Flare assist",exact=True)
    assert not toggle.is_checked()
    if not args.off:
        toggle.tap()
        page.evaluate("settle()")
        assert toggle.is_checked()
        assert page.evaluate("JSON.parse(localStorage.getItem('sim.flight-controls.v1')).jetFlareAssist")
    tap("Done")
    tap("Fly manually")
    page.evaluate("stepFrame()")
    tap("Flight menu")
    tap("Final")
    tap("Camera views")
    tap("Nose")
    tap("Take controls")
    advance(2)
    assert height()>445 and button("Gear DN").is_visible() and not cue(),(height(),cue())
    print("Hand flying",height(),"ft",flush=True)
    if args.arm:
        tap("Flight menu")
        tap("Arm speed brake")
        assert "ARMED" in button("Spoilers").inner_text()
        assert button("Spoilers").get_attribute("aria-pressed")=="false"
    if args.missed:
        # Leave a small drift early enough for it to carry the wheels
        # past the runway edge. Never override the simulation position.
        rudder=page.locator(".rudder-pedal")
        touch("Start",rudder,.59)
        advance(10)
        yaw=int(rudder.get_attribute("aria-valuenow"))
        assert 8<=yaw<=35,yaw
        touch("End")
        for _ in range(45):
            if height()<110:
                break
            advance(10)
        for _ in range(24):
            if cue() or height()<75:
                break
            advance(1)
        print("Rudder",yaw,"height",height(),cue(),flush=True)
        assert 95<=height()<=100 and cue()==["Go around"],(height(),cue())
        tap("Flight menu")
        tap("Full panel")
        assert page.locator(".flight .status strong").text_content()=="Go around"
        tap("Flight view")
        delay=25
        if args.capture:
            for w,h in flight["SIZES"]:
                page.set_viewport_size({"width":w,"height":h})
                page.evaluate("settle()")
                advance(1,True)
                delay-=1
                view=page.evaluate(flight["SIGHT"],[0]*4)
                assert not view["errors"] and not view["horizon"] and view["open"]>=60,(w,h,view)
                assert cue()==["Go around"] and button("Gear DN").is_visible()
                page.screenshot(path=args.capture/f"missed-{w}x{h}.png")
                print(w,h,height(),cue(),view["open"],flush=True)
        # Spend 2.5 simulated seconds reacting, including the photographed frames.
        advance(delay)
        assert cue()==["Go around"] and height()>60
        thrust=page.get_by_role("slider",name="Thrust",exact=True)
        touch("Start",thrust,.34)
        touch("Move",thrust,.99)
        touch("End")
        yoke=page.locator(".flight-stick")
        touch("Start",yoke)
        touch("Move",yoke,.5,.86)
        advance(15)
        assert int(thrust.input_value())>=95 and not cue(),(thrust.input_value(),cue())
        touch("End")
        advance(45)
        climb=page.locator(".hud-tape span").nth(3).evaluate("e=>parseInt(e.textContent)")
        print("Manual recovery after 2.5 s delay",height(),"ft",climb,"fpm",flush=True)
        assert height()>25 and climb>250 and not cue(),(height(),climb,cue())
        tap("Flight menu")
        tap("Final")
        tap("Take controls")
        advance(2)
        assert height()>445 and not cue(),(height(),cue())
        print("Power cleared the warning, retry returned to final",height(),"ft",flush=True)
        page.close()
        assert not errors,errors[:5]
        return
    # Leave the thrust alone and let the aircraft descend to the flare cue.
    for _ in range(40):
        if height()<60:
            break
        advance(10)
    for _ in range(24):
        if cue():
            break
        advance(1)
    assert 35<=height()<=40 and cue()==["Idle · Flare"],(height(),cue())
    thrust=page.get_by_role("slider",name="Thrust",exact=True)
    touch("Start",thrust,.34)
    touch("Move",thrust,.01)
    touch("End")
    advance(2)
    assert thrust.input_value()=="0"
    if args.arm:
        assert "ARMED" in button("Spoilers").inner_text()
        assert button("Spoilers").get_attribute("aria-pressed")=="false"
    expected=["Idle · Flare"] if args.off else ["Flare assist"]
    assert cue()==expected,(height(),cue())
    if not args.off:
        tap("Flight menu")
        tap("Full panel")
        assert page.locator(".flight .status strong").text_content()=="Flare assist"
        tap("Flight view")
        # Override pitch and then let go. The pilot keeps control of power.
        yoke=page.locator(".flight-stick")
        touch("Start",yoke)
        touch("Move",yoke,.5,.62)
        advance(1)
        assert cue()==["Idle · Flare"]
        touch("End")
        advance(2)
        assert cue()==expected and thrust.input_value()=="0"
    if args.capture:
        for w,h in flight["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            advance(1,True)
            view=page.evaluate(flight["SIGHT"],[0]*4)
            assert not view["errors"] and not view["horizon"] and view["open"]>=60,(w,h,view)
            assert cue()==expected and button("Gear DN").is_visible()
            page.screenshot(path=args.capture/f"flare-{w}x{h}.png")
            print(w,h,height(),cue(),view["open"],flush=True)
    for _ in range(45):
        if button("Reverse thrust").count():
            break
        advance(2)
    rate=re.fullmatch(r"Touchdown · (\d+) fpm"," ".join(cue()))
    assert rate and height()==0,(height(),cue())
    sink=int(rate.group(1))
    assert (600<sink<900 if args.off else 100<sink<340),sink
    print("assist",not args.off,"touchdown",sink,"ft/min",flush=True)
    if not args.arm:
        tap("Spoilers")
    assert button("Spoilers").get_attribute("aria-pressed")=="true"
    tap("Reverse thrust")
    touch("Start",page.locator(".toe-brake"),.99)
    advance(36)
    assert button("Reverse thrust").get_attribute("aria-pressed")=="true"
    assert page.locator(".toe-brake").get_attribute("aria-valuenow")=="100"
    touch("End")
    tap("Flight menu")
    tap("Flight control settings")
    assert toggle.is_checked()!=args.off
    tap("Reset defaults")
    assert not toggle.is_checked()
    tap("Done")
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--off",action="store_true",help="Repeat with default manual control")
    cli.add_argument("--arm",action="store_true",help="Arm the speed brake before the flare and check automatic deployment")
    cli.add_argument("--missed",action="store_true",help="Leave the runway centerline and apply go-around power")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
