"""Take control in the flare, deploy spoilers and reverse, brake and park by touch."""
import argparse
from pathlib import Path
import re
import runpy
import shutil

from playwright.sync_api import sync_playwright

deck=runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
layout,quality=deck["layout"],deck["quality"]


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,
                          has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(layout["DRIVER"]+quality["PROBE"])
    if args.wet_turn:
        page.add_init_script("localStorage.setItem('port-alder.weather','Rain')")
    if args.large:
        page.add_init_script("""localStorage.setItem("sim.flight-controls.v1",
            JSON.stringify({large:true,jetInset:64}))""")
    page.goto(f"http://127.0.0.1:{args.port}/jet.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    cdp=page.context.new_cdp_session(page)

    def button(name):
        return page.get_by_role("button",name=name,exact=True)

    def tap(name):
        button(name).tap()
        page.evaluate("settle()")

    def advance(n=1,photo=None):
        page.evaluate("args=>advanceGraphics(args)",[n,100,bool(args.capture and photo)])
        if args.capture and photo:
            page.screenshot(path=args.capture/f"{photo}.png")

    def readings():
        return page.locator(".hud-tape span").evaluate_all("items=>items.map(e=>parseInt(e.textContent))")

    def check_view(w,h):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        area=page.evaluate(deck["SIGHT"],[0]*4)
        assert not area["errors"] and not area["horizon"] and area["open"]>60,(w,h,area)
        boxes=page.locator(".jet-rollout button").evaluate_all("""buttons=>buttons.map(b=>{
            const r=b.getBoundingClientRect();
            const reachable=[2,r.height-2].every(y=>b.contains(document.elementFromPoint(r.x+r.width/2,r.y+y)));
            return [r.width,r.height,reachable,b.scrollWidth<=b.clientWidth,b.scrollHeight<=b.clientHeight];
        })""")
        minimum=44 if args.large else 34
        assert len(boxes)==2 and all(min(box[:2])>=minimum and all(box[2:]) for box in boxes),(w,h,boxes)
        if w in (320,400):
            print(w,h,"rollout buttons",[box[:2] for box in boxes],flush=True)
        return area["open"]

    tap("Fly manually")
    page.evaluate("stepFrame()")
    assert button("Release park").is_visible() and not button("Reverse thrust").count()
    tap("Camera views")
    tap("Nose")
    if args.wet_turn or args.reject or args.asymmetric or args.liftoff:
        # Accelerate on the wet runway, abort the takeoff and steer with
        # full wheel brakes. Measure the heading on the actual instruments.
        thrust=page.get_by_role("slider",name="Thrust",exact=True)
        def set_thrust(high):
            box=thrust.bounding_box()
            # Use viewport coordinates. The large slider includes a 28 px
            # transparent top border above the visible track.
            x=box["x"]+(box["width"]-3 if high else 3)
            page.touchscreen.tap(x,box["y"]+box["height"]*.5)
            page.evaluate("settle()")
            assert thrust.input_value()==("100" if high else "0"),thrust.input_value()

        if args.liftoff:
            # Stress the ground-only switch at the point where the wheels
            # leave the strip. Recover the power lever using only touch.
            tap("Release park")
            set_thrust(True)
            advance(260)
            assert readings()[0]>150,readings()
            set_thrust(False)
            advance(3)
            tap("Reverse thrust")
            assert thrust.is_disabled()
            yoke=page.locator(".flight-stick").bounding_box()
            point={"id":1,"x":yoke["x"]+yoke["width"]/2,"y":yoke["y"]+yoke["height"]-2}
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
            advance(32)
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            page.evaluate("settle()")
            print("Wheels up",readings(),"thrust enabled",thrust.is_enabled(),flush=True)
            assert button("Gear DN").is_visible() and not button("Reverse thrust").count()
            if args.baseline:
                assert thrust.is_disabled()
            else:
                assert thrust.is_enabled()
                set_thrust(True)
                advance(24)
                altitude=readings()[2]
                assert altitude>10 and thrust.input_value()=="100",readings()
                print("Full power after liftoff",readings(),flush=True)
                for w,h in deck["SIZES"] if args.capture else [(400,320)]:
                    page.set_viewport_size({"width":w,"height":h})
                    page.evaluate("settle()")
                    advance(1)
                    assert thrust.is_enabled() and thrust.input_value()=="100"
                    sight=page.evaluate(deck["SIGHT"],[0]*4)
                    assert not sight["errors"] and not sight["horizon"],sight
                    if args.capture:
                        advance(1,f"recovery-{w}x{h}")
            page.close()
            assert not errors,errors[:5]
            return

        if args.asymmetric:
            # Cut one side with the other engine still at idle, then roll
            # for twelve seconds. Runway resets use two running engines.
            rudder=page.locator(".rudder-pedal")
            for run,(side,correct) in enumerate([("left",False),("right",False),("left",True),("right",True)]):
                if run:
                    page.set_viewport_size({"width":400,"height":320})
                    page.evaluate("settle()")
                    tap("Flight menu")
                    tap("Runway")
                    advance(2)
                    tap("Camera views")
                    tap("Nose")
                tap("Release park")
                tap("Flight menu")
                tap("Flight control settings")
                tap(f"Stop {side} engine")
                assert button(f"Start {side} engine").is_visible()
                tap("Done")
                if page.locator(".hud-menu").is_visible():
                    tap("Flight menu")
                set_thrust(True)
                sign=1 if side=="left" else -1
                if correct:
                    r=rudder.bounding_box()
                    # Invert the default dead zone and curve for a small correction.
                    offset=(.06+.94*.065**(1/1.2))*(r["width"]/2-12)
                    point={"id":1,"x":r["x"]+r["width"]/2+sign*offset,"y":r["y"]+r["height"]/2}
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
                advance(120)
                speed,heading=readings()[:2]
                angle=(heading+180)%360-180
                pressure=int(rudder.get_attribute("aria-valuenow"))
                print(side,"engine off",speed,"kt",angle,"degrees",pressure,"% rudder",flush=True)
                assert 29<=speed<=34
                message=page.locator(".hud-message")
                expected=side.title()+" engine off"
                assert message.inner_text()==expected and message.get_attribute("data-advisory")=="false"
                assert "Rotate" not in page.locator(".hud-power").inner_text()
                if correct:
                    assert 5<=sign*pressure<=8 and abs(angle)<=1
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
                    continue
                assert pressure==0 and 4<=-sign*angle<=6
                if args.capture:
                    for w,h in deck["SIZES"]:
                        page.set_viewport_size({"width":w,"height":h})
                        page.evaluate("settle()")
                        page.evaluate("advanceGraphics([1,5,true])")
                        view=page.evaluate(deck["SIGHT"],[0]*4)
                        assert not view["errors"] and not view["horizon"] and view["open"]>60,view
                        assert message.inner_text()==expected
                        assert message.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
                        page.screenshot(path=args.capture/f"{side}-off-{w}x{h}.png")
            tap("Flight menu")
            tap("Full panel")
            status=page.locator(".flight .status")
            assert status.locator(".alarm").inner_text()==expected
            assert "Rotate" not in status.inner_text()
            tap("Flight view")
            set_thrust(False)
            wheel=page.locator(".toe-brake").bounding_box()
            point={"id":1,"x":wheel["x"]+wheel["width"]-4,"y":wheel["y"]+wheel["height"]/2}
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
            advance(100)
            assert readings()[0]==0 and button("Park").is_visible(),readings()
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            tap("Park")
            assert not message.count()
            tap("Start right")
            advance(200)
            assert button("Release park").is_visible()
            tap("Release park")
            set_thrust(True)
            advance(80)
            assert not message.count() and "Rotate" in page.locator(".hud-power").inner_text()
            print("Full panel warning, braking, restart and rotation cue passed",flush=True)
            page.close()
            assert not errors,errors[:5]
            return

        def pedals(press):
            held=[]
            for i,selector in enumerate([".toe-brake",".rudder-pedal"],1):
                control=page.locator(selector)
                if press:
                    b=control.bounding_box()
                    held.append({"id":i,"x":b["x"]+b["width"]-6,"y":b["y"]+b["height"]*.5})
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":held})
                else:
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
                    break
            page.evaluate("settle()")
            for selector in [".toe-brake",".rudder-pedal"]:
                assert page.locator(selector).get_attribute("aria-valuenow")==("100" if press else "0"),selector

        tap("Release park")
        set_thrust(True)
        print("Full thrust on runway",flush=True)
        advance(110)
        speed,heading=readings()[:2]
        assert 55<=speed<=64 and heading==0,readings()
        set_thrust(False)
        if args.reject:
            advance(3)
            if args.baseline:
                assert not button("Reverse thrust").count() and not button("Spoilers").count()
                assert page.locator(".hud-power > span").first.inner_text().lower()=="taxi"
                print("No stopping controls at",readings(),"kt",flush=True)
            else:
                # Use one finger to keep braking and the other to configure the jet.
                def brake():
                    box=page.locator(".toe-brake").bounding_box()
                    point={"id":1,"x":box["x"]+box["width"]-6,"y":box["y"]+.5*box["height"]}
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
                    page.evaluate("settle()")
                    assert page.locator(".toe-brake").get_attribute("aria-valuenow")=="100"
                    return point

                def lift():
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
                    page.evaluate("settle()")

                held=brake()
                for name in ["Spoilers","Reverse thrust"]:
                    deck["tap_while_holding"](page,cdp,[held],button(name))
                    assert button(name).get_attribute("aria-pressed")=="true"
                    assert page.locator(".toe-brake").get_attribute("aria-valuenow")=="100"
                assert thrust.is_disabled()
                lift()
                for w,h in deck["SIZES"]:
                    opened=check_view(w,h)
                    brake()
                    advance(1,f"stop-{w}x{h}")
                    assert thrust.is_disabled() and button("Spoilers").get_attribute("aria-pressed")=="true"
                    print(w,h,"reverse and brake",readings(),opened,flush=True)
                    lift()
                held=brake()
                advance(110)
                assert readings()[0]==0 and button("Park").is_visible(),readings()
                deck["tap_while_holding"](page,cdp,[held],button("Park"))
                lift()
                tap("Stow spoilers and reverse thrust")
                assert button("Release park").is_visible() and thrust.is_enabled()
                print("Aborted takeoff, stopped, parked and stowed",flush=True)
            page.close()
            assert not errors,errors[:5]
            return
        pedals(True)
        advance(20)
        print("Wet runway",speed,"kt, two seconds braking and right rudder",readings(),flush=True)
        assert (readings()[1]>=7 if args.baseline else 3<=readings()[1]<=5),readings()
        pedals(False)
        if args.capture:
            for w,h in deck["SIZES"]:
                page.set_viewport_size({"width":w,"height":h})
                page.evaluate("settle()")
                pedals(True)
                advance(1,f"turn-{w}x{h}")
                view=page.evaluate(deck["SIGHT"],[0]*4)
                assert not view["errors"] and not view["horizon"] and view["open"]>60,view
                print(w,h,readings(),view["open"],flush=True)
                pedals(False)
        page.close()
        assert not errors,errors[:5]
        return
    if args.mixed_brake:
        # Reject a takeoff with full touch pressure during a keyboard
        # shortcut. Shift should soften only the keyboard input.
        thrust=page.get_by_role("slider",name="Thrust",exact=True)
        tap("Release park")
        thrust.press("End")
        advance(110)
        initial=readings()[0]
        assert 55<=initial<=64,readings()
        thrust.press("Home")
        thrust.blur()
        page.keyboard.down("Shift")
        pedal=page.locator(".toe-brake")

        def press_brake():
            box=pedal.bounding_box()
            point={"id":1,"x":box["x"]+.99*box["width"],"y":box["y"]+.5*box["height"]}
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
            page.evaluate("settle()")
            assert pedal.get_attribute("aria-valuenow")=="100"

        def lift():
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            page.evaluate("settle()")

        press_brake()
        advance(60)
        speed=readings()[0]
        print("Full touch brake with Shift",initial,"to",speed,"kt in six seconds",flush=True)
        assert (speed>45 if args.baseline else 14<=speed<=32),readings()
        lift()
        if args.capture:
            for w,h in deck["SIZES"]:
                page.set_viewport_size({"width":w,"height":h})
                page.evaluate("settle()")
                press_brake()
                advance(1,f"braking-{w}x{h}")
                view=page.evaluate(deck["SIGHT"],[0]*4)
                assert not view["errors"] and not view["horizon"],view
                print(w,h,"brake 100%",view["open"],"percent clear",flush=True)
                lift()
        page.keyboard.up("Shift")
        if not args.baseline:
            press_brake()
            advance(45)
            assert readings()[0]==0,readings()
            lift()
            assert pedal.get_attribute("aria-valuenow")=="0"
        page.close()
        assert not errors,errors[:5]
        return
    tap("Flight menu")
    tap("Final")
    tap("1x speed")
    tap("2x speed")
    # The director brings the airplane into the flare. Give the pilot
    # control while the wheels are still off the runway.
    advance(94)
    for _ in range(10):
        if readings()[2]<=4:
            break
        advance()
    print("handoff",readings(),flush=True)
    assert 1<=readings()[2]<=4
    tap("Take controls")
    assert button("Gear DN").is_visible() and not button("Reverse thrust").count()
    assert page.locator('.sim-cameras [aria-pressed=true]').text_content()=="Nose"
    cue=page.locator(".hud-message[data-advisory=true]")
    if not args.baseline:
        assert cue.text_content()=="Idle · Flare"
        tap("Flight menu")
        assert not cue.count()
        tap("Full panel")
        status=page.locator(".flight .status")
        assert status.locator("strong").text_content()=="Idle · Flare"
        tap("Flight view")
        assert cue.text_content()=="Idle · Flare"
        if args.capture:
            advance(1,"flare-400x320")
        # A single touch on the gear control must not become a native click
        # on the reverse button that replaces it at touchdown.
        gear=button("Gear DN").bounding_box()
        assert gear["height"]>=(44 if args.large else 34)
        point={"x":gear["x"]+.83*gear["width"],"y":gear["y"]+.5*gear["height"],"id":1}
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
        page.evaluate("settle()")
    advance(15)
    assert readings()[2]==0 and readings()[0]>115
    if not args.baseline:
        result=cue.text_content()
        assert re.fullmatch(r"Touchdown · [1-9][0-9]{0,3} fpm",result),result
        print(result,flush=True)
    if not args.baseline:
        rev=button("Reverse thrust")
        assert rev.evaluate("(e,p)=>e.contains(document.elementFromPoint(p.x,p.y))",point)
        assert rev.get_attribute("aria-pressed")=="false"
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        page.evaluate("settle()")
        advance()
        reversed_on_lift=rev.get_attribute("aria-pressed")=="true"
        print("reverse after releasing a former gear contact",reversed_on_lift,flush=True)
        if args.touchdown_baseline:
            assert reversed_on_lift and not errors,errors
            page.close()
            return
        assert not reversed_on_lift
        tap("Flight menu")
        tap("Full panel")
        assert status.locator("small").text_content()=="Touchdown"
        assert status.locator("strong").text_content()==result.split(" · ")[1]
        tap("Flight view")
        assert cue.text_content()==result
    brake=page.locator(".toe-brake").bounding_box()
    held={"x":brake["x"]+.99*brake["width"],"y":brake["y"]+.5*brake["height"],"id":1}

    def pedal(down):
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart" if down else "touchEnd",
                                             "touchPoints":[held] if down else []})
        page.evaluate("settle()")

    def tap_with_brake(name):
        if args.large:
            r=button(name).bounding_box()
            # Touch the extra strip above or below the original 34px target.
            dy=2 if name=="Spoilers" else r["height"]-2
            contact={"x":r["x"]+r["width"]/2,"y":r["y"]+dy,"id":2}
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[held,contact]})
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[contact]})
            page.evaluate("settle()")
        else:
            deck["tap_while_holding"](page,cdp,[held],button(name))
        assert page.locator(".toe-brake").get_attribute("aria-valuenow")=="100",name

    pedal(True)
    tap_with_brake("Spoilers")
    tap_with_brake("Reverse thrust")
    pedal(False)
    thrust=page.get_by_role("slider",name="Thrust",exact=True)
    assert thrust.is_disabled()
    tap("Pause")
    if not args.baseline:
        assert not cue.count() and page.locator(".hud-message").text_content()=="Paused"
    assert not page.locator(".jet-rollout").count()
    tap("Resume")
    for name in ["Spoilers","Reverse thrust"]:
        assert button(name).get_attribute("aria-pressed")=="true"
    print("rollout",readings(),flush=True)
    for w,h in deck["SIZES"]:
        opened=check_view(w,h)
        advance(1,f"rollout-{w}x{h}")
        if not args.baseline:
            assert cue.text_content()==result
        print(w,h,opened,"percent clear",flush=True)
    check_view(400,320)
    pedal(True)
    for _ in range(20):
        advance(5)
        if readings()[0]<=56:
            break
    print("braking",readings(),flush=True)
    assert 40<=readings()[0]<=56 and not cue.count()
    tap_with_brake("Reverse thrust")
    assert thrust.is_enabled()
    # When slowing through 3 kt, Park takes the place of Rev. The old
    # contact must not engage the parking brake on release.
    for _ in range(20):
        advance(4)
        if readings()[0]<=9:
            break
    assert 3<readings()[0]<=9,readings()
    reverse=button("Reverse thrust").bounding_box()
    pending={"x":reverse["x"]+.5*reverse["width"],"y":reverse["y"]+.5*reverse["height"],"id":2}
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[held,pending]})
    page.evaluate("settle()")
    for _ in range(12):
        advance(2)
        if readings()[0]==0:
            break
    assert readings()[0]==0
    assert button("Park").evaluate("(e,p)=>e.contains(document.elementFromPoint(p.x,p.y))",pending)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[pending]})
    page.evaluate("settle()")
    advance()
    parked=button("Release park").is_visible()
    print("parked after releasing a former reverse contact",parked,flush=True)
    assert page.locator(".toe-brake").get_attribute("aria-valuenow")=="100"
    if args.baseline:
        assert parked and not errors,errors
        page.close()
        return
    assert not parked and button("Park").is_visible() and thrust.is_enabled()
    tap_with_brake("Park")
    assert button("Release park").is_visible()
    pedal(False)
    advance(2,"parked-400x320")
    for w,h in deck["SIZES"]:
        check_view(w,h)
    tap("Stow spoilers and reverse thrust")
    assert not page.locator(".jet-rollout").count() and button("Release park").is_visible()
    assert not page.locator(".sim-console").count()
    print("parked with spoilers stowed",readings(),flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--touchdown-baseline",action="store_true")
    cli.add_argument("--mixed-brake",action="store_true")
    cli.add_argument("--wet-turn",action="store_true")
    cli.add_argument("--asymmetric",action="store_true",help="Roll with one engine and correct with rudder")
    cli.add_argument("--reject",action="store_true")
    cli.add_argument("--liftoff",action="store_true",help="Recover thrust after the wheels leave the strip")
    cli.add_argument("--large",action="store_true")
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
