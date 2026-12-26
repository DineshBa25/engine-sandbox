"""Adjust the Skyhawk mixture without replacing the primary flight controls."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
SAFE = {(w,h):values for w,h,*values in flight["insets"]["VIEWS"]}


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,is_mobile=True,
                          reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(flight["layout"]["DRIVER"]+flight["quality"]["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/aircraft.html")
    page.locator(".flight-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button",name=name,exact=True)

    def tap(name):
        button(name).tap(timeout=30000)
        page.evaluate("settle()")

    def advance(n=4,render=False):
        page.evaluate("a=>advanceGraphics(a)",[n,60,render])

    def touch(action,*points):
        cdp.send("Input.dispatchTouchEvent",{"type":"touch"+action,"touchPoints":list(points)})
        page.evaluate("settle()")

    def point(locator,index,x):
        box=locator.bounding_box()
        return {"x":box["x"]+box["width"]*x,"y":box["y"]+box["height"]*.5,"id":index}

    def readings():
        return [float(text.split()[0]) for text in page.locator(".mixture-readings span").all_inner_texts()]

    if args.park:
        page.evaluate("stepFrame()")
        tap("Runway")
        page.evaluate("stepFrame()")
        pedal=page.locator(".toe-brake")
        throttle=page.get_by_role("slider",name="Throttle",exact=True)
        mixture=page.get_by_role("slider",name="Mixture",exact=True)
        tap("Camera views")
        tap("Cockpit")
        tap("Start engine")
        for large in (False,True):
            if large:
                tap("Flight menu")
                tap("Flight control settings")
                for name in ("Larger flight controls","Swap yoke side"):
                    page.get_by_role("checkbox",name=name,exact=True).check()
                tap("Done")
            for i,(w,h) in enumerate(flight["SIZES"]):
                page.set_viewport_size({"width":w,"height":h})
                page.evaluate("settle()")
                advance()
                tap("Release park")
                tap("Flight menu")
                tap("Adjust mixture")
                mixture.fill("0")
                advance()
                tap("Close mixture")
                assert button("Set full rich").is_visible()
                if args.baseline:
                    assert not button("Park").count()
                    tap("Flight menu")
                    tap("Full panel")
                    assert button("Parking brake").get_attribute("aria-pressed")=="false"
                    print("Park missing in Flight view after cutoff with parking brake off",flush=True)
                    page.close()
                    assert not errors,errors
                    return
                previous=throttle.bounding_box()
                held=point(pedal,1,.9)
                touch("Start",held)
                advance()
                pressure=int(pedal.get_attribute("aria-valuenow"))
                assert pressure>=80
                def check_pair(action):
                    view=page.evaluate(flight["SIGHT"],[0]*4)
                    assert not view["errors"] and not view["horizon"],view
                    assert previous==throttle.bounding_box()
                    for label in ("Park",action):
                        box=button(label).bounding_box()
                        assert box["width"]>=(44 if large else 36) and box["height"]>=(44 if large else 32),box
                    return view["open"]

                def second(label):
                    flight["tap_while_holding"](page,cdp,[held],button(label))
                    advance()
                    assert int(pedal.get_attribute("aria-valuenow"))==pressure

                room=check_pair("Set full rich")
                if args.capture and large:
                    advance(1,True)
                    page.screenshot(path=args.capture/f"cutoff-{w}x{h}.png")
                if i%2:
                    second("Set full rich")
                    check_pair("Start engine")
                    second("Start engine")
                    assert not button("Release park").count()
                    second("Park")
                else:
                    second("Park")
                    assert button("Set full rich").is_visible()
                    second("Set full rich")
                    second("Start engine")
                assert button("Release park").is_visible()
                touch("End")
                advance()
                assert pedal.get_attribute("aria-valuenow")=="0"
                print(w,h,"large",large,"brake",pressure,"open",room,flush=True)
        page.close()
        assert not errors,errors[:5]
        return

    tap("Runway")
    tap("Flight menu")
    mixture=page.get_by_role("slider",name="Mixture",exact=True)
    throttle=page.get_by_role("slider",name="Throttle",exact=True)
    if args.baseline:
        assert not button("Adjust mixture").count() and not mixture.count()
        tap("Full panel")
        assert mixture.is_visible()
        print("Mixture only available in Full panel")
        page.close()
        assert not errors,errors
        return
    tap("Flight menu")
    page.evaluate("stepFrame()")
    tap("Start engine")
    throttle.fill("34")
    advance(40)
    yoke=page.locator(".flight-stick")
    rudder=page.locator(".rudder-pedal")
    sheet=page.locator(".hud-mixture")
    for i,(w,h) in enumerate(flight["SIZES"]):
        insets=SAFE.get((w,h),[0]*4)
        page.set_viewport_size({"width":w,"height":h})
        cdp.send("Emulation.setSafeAreaInsetsOverride",{
            "insets":dict(zip(["top","right","bottom","left"],insets))})
        page.evaluate("settle()")
        advance()
        axes=[point(yoke,1,.82),point(rudder,2,.8)]
        original=throttle.bounding_box()
        touch("Start",*axes)
        advance(18)
        for name in ["Flight menu","Adjust mixture"]:
            flight["tap_while_holding"](page,cdp,axes,button(name))
        assert not page.locator(".hud-menu").is_visible()
        assert sheet.is_visible() and throttle.bounding_box()==original
        assert int(throttle.input_value())==34 and not page.locator(".flight-deck").count()
        start=point(mixture,3,.6)
        touch("Start",*axes,start)
        advance(24)
        low=int(mixture.input_value())
        lean=readings()
        touch("Move",*axes,point(mixture,3,.86))
        advance(30,bool(args.capture))
        rich=readings()
        high=int(mixture.input_value())
        view=page.evaluate(flight["SIGHT"],insets)
        print(w,h,low,high,lean,rich,view,flush=True)
        assert 50<low<70 and 80<high<96 and lean[0]<rich[0] and 0<lean[1]<rich[1]
        assert not view["errors"] and not view["horizon"],view
        assert sheet.evaluate("""s=>[...s.querySelectorAll('button,span,output,.mixture-readings')].every(
            el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1)""")
        if args.capture:
            page.screenshot(path=args.capture/f"mixture-{w}x{h}.png")
        touch("End",point(mixture,3,.86))
        assert yoke.locator("i").evaluate("e=>parseFloat(e.style.left)")>65
        assert int(rudder.get_attribute("aria-valuenow"))>40
        flight["tap_while_holding"](page,cdp,axes,button("Close mixture"))
        assert not sheet.count() and int(throttle.input_value())==34
        touch("End")
        advance(16)
        tap("Flight menu")
        assert str(high)+"%" in button("Adjust mixture").inner_text()
        tap("Adjust mixture")
        assert int(mixture.input_value())==high
        tap("Close mixture")

    tap("Flight menu")
    tap("Flight control settings")
    page.get_by_role("checkbox",name="Fine lever control").check()
    tap("Done")
    tap("Flight menu")
    tap("Adjust mixture")
    fine=sheet.locator("label.fine-lever")
    held=point(fine,1,.72)
    touch("Start",held)
    assert int(mixture.input_value())==high
    touch("Move",dict(held,x=held["x"]-24))
    touch("End")
    assert int(mixture.input_value())==high-10
    throttle.fill("24")
    assert sheet.is_visible() and int(mixture.input_value())==high-10
    mixture.fill("5")
    advance(30)
    assert button("Set full rich").is_enabled() and readings()[1]==0
    tap("Set full rich")
    assert int(mixture.input_value())==100 and button("Start engine").is_visible()
    assert int(throttle.input_value())==24
    tap("Pause")
    assert not sheet.count()
    tap("Resume")
    tap("Flight menu")
    tap("Full panel")
    assert int(mixture.input_value())==100 and int(throttle.input_value())==24
    assert page.locator(".flight-slider input").evaluate_all("""inputs=>inputs.length===3 &&
        inputs.every(el=>getComputedStyle(el).backgroundImage!=='none' &&
          el.clientWidth>el.parentElement.clientWidth*.9)""")
    print("Fine lever, cutoff, separate ignition, pause and full panel passed",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--park",action="store_true",help="Park after mixture cutoff without leaving Flight view")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
