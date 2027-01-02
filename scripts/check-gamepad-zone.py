"""Adjust the controller dead zone by touch, then resume with simulated stick drift."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check(browser, args, mode):
    road = mode == "road"
    page = browser.new_page(viewport={"width":400, "height":320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    route = "?city&vehicle=integra" if road else mode+".html"
    page.goto(f"http://127.0.0.1:{args.port}/{route}")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    def settings():
        if road:
            tap("Driving controls")
        else:
            if not page.get_by_role("button",name="Flight control settings").is_visible():
                tap("Flight menu")
            tap("Flight control settings")

    def step(frames=6):
        page.evaluate("n=>advanceGraphics([n,60,false])",frames)
        return page.locator(".drive-pad" if road else ".flight-stick").get_attribute("data-controller")

    if not road:
        tap("Runway" if mode=="aircraft" else "Fly manually")
    page.evaluate("stepFrame()")
    if road:
        tap("Parking brake")
    page.evaluate("""()=>{
        const pad=navigator.getGamepads()[0];
        pad.axes[0]=.19;
        pad.axes[1]=-.18;
        pad.axes[3]=-.19;
    }""")
    settings()
    zone = page.get_by_role("slider",name="Gamepad stick dead zone")
    trigger = page.get_by_role("slider",name="Gamepad trigger dead zone")
    assert not zone.count() and not trigger.count()
    tap("Connect gamepad")
    assert zone.input_value()=="12" and trigger.input_value()=="4"
    # Both calibration rows should be usable straight after connecting,
    # even in a 400 x 320 viewport with the title and footer pinned.
    for slider in (zone,trigger):
        assert slider.evaluate("""e=>{
            const dialog=e.closest('dialog'), r=e.getBoundingClientRect();
            const title=dialog.querySelector('header').getBoundingClientRect();
            const footer=dialog.querySelector('footer').getBoundingClientRect();
            return r.top>=title.bottom && r.bottom<=footer.top && r.width>=180 && r.height>=44 &&
                e.ariaValueText===e.value+'%' && [.05,.5,.95].every(x=>
                    document.elementFromPoint(r.left+x*r.width,r.top+r.height/2)===e);
        }"""),(mode,slider.bounding_box())
    tap("Done")
    assert step()=="centering"
    settings()
    zone.evaluate("e=>e.scrollIntoView({block:'center'})")
    page.evaluate("settle()")
    box=zone.bounding_box()
    page.touchscreen.tap(box["x"]+box["width"]*.71, box["y"]+box["height"]/2)
    page.evaluate("settle()")
    setting=int(zone.input_value())
    print(mode,"slider",setting,flush=True)
    assert 20<=setting<=23
    key="sim.road-controls.v1" if road else "sim.flight-controls.v1"
    assert page.evaluate("key=>JSON.parse(localStorage.getItem(key)).gamepadZone",key)==setting
    measured=zone
    if args.triggers:
        # Released triggers on a worn pad can still report small values.
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.buttons[6].value=.075;
            pad.buttons[7].value=.085;
        }""")
        tap("Done")
        assert step()=="centering"
        settings()
        measured=trigger
        trigger.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.evaluate("settle()")
        box=trigger.bounding_box()
        page.touchscreen.tap(box["x"]+box["width"]*.55,box["y"]+box["height"]/2)
        page.evaluate("settle()")
        dead=int(trigger.input_value())
        assert 10<=dead<=12,dead
        assert int(zone.input_value())==setting
        assert page.evaluate("key=>JSON.parse(localStorage.getItem(key)).triggerZone",key)==dead
        print(mode,"trigger slider",dead,flush=True)
    if args.capture:
        for w,h in flight["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            measured.evaluate("e=>e.scrollIntoView({block:'center'})")
            page.evaluate("settle()")
            hit=measured.evaluate("""e=>{
                const b=e.getBoundingClientRect();
                return b.width>=180 && b.left>=0 && b.right<=innerWidth &&
                  [.05,.5,.95].every(x=>document.elementFromPoint(b.x+b.width*x,b.y+b.height/2)===e);
            }""")
            assert hit,(mode,w,h,measured.bounding_box())
            page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
        page.set_viewport_size({"width":400,"height":320})
        page.evaluate("settle()")
    page.evaluate("navigator.getGamepads()[0].buttons[7].value=.17")
    tap("Done")
    assert step()=="centering"
    if args.triggers:
        def pressure(side, value):
            page.evaluate("a=>navigator.getGamepads()[0].buttons[a[0]].value=a[1]",[side,value])
            assert step(10)=="active"
            if road:
                return [int(page.locator(".road-pedal."+axis).get_attribute("aria-valuenow"))
                        for axis in ["brake","throttle"]]
            return int(page.locator(".rudder-pedal").get_attribute("aria-valuenow"))
        midpoint=(1+dead/100)/2
        assert pressure(7,.085)==([0,0] if road else 0)
        right=pressure(7,midpoint)
        assert right==([0,50] if road else 50),right
        assert pressure(7,1)==([0,100] if road else 100)
        assert pressure(7,.085)==([0,0] if road else 0)
        left=pressure(6,midpoint)
        assert left==([50,0] if road else -50),left
        assert pressure(6,1)==([100,0] if road else -100)
        assert pressure(6,.075)==([0,0] if road else 0)
        print(mode,"half trigger commands",left,right,"full travel passed",flush=True)
    else:
        page.evaluate("navigator.getGamepads()[0].buttons[7].value=0")
    assert step()=="active"
    axis = "()=>+document.querySelector('.road-wheel').ariaValueNow" if road else (
        "()=>parseFloat(document.querySelector('.flight-stick i').style.left)")
    assert page.evaluate(axis)==(0 if road else 50)
    if not road:
        power=page.locator(".hud-power input")
        start=power.input_value()
        assert step(16)=="active" and power.input_value()==start
    edge=(setting+(100-setting)*.04)/100
    page.evaluate("x=>navigator.getGamepads()[0].axes[0]=-x",edge)
    assert step(14)=="active"
    correction=page.evaluate(axis)
    print(mode,"small correction",correction,flush=True)
    assert (-4<=correction<=-1 if road else 48<=correction<49.5)
    page.evaluate("navigator.getGamepads()[0].axes[0]=-1")
    assert step(14)=="active"
    value=page.evaluate(axis)
    print(mode,"full left",value,flush=True)
    assert value<=(-97 if road else 14)
    settings()
    assert int(zone.input_value())==setting
    tap("Reset defaults")
    tap("Connect gamepad")
    assert zone.input_value()=="12" and trigger.input_value()=="4"
    tap("Done")
    assert step()=="centering"
    assert not errors,errors[:5]
    page.close()


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--triggers",action="store_true",help="Calibrate residual trigger input by touch")
    cli.add_argument("--mode",choices=["road","aircraft","jet"],required=True)
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args,args.mode)
        finally:
            browser.close()
