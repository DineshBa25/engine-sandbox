"""Return from Choose aircraft with a deflected gamepad or a tilted phone."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))


def check_compact_tilt(page,args,mode,tap):
    cdp=page.context.new_cdp_session(page)
    tools=page.locator(".tilt-tools")
    center=page.get_by_role("button",name="Recenter tilt",exact=True)
    yoke=page.get_by_role("button",name="Use touch yoke",exact=True)
    rudder=page.locator(".rudder-pedal")

    # Use the frame clock for motion as well. A slow software raster can
    # take longer than an entire sensor timeout between two rendered poses.
    page.evaluate("""()=>{
        clock=performance.now();
        performance.now=()=>clock;
    }""")

    def sample(draw=False):
        page.evaluate("v=>advanceGraphics([12,70,v])",draw)
        assert tools.count()==1,("tilt unavailable",mode,page.viewport_size)
        return tools.locator("circle").last.evaluate("e=>[+e.getAttribute('cx'),+e.getAttribute('cy')]")

    def neutral():
        # The Skyhawk yoke displays simulated surface motion. Its response
        # approaches the new command smoothly, even after a sensor reset.
        dot=sample()
        assert max(abs(v-12) for v in dot)<.1,dot

    def measure():
        sight=page.evaluate(flight["SIGHT"],[0]*4)
        assert not sight["errors"] and not sight["horizon"],sight
        return sight["open"]

    page.evaluate("permission='granted'")
    tap("Enable tilt")
    page.get_by_role("slider",name="Tilt smoothing").press("Home")
    page.evaluate("pose(0,0)")
    tap("Recenter")
    if mode=="jet":
        for name in ["Swap yoke side","Larger flight controls"]:
            page.get_by_role("checkbox",name=name,exact=True).check()
    tap("Done")
    page.evaluate("advanceGraphics([4,70,false])")
    assert page.locator(".flight-stick").get_attribute("data-tilt")=="true"
    sizes=flight["SIZES"] if args.capture else [(400,320)]
    open_area={}
    for w,h in sizes:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        open_area[w,h]=measure()
    tap("Flight menu")
    tap("Flight control settings")
    page.get_by_role("checkbox",name="Compact tilt controls",exact=True).check()
    tap("Done")
    assert page.evaluate("JSON.parse(localStorage.getItem('sim.flight-controls.v1')).compactTilt")
    for w,h in sizes:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        page.evaluate("pose(0,0)")
        tap("Recenter tilt")
        neutral()
        page.evaluate("pose(15,17)")
        moved=sample(bool(args.capture))
        assert min(moved)>13,moved
        for button in [center,yoke]:
            box=button.bounding_box()
            assert min(box["width"],box["height"])>=44,box
        assert (tools.bounding_box()["x"]>rudder.bounding_box()["x"])==(mode=="jet")
        assert not page.locator(".flight-stick").count()
        current=measure()
        assert current>open_area[w,h],(w,h,current,open_area[w,h])
        print(mode,w,h,open_area[w,h],current,flush=True)
        if args.capture:
            page.screenshot(path=args.capture/f"{mode}-tilt-{w}x{h}.png")
    r=rudder.bounding_box()
    contact={"id":1,"x":r["x"]+r["width"]*.91,"y":r["y"]+r["height"]*.5}
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[contact]})
    sample()
    pressure=int(rudder.get_attribute("aria-valuenow"))
    assert pressure>60
    flight["tap_while_holding"](page,cdp,[contact],center)
    neutral()
    assert int(rudder.get_attribute("aria-valuenow"))==pressure
    page.evaluate("pose(0,0)")
    assert max(sample())<11
    flight["tap_while_holding"](page,cdp,[contact],yoke)
    page.evaluate("advanceGraphics([8,60,false])")
    assert not tools.count() and page.locator(".flight-stick").get_attribute("data-tilt")=="false"
    assert int(rudder.get_attribute("aria-valuenow"))==pressure
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
    page.evaluate("advanceGraphics([5,60,false])")
    assert int(rudder.get_attribute("aria-valuenow"))==0
    print(mode,"recenter and touch handoff preserved",pressure,"% rudder",flush=True)

    # Check loss separately from the explicit handoff. A fresh session has
    # to return to a centered touch yoke after the final sensor sample.
    tap("Flight menu")
    tap("Flight control settings")
    tap("Enable tilt")
    page.get_by_role("button",name="Recenter",exact=True).wait_for(timeout=15000)
    tap("Done")
    page.evaluate("pose(0,0)")
    tap("Recenter tilt")
    page.evaluate("pose(15,17)")
    assert min(sample())>13
    page.evaluate("clearInterval(samples);sendPose();clock+=2000")
    page.locator('.flight-stick[data-tilt="false"]').wait_for(timeout=15000)
    page.evaluate("advanceGraphics([12,70,false])")
    position=page.locator(".flight-stick i").evaluate("e=>[parseFloat(e.style.left),parseFloat(e.style.top)]")
    assert all(abs(v-50)<1 for v in position),position
    print(mode,"signal loss restored touch",position,flush=True)


def check_tilt(page, args, mode, tap):
    def yoke(draw=False):
        page.evaluate("v=>advanceGraphics([12,70,v])", draw)
        assert page.locator(".flight-stick").get_attribute("data-tilt") == "true"
        return page.locator(".flight-stick i").evaluate(
            "e=>[parseFloat(e.style.left),parseFloat(e.style.top)]")

    page.evaluate("permission='granted'")
    tap("Enable tilt")
    page.get_by_role("slider", name="Tilt smoothing").press("Home")
    page.evaluate("pose(0,0)")
    tap("Recenter")
    tap("Done")
    assert all(abs(v-50)<1 for v in yoke())
    page.evaluate("pose(-13,-16)")
    original = yoke()
    assert max(original) < 40, original
    tap("Flight menu")
    tap("Aircraft")
    # The pilot holds the phone at another angle while reading the selector.
    page.evaluate("pose(15,17)")
    page.evaluate("advanceGraphics([4,70,false])")
    tap("Close aircraft selector")
    if page.locator(".hud-menu").is_visible():
        tap("Flight menu")
    resumed = yoke()
    print(mode, "tilt before selector", original, "resumed", resumed, flush=True)
    if args.baseline:
        assert min(resumed) > 60, resumed
        return
    assert all(abs(v-50)<1 for v in resumed), resumed
    for w, h in flight["SIZES"] if args.capture else [(400, 320)]:
        page.set_viewport_size({"width": w, "height": h})
        page.evaluate("settle()")
        page.evaluate("pose(15,17)")
        held = yoke(bool(args.capture))
        assert all(abs(v-50)<1 for v in held), held
        sight = page.evaluate(flight["SIGHT"], [0]*4)
        assert not sight["errors"] and not sight["horizon"], sight
        if args.capture:
            page.screenshot(path=args.capture / f"{mode}-tilt-{w}x{h}.png")
    page.evaluate("pose(2,1)")
    moved = yoke()
    print(mode, "fresh movement", moved, flush=True)
    assert max(moved) < 40, moved
    page.locator(".flight-stick").tap()
    page.evaluate("advanceGraphics([12,70,false])")
    assert page.locator(".flight-stick").get_attribute("data-tilt") == "false"


def check_shoulders(page,args,mode,tap,step):
    tap("Flaps and trim")
    label=page.locator(".hud-adjust .step").first

    def shoulders(*keys):
        page.evaluate("""keys=>{
            const {buttons}=navigator.getGamepads()[0];
            for(const n of [4,5]){
                buttons[n].pressed=keys.includes(n);
                buttons[n].value=+buttons[n].pressed;
            }
        }""",list(keys))
        assert step()[0]=="active"
        return label.text_content()

    original=shoulders()
    changed=shoulders(5)
    assert original!=changed
    assert shoulders(4,5)==changed
    for w,h in flight["SIZES"] if args.capture else [(400,320)]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        step(bool(args.capture))
        if not page.locator(".hud-adjust").is_visible():
            tap("Flaps and trim")
        assert label.text_content()==changed
        sight=page.evaluate(flight["SIGHT"],[0]*4)
        assert not sight["errors"] and not sight["horizon"],sight
        if args.capture:
            page.screenshot(path=args.capture/f"{mode}-flaps-{w}x{h}.png")
    assert shoulders(4)==changed
    assert shoulders()==changed
    assert shoulders(4)==original
    assert shoulders(4,5)==original
    assert shoulders(5)==original
    assert shoulders()==original
    print(mode,"opposing shoulders held",changed,"then fresh input restored",original,flush=True)


def check_trim(page,args,mode,tap,step):
    panel=page.locator(".controller-panel dl")
    row=panel.locator("div",has_text="D-pad")
    assert "Trim nose up / down" in row.inner_text()
    if args.capture:
        for w,h in flight["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            page.evaluate("advanceGraphics([3,70,true])")
            panel.evaluate("e=>e.scrollIntoView({block:'center'})")
            page.evaluate("settle()")
            assert row.evaluate("""e=>{
                const r=e.getBoundingClientRect(),dialog=e.closest("dialog");
                return r.top>=dialog.getBoundingClientRect().top &&
                  r.bottom<=dialog.querySelector("footer").getBoundingClientRect().top &&
                  e.scrollWidth<=e.clientWidth+1;
            }"""),(mode,w,h)
            page.screenshot(path=args.capture/f"{mode}-mapping-{w}x{h}.png")
        page.set_viewport_size({"width":400,"height":320})
        page.evaluate("settle()")

    def press(*keys):
        page.evaluate("""keys=>{
            const {buttons}=navigator.getGamepads()[0];
            for(const n of [12,13]){
                buttons[n].pressed=keys.includes(n);
                buttons[n].value=+buttons[n].pressed;
            }
        }""",list(keys))
        return step()[0]

    def value():
        label=page.locator(".hud-adjust .step").last.text_content()
        return float(label.split("Trim")[1].split("+")[0])

    page.evaluate("navigator.getGamepads()[0].buttons[12]={pressed:true,value:1}")
    tap("Done")
    assert step()[0]=="centering"
    tap("Flaps and trim")
    assert value()==0
    assert press()=="active"
    increment=.5 if mode=="jet" else .25
    press(12)
    assert value()==increment
    for _ in range(3):
        assert press(12)=="active" and value()==increment
    press(12,13)
    press(13)
    assert value()==increment
    press()
    press(13)
    assert value()==0
    press()
    press(13)
    assert value()==-increment
    print(mode,"trim detent",increment,"held input and opposing directions passed",flush=True)
    for w,h in flight["SIZES"] if args.capture else [(400,320)]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        step(bool(args.capture))
        if not page.locator(".hud-adjust").is_visible():
            tap("Flaps and trim")
        assert value()==-increment
        sight=page.evaluate(flight["SIGHT"],[0]*4)
        assert not sight["errors"] and not sight["horizon"],sight
        if args.capture:
            page.screenshot(path=args.capture/f"{mode}-trim-{w}x{h}.png")
    tap("Flaps and trim")
    press()
    tap("Flight menu")
    tap("Aircraft")
    page.evaluate("navigator.getGamepads()[0].buttons[12]={pressed:true,value:1}")
    tap("Close aircraft selector")
    if page.locator(".hud-menu").is_visible():
        tap("Flight menu")
    assert step()[0]=="centering"
    tap("Flaps and trim")
    assert value()==-increment
    assert press()=="active"
    press(12)
    assert value()==0
    print(mode,"trim rearmed after aircraft selector",flush=True)


def check_power(page, args, mode, tap):
    power = page.get_by_role("slider", name="Thrust" if mode=="jet" else "Throttle", exact=True)
    rudder = page.locator(".rudder-pedal")
    brake = page.locator(".toe-brake")
    cdp = page.context.new_cdp_session(page)

    def step(render=False):
        page.evaluate("draw=>advanceGraphics([5,60,draw])", render)
        assert page.locator(".flight-stick").get_attribute("data-controller")=="active"
        return int(power.input_value())

    def verify(w, h, capture):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        page.evaluate("""()=>{
            const p=navigator.getGamepads()[0];
            p.axes[3]=p.buttons[7].value=p.buttons[0].value=0;
        }""")
        step()
        power.press("Home")
        assert step()==0
        page.evaluate("""()=>{
            const p=navigator.getGamepads()[0];
            p.axes[3]=-1;
            p.buttons[7].value=.72;
            p.buttons[0].value=.68;
        }""")
        initial=step()
        assert 4<initial<18,initial
        track=power.bounding_box()
        x,y=track["x"]+track["width"]*.4,track["y"]+track["height"]/2
        if args.power=="fine":
            point={"id":1,"x":x,"y":y}
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
            cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{**point,"x":x+24}]})
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        else:
            page.touchscreen.tap(x,y)
        page.evaluate("settle()")
        chosen=int(power.input_value())
        assert initial<chosen<55,(initial,chosen)
        held=step(capture)
        yaw=int(rudder.get_attribute("aria-valuenow"))
        pressure=int(brake.get_attribute("aria-valuenow"))
        print(mode,args.power,w,h,"power",initial,chosen,held,"rudder",yaw,"brake",pressure,flush=True)
        assert yaw>50 and pressure>50
        if args.baseline:
            assert held>chosen+4
            return
        assert held==chosen
        if capture:
            page.screenshot(path=args.capture/f"{mode}-{w}x{h}.png")
        # Reversing before a centered sample must not reset ownership.
        page.evaluate("navigator.getGamepads()[0].axes[3]=1")
        assert step()==chosen
        page.evaluate("navigator.getGamepads()[0].axes[3]=.08")
        assert step()==chosen
        page.evaluate("navigator.getGamepads()[0].axes[3]=1")
        assert step()<chosen-3
        assert int(rudder.get_attribute("aria-valuenow"))==yaw
        assert int(brake.get_attribute("aria-valuenow"))==pressure

    for w,h in ([(400,320)] if args.baseline else flight["SIZES"]):
        verify(w,h,bool(args.capture))
    if not args.baseline:
        page.evaluate("""()=>{
            const p=navigator.getGamepads()[0];
            p.axes[3]=p.buttons[7].value=p.buttons[0].value=0;
        }""")
        tap("Flight menu")
        tap("Full panel")
        verify(400,320,False)
        verify(1366,768,False)


def check(browser, args, jet):
    mode = "jet" if jet else "aircraft"
    page = browser.new_page(viewport={"width": 400, "height": 320}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(flight["layout"]["DRIVER"] + flight["quality"]["PROBE"])
    if args.power=="fine":
        page.add_init_script("localStorage.setItem('sim.flight-controls.v1',JSON.stringify({fineLevers:true}))")
    if args.tilt or args.compact_tilt:
        motion = runpy.run_path(str(Path(__file__).with_name("check-motion.py")))
        page.add_init_script(motion["SENSORS"])
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()
        page.evaluate("settle()")

    def step(draw=False):
        page.evaluate("v=>advanceGraphics([4,70,v])", draw)
        return (page.locator(".flight-stick").get_attribute("data-controller"),
                int(page.locator(".rudder-pedal").get_attribute("aria-valuenow")),
                int(page.locator(".hud-power input").input_value()))

    def flaps():
        tap("Flaps and trim")
        value = page.locator(".hud-adjust .step").first.text_content()
        tap("Flaps and trim")
        return value

    tap("Fly manually" if jet else "Runway")
    page.evaluate("stepFrame()")
    tap("Flight menu")
    tap("Flight control settings")
    if args.tilt or args.compact_tilt:
        if args.compact_tilt:
            check_compact_tilt(page,args,mode,tap)
        else:
            check_tilt(page,args,mode,tap)
        page.close()
        assert not errors, errors[:5]
        return
    tap("Connect gamepad")
    if args.power and not args.baseline:
        hint=page.get_by_text("After moving the power slider", exact=False)
        hint.scroll_into_view_if_needed()
        assert hint.is_visible() and hint.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    if args.trim:
        check_trim(page,args,mode,tap,step)
        page.close()
        assert not errors,errors[:5]
        return
    tap("Done")
    assert step() == ("active", 0, 0)
    if args.power:
        check_power(page,args,mode,tap)
        page.close()
        assert not errors,errors[:5]
        return
    if args.shoulders:
        check_shoulders(page,args,mode,tap,step)
        page.close()
        assert not errors,errors[:5]
        return
    original = flaps()
    page.evaluate("navigator.getGamepads()[0].buttons[7].value=.85")
    assert step()[1] > 55
    tap("Flight menu")
    tap("Aircraft")
    picker = page.get_by_role("dialog", name="Choose aircraft")
    assert picker.get_by_role("status").inner_text() == "Flight paused"
    page.evaluate("""()=>{
        const pad=navigator.getGamepads()[0];
        pad.axes[3]=-.82;
        pad.buttons[5].pressed=true;
    }""")
    # The live pads are unmounted while the selector covers the flight.
    page.evaluate("advanceGraphics([4,70,false])")
    assert picker.is_visible() and not page.locator(".flight-stick").count()
    tap("Close aircraft selector")
    if page.locator(".hud-menu").is_visible():
        tap("Flight menu")
    resumed = step()
    current = flaps()
    print(mode, "resumed", resumed, "flaps", original, current, flush=True)
    if args.baseline:
        assert resumed[0] == "active" and resumed[1] > 55 and resumed[2] > 0 and current != original
    else:
        assert resumed == ("centering", 0, 0) and current == original
        for w, h in flight["SIZES"] if args.capture else [(400, 320)]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("settle()")
            assert step(bool(args.capture)) == resumed
            assert page.locator(".controller-notice").inner_text().lower() == "center pad"
            sight = page.evaluate(flight["SIGHT"], [0]*4)
            assert not sight["errors"] and not sight["horizon"], sight
            if args.capture:
                page.screenshot(path=args.capture / f"{mode}-neutral-{w}x{h}.png")
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.axes[3]=pad.buttons[7].value=0;
        }""")
        assert step() == resumed
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.buttons[5].pressed=false;
            pad.axes[1]=.16;
        }""")
        assert step() == resumed
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.axes[1]=0;
            pad.axes[3]=-.19;
        }""")
        assert step() == resumed
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.axes[3]=0;
            pad.buttons[0]={pressed:true,value:1};
        }""")
        assert step() == resumed
        page.evaluate("navigator.getGamepads()[0].buttons[0]={pressed:false,value:0}")
        assert step() == ("active", 0, 0)
        page.evaluate("""()=>{
            const pad=navigator.getGamepads()[0];
            pad.axes[3]=-.82;
            pad.buttons[6].value=.85;
            pad.buttons[5].pressed=true;
        }""")
        fresh = step()
        assert fresh[0] == "active" and fresh[1] < -55 and fresh[2] > 0, fresh
        assert flaps() != original
        print(mode, "after neutral and fresh input", fresh, flush=True)
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--capture", type=Path)
    cli.add_argument("--baseline", action="store_true")
    cli.add_argument("--power", choices=["direct","fine"], help="Adjust power while the right stick is deflected")
    cli.add_argument("--trim", action="store_true", help="Check D-pad trim and the bindings list")
    cli.add_argument("--shoulders",action="store_true",help="Check overlapping flap inputs")
    cli.add_argument("--compact-tilt", action="store_true", help="Recenter with the rudder held")
    cli.add_argument("--tilt", action="store_true", help="Use simulated motion sensors")
    args = cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            for jet in [False, True]:
                check(browser, args, jet)
        finally:
            browser.close()
