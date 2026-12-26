"""Measure touch rudder settings in both flight layouts without changing yoke travel."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

rudder = runpy.run_path(str(Path(__file__).with_name("check-rudder.py")))


def brakes(page, args, cdp, tap, panel, rudder_pedal):
    brake=page.locator(".toe-brake")
    slider=panel.get_by_role("slider",name="Brake at half travel",exact=True)
    def settings():
        tap("Flight menu")
        tap("Flight control settings")
        if args.baseline:
            assert not slider.count()
        else:
            panel.get_by_role("combobox",name="Go to setting").select_option(label="Brake response")
            assert slider.evaluate("e=>e===document.activeElement")

    def point(element,finger,position):
        rect=element.bounding_box()
        return {"id":finger, "x":rect["x"]+12+position*(rect["width"]-24),
                "y":rect["y"]+rect["height"]/2}

    def sample(expected,shot=None,cancel=False):
        def frame(render=False):
            page.evaluate("draw=>advanceGraphics([4,40,draw])",render)
            return [int(p.get_attribute("aria-valuenow")) for p in (brake,rudder_pedal)]
        def touch(kind,*points):
            cdp.send("Input.dispatchTouchEvent",{"type":"touch"+kind,"touchPoints":list(points)})
        yaw=point(rudder_pedal,1,.8)
        middle=point(brake,2,.5)
        touch("Start",yaw,middle)
        level=frame(bool(shot))
        assert abs(level[0]-expected)<=2 and level[1]>40,level
        if shot:
            page.screenshot(path=shot)
        # Overrides and touch drags follow independent paths.
        page.keyboard.down("x")
        assert frame()==[100,level[1]]
        page.keyboard.up("x")
        assert frame()==level
        touch("Move",yaw,point(brake,2,1.1))
        assert frame()==[100,level[1]]
        touch("Move",yaw,point(brake,2,-.05))
        assert frame()==[0,level[1]]
        touch("Move",yaw,middle)
        assert frame()==level
        touch("Cancel" if cancel else "End")
        assert frame()==[0,0]
        return level

    for jet in (False,True):
        name="jet" if jet else "aircraft"
        page.goto(f"http://127.0.0.1:{args.port}/{name}.html")
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        tap("Fly manually" if jet else "Runway")
        page.evaluate("stepFrame()")
        tap("Camera views")
        tap("Cockpit")
        settings()
        if args.baseline:
            tap("Done")
            print(name,"fixed pressure and rudder",sample(50),flush=True)
            continue
        assert int(slider.input_value())==(25 if jet else 50)
        slider.press("End")
        tap("Done")
        firm=sample(75,cancel=True)
        settings()
        slider.press("Home")
        tap("Done")
        tap("Flight menu")
        tap("Full panel")
        light=sample(25)
        tap("Flight view")
        print(name,"firm",firm,"full panel light",light,flush=True)
        for i,(w,h) in enumerate(rudder["SIZES"]):
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            shot=args.capture/f"{name}-taxi-{w}x{h}.png" if args.capture else None
            print(name,w,h,"brake and rudder",sample(25,shot,i%2==0),flush=True)
        if jet:
            settings()
            tap("Reset defaults")
            assert int(slider.input_value())==50
            tap("Done")
            assert 48<=sample(50)[0]<=52


def check(browser, args):
    page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status>=400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(rudder["layout"]["DRIVER"] + rudder["quality"]["PROBE"])
    pedal=page.locator(".rudder-pedal")
    panel=page.locator("dialog.flight-settings[open]")
    gain=panel.get_by_role("slider",name="Rudder sensitivity")
    dead=panel.get_by_role("slider",name="Rudder dead zone")

    def tap(name):
        b=page.get_by_role("button",name=name,exact=True)
        assert b.is_visible(),name
        b.tap()
        page.evaluate("settle()")

    if args.brakes:
        brakes(page,args,cdp,tap,panel,pedal)
        page.close()
        assert not errors,errors[:4]
        return

    def settings():
        tap("Flight menu")
        tap("Flight control settings")
        if args.baseline:
            assert not gain.count() and not dead.count()
            return
        panel.get_by_role("combobox",name="Go to setting").select_option(label="Rudder response")
        assert gain.evaluate("e=>e===document.activeElement")

    def sample(n, cancel=False):
        rect=pedal.bounding_box()
        p={"id":2,"x":rect["x"]+rect["width"]/2+n*(rect["width"]/2-12),
           "y":rect["y"]+rect["height"]/2}
        def send(kind,points):
            cdp.send("Input.dispatchTouchEvent",{"type":"touch"+kind,"touchPoints":points})
            page.evaluate("advanceGraphics([3,40,false])")
            return int(pedal.get_attribute("aria-valuenow"))
        yaw=send("Start",[p])
        assert send("Cancel" if cancel else "End",[])==0
        return yaw

    def preset(key,zone):
        settings()
        gain.press(key)
        dead.press(zone)
        page.evaluate("settle()")
        tap("Done")

    for jet in (False,True):
        name="jet" if jet else "aircraft"
        page.goto(f"http://127.0.0.1:{args.port}/{name}.html")
        page.locator(".sim-stage canvas").wait_for(state="attached")
        page.evaluate("document.fonts.ready")
        tap("Fly manually" if jet else "Runway")
        page.evaluate("stepFrame()")
        if args.baseline:
            settings()
            tap("Done")
            print(name,"fixed 50% pedal",sample(.5),flush=True)
            continue
        if jet:
            settings()
            assert float(gain.input_value())==2 and int(dead.input_value())==25
            tap("Done")
            assert sample(.2)==0
            print(name,"restored both settings",flush=True)
        else:
            assert 38<=sample(.5)<=43
        preset("Home","Home")
        slow=sample(.5)
        preset("End","Home")
        quick=sample(.5,True)
        print(name,"half travel at 0.5x and 2x",slow,quick,flush=True)
        assert 17<=slow<=21 and 64<=quick<=68
        preset("End","End")
        assert sample(.2)==sample(-.2)==0
        assert sample(1)==100 and sample(-1)==-100
        tap("Flight menu")
        tap("Full panel")
        assert sample(.2)==0
        assert 49<=sample(.5)<=55
        tap("Flight view")
        for w,h in rudder["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            assert sample(.2)==0
            assert -56<=sample(-.5,True)<=-48
            if args.capture:
                page.evaluate("advanceGraphics([1,40,true])")
            settings()
            for slider in (gain,dead):
                assert slider.evaluate("""s=>{
                  const b=s.getBoundingClientRect();
                  return b.left>=0 && b.right<=innerWidth &&
                    document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===s;
                }"""), (name,w,h,slider.get_attribute("aria-label"))
            print(name,w,h,"settings reachable",flush=True)
            if args.capture:
                page.screenshot(path=args.capture/f"{name}-rudder-{w}x{h}.png")
            if jet and (w,h)==rudder["SIZES"][-1]:
                tap("Reset defaults")
                assert float(gain.input_value())==1 and int(dead.input_value())==6
            tap("Done")
        if jet:
            assert 38<=sample(.5)<=43
    page.close()
    assert not errors,errors[:4]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--brakes",action="store_true",help="Test wheel brake response with rudder held")
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
