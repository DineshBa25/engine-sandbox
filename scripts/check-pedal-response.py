"""Adjust touch pedal pressure, then measure the live drivetrain in neutral."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

road=runpy.run_path(str(Path(__file__).with_name("check-road-view.py")))


def fine_keys(page,advance,args):
    def readings():
        return page.evaluate("""()=>[".road-pedal.throttle",".road-pedal.brake",".road-wheel"]
          .map(selector=>Number(document.querySelector(selector).ariaValueNow))""")

    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    sizes=[(400,320)] if args.baseline else road["SIZES"]
    for i,(w,h) in enumerate(sizes):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        first,second=("ShiftLeft","ShiftRight") if i%2==0 else ("ShiftRight","ShiftLeft")
        page.keyboard.down(first)
        page.keyboard.down("KeyW")
        assert advance(18)[:3]==[30,0,"N"]
        page.keyboard.down(second)
        page.keyboard.up(first)
        page.keyboard.down("KeyA")
        gas=advance(18,bool(args.capture))
        if not args.baseline:
            assert readings()==[30,0,-50],readings()
        if args.capture:
            view=page.evaluate(road["SIGHT"],[0]*4)
            assert not view["errors"] and not view["center"],view
            page.screenshot(path=args.capture/f"fine-{w}x{h}.png")
        page.keyboard.down("KeyS")
        brake=advance(18)
        if not args.baseline:
            assert readings()==[0,32,-50],readings()
        print(w,h,"released",first,"gas",gas,"brake",brake,flush=True)
        assert gas[:3]==[100 if args.baseline else 30,0,"N"],gas
        assert brake[:3]==[0,100 if args.baseline else 32,"N"],brake
        page.keyboard.up("KeyW")
        page.keyboard.up(second)
        assert advance(12)[:2]==[0,100]
        if not args.baseline:
            assert readings()==[0,100,-100],readings()
        page.keyboard.up("KeyS")
        page.keyboard.up("KeyA")
        assert advance(8)[:2]==[0,0]
        assert readings()==[0,0,0],readings()

    if not args.baseline:
        # A focused pedal steps from its own position even when W supplies
        # more gas. Letting go of W must reveal just the single arrow step.
        page.locator(".road-pedal.throttle").focus()
        page.keyboard.down("KeyW")
        page.keyboard.down("ArrowUp")
        assert advance(14)[:2]==[100,0] and readings()==[100,0,0]
        page.keyboard.up("KeyW")
        assert advance(18)[:2]==[5,0] and readings()==[5,0,0],readings()
        page.keyboard.up("ArrowUp")
        assert advance(8)[:2]==[0,0] and readings()==[0,0,0]
        print("Focused gas slider recovered its 5% step after W",flush=True)


def stick_drift(page,session,tap,advance,capture):
    stick=page.locator(".road-stick")
    zone=page.get_by_role("slider",name="Gas and brake dead zone",exact=True)

    def touch(action,*points):
        session.send("Input.dispatchTouchEvent",{"type":"touch"+action,"touchPoints":list(points)})
        page.evaluate("settle()")

    def center(element,finger):
        box=element.bounding_box()
        return dict(id=finger,x=box["x"]+box["width"]/2,y=box["y"]+box["height"]/2)

    def pressure():
        return page.evaluate("()=>[...document.querySelectorAll('.road-pedal')].map(e=>+e.ariaValueNow)")

    def steer(w,h,wide):
        gas=center(page.locator(".road-pedal.throttle"),1)
        start=center(stick,2)
        right=dict(start,x=start["x"]+25,y=start["y"]+10)
        touch("Start",gas)
        touch("Start",gas,start)
        assert pressure()==[0,50],pressure()
        touch("Move",gas,right)
        assert stick.locator("i").evaluate("e=>parseFloat(e.style.left)>55")
        brake,power=pressure()
        state=advance(18,bool(capture and wide))
        assert state[2]=="N" and abs(state[0]-power)<=2 and abs(state[1]-brake)<=2,state
        print(w,h,"wide" if wide else "default","10 px drift",state,flush=True)
        if wide:
            assert [brake,power]==[0,50]
            if capture:
                view=page.evaluate(road["SIGHT"],[0]*4)
                assert not view["errors"] and not view["center"],view
                page.screenshot(path=capture/f"stick-{w}x{h}.png")
        else:
            assert brake>0 and power==0
        down=dict(right,y=start["y"]+stick.bounding_box()["height"]/2-2)
        touch("Move",gas,down)
        assert pressure()==[100,0],pressure()
        touch("Move",gas,start)
        assert pressure()==[0,0],pressure()
        touch("End")
        assert pressure()==[0,0]
        # With the pedal released the stick still has both full stops.
        touch("Start",start)
        touch("Move",dict(start,y=2*start["y"]-down["y"]))
        assert pressure()==[0,100],pressure()
        touch("End")

    tap("Driving controls")
    assert not zone.count()
    joystick=page.get_by_role("checkbox",name="One-thumb driving",exact=True)
    joystick.check()
    assert zone.input_value()=="16"
    tap("Done")
    steer(400,320,False)
    tap("Driving controls")
    zone.evaluate("e=>e.scrollIntoView({block:'center'})")
    page.evaluate("settle()")
    b=zone.bounding_box()
    page.touchscreen.tap(b["x"]+b["width"]-2,b["y"]+b["height"]/2)
    page.evaluate("settle()")
    assert zone.input_value()=="40"
    tap("Done")
    assert page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1')).stickDeadZone")==40
    if capture:
        capture.mkdir(parents=True,exist_ok=True)
    for w,h in road["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        steer(w,h,True)
    tap("Driving controls")
    assert zone.input_value()=="40"
    tap("Reset defaults")
    assert not zone.count()
    joystick.check()
    assert zone.input_value()=="16"
    tap("Done")


def relative_gas(page,session,advance,preferences,tap,slide,args):
    def pedal(axis,position,identifier):
        box=page.locator(".road-pedal."+axis).bounding_box()
        return dict(id=identifier,x=box["x"]+box["width"]/2,y=box["y"]+box["height"]*position)

    def touch(event,*points):
        session.send("Input.dispatchTouchEvent",{"type":"touch"+event,"touchPoints":list(points)})
        page.evaluate("settle()")

    def gas():
        return int(page.locator(".road-pedal.throttle").get_attribute("aria-valuenow"))

    preferences()
    setting=page.get_by_role("checkbox",name="Drag from current gas pressure",exact=True)
    assert not setting.is_checked()
    setting.check()
    page.get_by_role("checkbox",name="Hold throttle after release").check()
    tap("Done")
    assert page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1')).relativeThrottle")

    for w,h in road["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        start=pedal("throttle",.8,1)
        touch("Start",start)
        assert gas()==0,gas()
        touch("Move",dict(start,y=start["y"]-66))
        touch("End")
        assert abs(gas()-50)<=1,gas()
        held=gas()
        # Pick the pedal back up near full travel. Touching here in direct
        # mode applies full power. Relative mode should still be at half.
        top=pedal("throttle",.08,1)
        touch("Start",top)
        state=advance(18,bool(args.capture))
        print(w,h,"held",held,"second contact",gas(),state,flush=True)
        assert gas()==held and abs(state[0]-held)<=1 and state[1:3]==[0,"N"]
        if args.capture:
            view=page.evaluate(road["SIGHT"],[0]*4)
            assert not view["errors"] and not view["center"],view
            page.screenshot(path=args.capture/f"pressure-{w}x{h}.png")
        touch("Move",dict(top,y=h-4))
        assert gas()==0
        touch("End")
        touch("Start",start)
        full=dict(start,y=start["y"]-140)
        touch("Move",full)
        assert gas()==100,gas()
        touch("End")
        touch("Start",top)
        brake=pedal("brake",.5,3)
        touch("Start",top,brake)
        stopped=advance(18)
        assert stopped[0]==0 and abs(stopped[1]-50)<=2,stopped
        touch("End",brake)
        touch("Move",dict(top,y=top["y"]-20))
        assert gas()==0 and advance(8)[:2]==[0,0]
        touch("End")
    preferences()
    assert setting.is_checked()
    tap("Reset defaults")
    assert not setting.is_checked()
    tap("Done")
    slide("throttle",100,y=.08)
    print("Second-finger braking, fresh contact, full travel and direct-mode reset passed",flush=True)


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(road["layout"]["DRIVER"]+road["quality"]["PROBE"]+
                         "window.addEventListener('engine:drivetrain',e=>window.car=e.detail)")
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-tape").wait_for()
    page.evaluate("document.fonts.ready")
    session=page.context.new_cdp_session(page)

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap(timeout=25000)
        page.evaluate("settle()")

    def advance(n,draw=False):
        page.evaluate("v=>advanceGraphics(v)",[n,70,draw])
        return page.evaluate("()=>[car.throttle,car.brake,car.transmission,Math.round(car.engineRpm)]")

    def slide(axis,expected,hold=False,y=.5,photo=None):
        element=page.locator(".road-pedal."+axis)
        b=element.bounding_box()
        session.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[
            dict(id=1,x=b["x"]+b["width"]/2,y=b["y"]+b["height"]*y)]})
        page.evaluate("settle()")
        read=int(element.get_attribute("aria-valuenow"))
        assert abs(read-expected)<=2,(axis,expected,read)
        state=advance(18,bool(photo))
        assert state[2]=="N" and abs(state[0 if axis=="throttle" else 1]-read)<=2,(axis,read,state)
        if axis=="brake":
            assert state[0]==0,state
        if photo:
            view=page.evaluate(road["SIGHT"],[0]*4)
            assert not view["errors"] and not view["center"],view
            page.screenshot(path=photo)
        session.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        page.evaluate("settle()")
        assert int(element.get_attribute("aria-valuenow"))==(read if hold else 0)
        return state

    def preferences():
        tap("Driving controls")
        dialog=page.locator('dialog.pad-settings[open]')
        dialog.get_by_role("combobox",name="Go to setting").select_option(label="Pedal response")
        page.evaluate("settle()")
        return [dialog.get_by_role("slider",name=k,exact=True) for k in ("Gas at half travel","Brake at half travel")]

    page.evaluate("stepFrame()")
    tap("Switch to manual")
    advance(4)
    tap("Downshift")
    advance(4)
    tap("Start engine")
    assert advance(40)[3]>500
    if args.stick or args.fine_keys or args.relative_gas:
        if args.relative_gas:
            relative_gas(page,session,advance,preferences,tap,slide,args)
        elif args.stick:
            stick_drift(page,session,tap,advance,args.capture)
        else:
            fine_keys(page,advance,args)
        page.close()
        assert not errors,errors[:4]
        return
    for axis in ("throttle","brake"):
        print("default",axis,slide(axis,50),flush=True)
    gas,brake=preferences()
    assert gas.input_value()==brake.input_value()=="50"
    for control,fraction,value in [(gas,.01,"25"),(brake,.99,"75")]:
        control.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.evaluate("settle()")
        box=control.bounding_box()
        page.touchscreen.tap(box["x"]+fraction*box["width"],box["y"]+box["height"]/2)
        page.evaluate("settle()")
        assert control.input_value()==value,(control.input_value(),value)
    page.get_by_role("checkbox",name="Hold throttle after release").check()
    tap("Done")
    saved=page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1'))")
    assert saved["gasMidpoint"]==25 and saved["brakeMidpoint"]==75 and saved["holdThrottle"]
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    for w,h in road["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        photo=args.capture/f"gas-{w}x{h}.png" if args.capture else None
        power=slide("throttle",25,True,photo=photo)
        assert advance(4)[0]==power[0]
        stop=slide("brake",75)
        assert advance(6)[:2]==[0,0]
        print(w,h,"half gas",power,"half brake",stop,flush=True)
    slide("throttle",100,True,y=.01)
    slide("brake",100,y=.01)
    gas,brake=preferences()
    assert gas.input_value()=="25" and brake.input_value()=="75"
    tap("Reset defaults")
    assert gas.input_value()==brake.input_value()=="50"
    tap("Done")
    slide("throttle",50)
    slide("brake",50)
    page.close()
    assert not errors,errors[:4]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    mode=cli.add_mutually_exclusive_group()
    mode.add_argument("--relative-gas",action="store_true",help="Touch a held gas pedal and move from its current pressure")
    mode.add_argument("--stick",action="store_true",help="Measure joystick drift with the gas pedal held")
    mode.add_argument("--fine-keys",action="store_true",help="Keep fine pressure while either Shift key is held")
    cli.add_argument("--baseline",action="store_true",help="Expect the old two-Shift release fault")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
