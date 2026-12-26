"""Adjust touch pedal pressure, then measure the live drivetrain in neutral."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

road=runpy.run_path(str(Path(__file__).with_name("check-road-view.py")))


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
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
