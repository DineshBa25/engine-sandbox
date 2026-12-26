"""Run the optional single-stick layout and hand off from tilt with a held pedal."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

scripts=Path(__file__).parent
road=runpy.run_path(str(scripts/"check-road-view.py"))
motion=runpy.run_path(str(scripts/"check-motion.py"))


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,
                          has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(240000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(road["layout"]["DRIVER"]+road["quality"]["PROBE"]+motion["SENSORS"])
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")
    stick=page.locator(".road-stick")
    pedals=page.locator(".road-pedal")

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    def toggle(name):
        item=page.get_by_role("checkbox",name=name,exact=True)
        selected=item.is_checked()
        item.tap(timeout=20000)
        page.evaluate("settle()")
        assert item.is_checked()!=selected

    def point(item,x=.5,y=.5,finger=1):
        b=item.bounding_box()
        return {"x":b["x"]+b["width"]*x,"y":b["y"]+b["height"]*y,"id":finger}

    def touch(event,*contacts):
        cdp.send("Input.dispatchTouchEvent",{"type":"touch"+event,"touchPoints":list(contacts)})
        page.evaluate("settle()")

    def resize(w,h):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        page.evaluate("advanceGraphics([2,50,false])")

    def view():
        result=page.evaluate(road["SIGHT"],[0]*4)
        assert not result["errors"] and not result["center"],result
        return result["open"]

    def tilt_layout(kind):
        swapped=kind=="stick"
        tap("Driving controls")
        if swapped:
            toggle("One-thumb driving")
            toggle("Hide separate pedals")
            toggle("Joystick on right")
            toggle("Larger controls")
        page.evaluate("permission='granted';pose(0,0)")
        tap("Enable tilt")
        page.get_by_role("slider",name="Tilt smoothing").press("Home")
        tap("Recenter")
        if swapped:
            toggle("Compact tilt controls")
        tap("Done")
        sizes=road["SIZES"] if args.capture else [(400,320)]
        original={}
        for w,h in sizes:
            resize(w,h)
            assert page.locator(".road-wheel").get_attribute("data-tilt")=="true"
            original[w,h]=view()
        tap("Driving controls")
        toggle("Compact tilt controls")
        tap("Done")
        assert page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1')).compactTilt")
        center=page.get_by_role("button",name="Recenter tilt",exact=True)
        restore=page.get_by_role("button",name="Use touch "+kind,exact=True)
        brake=page.locator(".road-pedal.brake")

        def dot():
            return float(center.locator("circle").last.get_attribute("cx"))

        for w,h in sizes:
            resize(w,h)
            # A screen rotation sets a new neutral angle. Establish the
            # same starting pose in each orientation before steering.
            page.evaluate("pose(0,0)")
            tap("Recenter tilt")
            assert dot()==12,(w,h,dot())
            page.evaluate("pose(0,18)")
            page.evaluate("render=>advanceGraphics([2,50,render])",bool(args.capture))
            assert dot()>13,(w,h,dot())
            assert (center.bounding_box()["x"]>brake.bounding_box()["x"])==swapped
            for item in [center,restore]:
                b=item.bounding_box()
                assert min(b["width"],b["height"])>=44,b
            after=view()
            assert after>original[w,h],(w,h,after,original[w,h])
            print(kind,w,h,original[w,h],after,flush=True)
            if args.capture:
                page.screenshot(path=args.capture/f"{kind}-{w}x{h}.png")

        # One finger keeps the brake pressed while the other recalibrates
        # and restores touch steering. Both pedals must stay mounted.
        resize(320,480)
        page.evaluate("pose(0,0)")
        tap("Recenter tilt")
        page.evaluate("pose(0,18)")
        page.evaluate("settle()")
        assert dot()>13
        held=point(brake,.5,.23)
        touch("Start",held)
        pressure=int(brake.get_attribute("aria-valuenow"))
        assert pressure>65
        flight=runpy.run_path(str(scripts/"check-flight-view.py"))
        flight["tap_while_holding"](page,cdp,[held],center)
        assert dot()==12
        assert int(brake.get_attribute("aria-valuenow"))==pressure
        page.evaluate("pose(0,0)")
        page.evaluate("settle()")
        assert dot()<11
        flight["tap_while_holding"](page,cdp,[held],restore)
        assert not page.locator(".tilt-tools").count()
        assert page.locator(".road-wheel").get_attribute("data-tilt")=="false"
        assert bool(stick.count())==swapped
        assert int(brake.get_attribute("aria-valuenow"))==pressure
        touch("End")
        assert brake.get_attribute("aria-valuenow")=="0"
        print(kind,"center and touch steering kept",pressure,"% brake",flush=True)

    if args.tilt:
        for kind in ["wheel","stick"]:
            tilt_layout(kind)
        page.close()
        assert not errors,errors[:5]
        return

    tap("Driving controls")
    toggle("One-thumb driving")
    tap("Done")
    assert pedals.count()==2
    sizes=road["SIZES"] if args.capture else [(400,320)]
    original={}
    for w,h in sizes:
        resize(w,h)
        original[w,h]=(view(),stick.bounding_box(),point(pedals.first))
    resize(400,320)
    tap("Driving controls")
    toggle("Hide separate pedals")
    tap("Done")
    assert page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1')).stickOnly")
    for swap in [False,True]:
        if swap:
            tap("Driving controls")
            toggle("Joystick on right")
            tap("Done")
        for w,h in sizes:
            resize(w,h)
            before,box,gap=original[w,h]
            assert stick.is_visible() and not pedals.count()
            after=view()
            assert after>before,(w,h,before,after)
            assert (point(stick)["x"]>w/2)==swap
            if not swap:
                assert stick.bounding_box()==box
                assert page.evaluate("""p=>!document.elementFromPoint(p.x,p.y).closest(
                    '.road-pedals,.road-stick,[role=slider],button')""",gap)
            touch("Start",point(stick))
            touch("Move",point(stick,.75,.5))
            assert "%" not in stick.inner_text()
            touch("Move",point(stick,.75,1 if swap else 0))
            page.evaluate("render=>advanceGraphics([2,50,render])",bool(args.capture))
            assert "100%" in stick.inner_text(),stick.inner_text()
            assert stick.evaluate("""e=>{
                const handle=e.querySelector('i').getBoundingClientRect();
                const [top,bottom]=Array.from(e.querySelectorAll('b'),b=>b.getBoundingClientRect());
                const r=e.getBoundingClientRect();
                return top.bottom+2<=handle.top && bottom.top>=handle.bottom+2 &&
                  top.x>=r.x && bottom.x>=r.x && top.right<=r.right && bottom.right<=r.right;
            }"""),(w,h,swap)
            if args.capture:
                side="right" if swap else "left"
                page.screenshot(path=args.capture/f"{side}-{w}x{h}.png")
            touch("End")
            assert "%" not in stick.inner_text()
            print(w,h,"right" if swap else "left",before,after,flush=True)

    resize(390,844)
    tap("Driving controls")
    page.evaluate("permission='granted'")
    tap("Enable tilt")
    page.get_by_role("button",name="Recenter",exact=True).wait_for()
    tap("Recenter")
    tap("Done")
    assert stick.get_attribute("data-tilt")=="true" and pedals.count()==2
    brake=page.locator(".road-pedal.brake")
    held=point(brake,.5,.23)
    touch("Start",held)
    pressure=int(brake.get_attribute("aria-valuenow"))
    assert pressure>65
    touch("Start",held,point(stick,finger=2))
    touch("Move",held,point(stick,.85,.18,2))
    assert stick.get_attribute("data-tilt")=="false"
    assert int(brake.get_attribute("aria-valuenow"))==pressure
    touch("End")
    assert brake.get_attribute("aria-valuenow")=="0"
    tap("Driving controls")
    tap("Done")
    assert not pedals.count()
    tap("Driving controls")
    toggle("One-thumb driving")
    tap("Done")
    assert pedals.count()==2 and not stick.count()
    print("Tilt handoff kept",pressure,"percent brake and restored both pedals with wheel",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--tilt",action="store_true",help="Recenter tilt steering while holding the brake")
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
