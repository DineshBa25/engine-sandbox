"""Back up with a full-size rear view, then recover the previous driver camera."""
import argparse
from math import dist
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

chase = runpy.run_path(str(Path(__file__).with_name("check-chase.py")))
flight = runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
# Read the main projection, direction and computed reflection independently.
POSE = """()=>{
  const c=document.querySelector('.converter-stage canvas');
  const transform=getComputedStyle(c).transform;
  const gear=document.querySelector('.road-tape [aria-label=Gear]');
  const hud=document.querySelector('.road-hud');
  const b=hud.getBoundingClientRect(),frame=c.getBoundingClientRect();
  const cell=gear.getBoundingClientRect();
  // The 9px caption has a fractional line height. Include its full scroll
  // extent when checking that it fits inside the surrounding tape.
  return {bearing,zoom:projection[0],reflected:transform!=='none' && new DOMMatrix(transform).a<0,
    label:getComputedStyle(gear,'::after').content,brake:car.brake,gear:car.transmission,
    fits:hud.scrollWidth<=hud.clientWidth+1 && b.right<=innerWidth && frame.width===innerWidth &&
         frame.height===innerHeight && cell.top>=b.top && cell.top+gear.scrollHeight<=b.bottom};
}"""


def check(browser, args):
    page = browser.new_page(viewport={"width":400,"height":320}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(chase["layout"]["DRIVER"] + chase["quality"]["PROBE"] + chase["PROBE"] + """
      window.addEventListener("engine:drivetrain",e=>window.car=e.detail);
      const originalViewport=gl.viewport;
      gl.viewport=function(x,y,w,h){
        if(w===512 && h===224)window.mirrorRefresh=true;
        return originalViewport.call(this,x,y,w,h);
      };
      const submitElements=gl.drawElements;
      gl.drawElements=function(mode,count){
        if(mode===this.TRIANGLES && count===468 && !this.isEnabled(this.DEPTH_TEST))
          window.guideDraws++;
        return submitElements.apply(this,arguments);
      };
    """)
    if args.traffic:
        # Restore a real street position near the stopped bus at -420,-413.54,
        # the incoming car on Market Street or a taxi parked at the curb.
        # Active vehicles start outside the 6.5 m spawn clearance circle.
        x,z,heading = {
            "bus":(-424.62,-418.28,"Math.PI/2"),
            "cross":(-539.9,-427.65,"Math.PI/2"),
            "taxi":(-395,-426.6,"0"),
            "turn":(-395,-424.2,"0"),
        }[args.traffic]
        page.add_init_script(f"""
          localStorage.setItem("port-alder.v1.truck",JSON.stringify({{
            x:{x},z:{z},height:0,heading:{heading},pitch:0,bank:0
          }}));
          localStorage.setItem("sim.road-controls.v1",JSON.stringify({{
            rearCamera:true,large:true,parkingGuides:true
          }}));
        """)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={args.model}")
    canvas = page.locator(".converter-stage canvas")
    canvas.wait_for()
    page.evaluate("document.fonts.ready")
    page.evaluate("stepFrame()")

    if args.traffic:
        # Freeze street time after the loading frame while the drivers'
        # touch settings, shifts, HUD and camera continue to advance.
        page.evaluate("()=>{const now=performance.now();performance.now=()=>now}")

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap()
        page.evaluate("settle()")

    def frame(photo=None, steps=3):
        page.evaluate("args=>{window.mirrorRefresh=false;window.guideDraws=0;return advanceGraphics(args)}",
                      [steps, 100, bool(photo and args.capture)])
        view = page.evaluate(POSE)
        if photo and args.capture:
            page.screenshot(path=args.capture/f"{photo}.png")
        return view

    def rear(view):
        assert view["gear"] == "R" and view["reflected"] and view["fits"], view
        assert "Rear" in view["label"] and view["bearing"][0] < -.85, view

    def same(a, b):
        assert not b["reflected"] and dist(a["bearing"], b["bearing"]) < .002, (a,b)
        assert abs(a["zoom"]-b["zoom"]) < .002, (a,b)

    def touch(action, *points):
        cdp.send("Input.dispatchTouchEvent", {"type":"touch"+action,"touchPoints":list(points)})
        page.evaluate("settle()")

    frame()
    tap("Driver")
    ahead = frame()
    # The moving traffic lane and bus stop face east (-Z). The taxi faces north (-X).
    assert ahead["bearing"][2 if args.traffic in ("bus","cross") else 0] > .85 and page.evaluate("mirrorRefresh"), ahead
    if args.traffic=="turn":
        # The parked taxi is 6 m behind and 2.4 m to the driver's right.
        # A straight reverse clears it. Right lock swings the bumper into it.
        status=page.locator(".road-tape [role=status]")
        wheel=page.locator(".road-wheel")
        tap("Select Reverse")
        rear(frame())
        for w,h in (chase["SIZES"] if args.capture else [(400,320)]):
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            rect=wheel.bounding_box()
            box=page.locator(".road-pedal.brake").bounding_box()
            held={"id":1,"x":box["x"]+box["width"]/2,"y":box["y"]+4}
            finger={"id":2,"x":rect["x"]+rect["width"]*.06,"y":rect["y"]+rect["height"]/2}
            touch("Start",held)
            touch("Start",held,finger)
            rear(frame(steps=14))
            assert int(wheel.get_attribute("aria-valuenow"))< -85 and not status.text_content()
            finger["x"]=rect["x"]+rect["width"]*.94
            touch("Move",held,finger)
            frame(steps=18)
            view=frame(f"turn-{w}x{h}",1)
            steer=int(wheel.get_attribute("aria-valuenow"))
            print("turn",w,h,steer,view["brake"],view["label"],status.text_content(),flush=True)
            assert steer>85 and view["brake"]==100 and view["fits"] and view["reflected"],view
            assert page.evaluate("guideDraws")==1
            if args.baseline:
                rear(view)
                assert not status.text_content()
            else:
                assert "Stop" in view["label"] and status.text_content()=="Stop, check behind",view
            touch("End")
            rear(frame(steps=20))
            assert not status.text_content()
        assert not errors,errors[:5]
        page.close()
        return
    if args.traffic:
        cue = "Cross" if args.traffic=="cross" else "Stop"
        spoken = "Stop, check behind" if cue=="Stop" else "Cross traffic"
        status = page.locator(".road-tape [role=status]")
        assert not status.text_content()
        tap("Select Reverse")
        frame()
        for w,h in chase["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            view=frame(f"{args.traffic}-{w}x{h}")
            print(args.traffic,w,h,view,flush=True)
            assert view["reflected"] and view["gear"]=="R" and view["fits"],view
            assert cue in view["label"] and status.text_content()==spoken,view
        tap("Chase")
        assert not frame()["reflected"] and not status.text_content()
        tap("Driver")
        assert cue in frame()["label"]
        tap("Select Drive")
        assert not frame()["reflected"] and not status.text_content()
        assert not errors,errors[:5]
        page.close()
        return
    tap("Select Reverse")
    same(ahead, frame())
    tap("Driving controls")
    checkbox = page.get_by_role("checkbox", name="Rear camera in Reverse", exact=True)
    assert not checkbox.is_checked()
    clear = page.get_by_role("checkbox", name="Clear driver view", exact=True)
    assert not clear.is_checked()
    if args.guides:
        guides = page.get_by_role("checkbox", name="Parking guides", exact=True)
        assert not guides.count()
        (clear if args.clear else checkbox).check()
        assert not guides.is_checked()
        guides.check()
        tap("Done")
        assert page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1')).parkingGuides")
        rear(frame())
        assert page.evaluate("guideDraws") > 0
        tap("Select Drive")
        same(ahead,frame())
        # The first callback can still render the previous gear. Sample
        # a separate settled frame before checking for a stale overlay.
        same(ahead,frame(steps=1))
        assert page.evaluate("guideDraws") == 0
        tap("Select Reverse")
        wheel = page.locator(".road-wheel")
        for i,(w,h) in enumerate(chase["SIZES"] if args.capture else [(400,320),(320,480)]):
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            rear(frame())
            rect=wheel.bounding_box()
            sign=1 if i%2 else -1
            finger={"id":1,"x":rect["x"]+rect["width"]*(.5+sign*.24),"y":rect["y"]+rect["height"]/2}
            touch("Start",finger)
            rear(frame(steps=12))
            steering=int(wheel.get_attribute("aria-valuenow"))
            assert steering*sign>30,steering
            photo=f"{args.model}-guides-{w}x{h}" if args.capture else None
            rear(frame(photo,1))
            assert page.evaluate("guideDraws")==1
            touch("End")
            print(args.model,w,h,"steer",steering,"one guide pass",flush=True)
        tap("Driving controls")
        guides.uncheck()
        tap("Done")
        rear(frame())
        rear(frame(steps=1))
        assert page.evaluate("guideDraws")==0
        page.close()
        assert not errors,errors[:5]
        return
    if args.clear:
        clear.check()
        assert checkbox.is_disabled() and checkbox.is_checked()
    else:
        checkbox.check()
    tap("Done")
    rear(frame())
    assert not page.evaluate("mirrorRefresh")
    settings = page.evaluate("JSON.parse(localStorage.getItem('sim.road-controls.v1'))")
    assert settings["clearDriver"] == args.clear
    assert settings["rearCamera"] != args.clear
    tap("Chase")
    assert not frame()["reflected"]
    tap("Driver")
    rear(frame())
    tap("Select Drive")
    same(ahead, frame())
    assert page.evaluate("mirrorRefresh") != args.clear

    # Zoom and turn before backing up. Keep a pedal down while shifting.
    page.mouse.move(180, 140)
    page.mouse.wheel(0,-190)
    page.mouse.down()
    page.mouse.move(220, 148, steps=3)
    page.mouse.up()
    looked = frame()
    assert dist(ahead["bearing"],looked["bearing"])>.05 and looked["zoom"]>ahead["zoom"], (ahead,looked)
    box = page.locator(".road-pedal.brake").bounding_box()
    held = {"x":box["x"]+box["width"]/2,"y":box["y"]+4,"id":1}
    touch("Start", held)
    assert frame(steps=12)["brake"] == 100
    flight["tap_while_holding"](page, cdp, [held], button("Select Reverse"))
    backing = frame()
    rear(backing)
    assert backing["brake"] == 100
    flight["tap_while_holding"](page, cdp, [held], button("Select Neutral"))
    restored = frame()
    same(looked, restored)
    assert restored["brake"] == 100
    touch("End")
    assert frame(steps=12)["brake"] == 0
    print(args.model, "driver direction and zoom restored with brake held", flush=True)
    tap("Select Reverse")
    sizes = chase["SIZES"] if args.model == "integra" else [(320,480),(400,320)]
    for w,h in sizes:
        page.set_viewport_size({"width":w, "height":h})
        page.evaluate("settle()")
        view = frame(f"{args.model}-{w}x{h}")
        print(args.model,w,h,view,flush=True)
        rear(view)
    tap("Walk")
    page.evaluate("advanceGraphics([4,100,false])")
    assert not canvas.evaluate("e=>e.matches('.rear-camera')")
    tap("Back to car")
    rear(frame(steps=6))
    if args.model == "integra":
        tap("Switch to manual")
        assert not frame()["reflected"]
        tap("Downshift")
        assert not frame()["reflected"]
        tap("Downshift")
        rear(frame())
        tap("Upshift")
        assert not frame()["reflected"]
        tap("Downshift")
        rear(frame())
        print("manual shifts through neutral and reverse passed", flush=True)
    tap("Driving controls")
    tap("Reset defaults")
    assert not checkbox.is_checked()
    tap("Done")
    assert not frame()["reflected"]
    assert page.evaluate("mirrorRefresh")
    page.close()
    assert not errors, errors[:5]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--model", default="integra", choices=["integra","miata","sierra"])
    cli.add_argument("--traffic", choices=["bus","cross","taxi","turn"], help="Check rear traffic warnings")
    cli.add_argument("--baseline", action="store_true", help="Reproduce the missed warning while turning")
    cli.add_argument("--guides", action="store_true", help="Check parking guides at both steering angles")
    cli.add_argument("--clear", action="store_true", help="Hide the cabin and check mirror restoration")
    cli.add_argument("--capture", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
