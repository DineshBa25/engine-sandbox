"""Measure unobstructed city area with both hands on the road controls."""
import argparse
import json
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

insets=runpy.run_path(str(Path(__file__).with_name("check-insets.py")))
quality=insets["quality"]
layout=quality["layout"]
shifter=runpy.run_path(str(Path(__file__).with_name("check-shifter.py")))
SIZES=[(400,320),(320,480)]+layout["VIEWS"]
SIGHT="""safe=>{
  const rect=e=>e.getBoundingClientRect(), canvas=rect(document.querySelector('.converter-stage'));
  const [t,r,b,l]=safe, w=innerWidth, h=innerHeight;
  const items=[...document.querySelectorAll('.vehicle-scene :is(button,select,.road-stick,[role=slider],.gear-buttons,.signal-buttons,.road-tape,.route-cue)')].filter(e=>rect(e).width && rect(e).height && getComputedStyle(e).visibility==="visible");
  const masks=items.flatMap(e=>e.matches('.road-tape') && getComputedStyle(e).backgroundColor==="rgba(0, 0, 0, 0)"
    ? [...e.children].map(rect) : [rect(e)]), errors=[];
  for(const e of items){
    const box=rect(e), x=box.x+box.width*.5, y=box.y+box.height*.5;
    if(box.left<l-.5 || box.right>w-r+.5 || box.top<t-.5 || box.bottom>h-b+.5)
      errors.push(['outside',e.className,e.ariaLabel]);
    if(e.matches('button,[role=slider],.road-stick') && !e.disabled && !e.contains(document.elementFromPoint(x,y)))
      errors.push(['covered',e.className,e.ariaLabel]);
  }
  let open=0, total=0, center=0;
  for(let y=t+2;y<h-b;y+=4)for(let x=l+2;x<w-r;x+=4) {
    total++;
    if(x>=canvas.left&&x<canvas.right&&y>=canvas.top&&y<canvas.bottom&&
       masks.every(m=>x<m.left||x>=m.right||y<m.top||y>=m.bottom)) open++;
    else if(x>w*.29 && x<w*.71 && y>h*.28 && y<h*.58) center++;
  }
  return {canvas:[canvas.width,canvas.height],open:Math.round(1000*open/total)/10,center,errors};
}"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,
                          is_mobile=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(layout["DRIVER"]+quality["PROBE"])
    if args.large or args.raised:
        options=json.dumps({"large":args.large,"lift":64 if args.raised else 0})
        page.add_init_script(f"localStorage.setItem('sim.road-controls.v1','{options}')")
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.locator(".road-wheel").wait_for()
    if args.large:
        assert page.locator(".drive-pad[data-large=true]").is_visible()
    page.evaluate("document.fonts.ready")

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap(timeout=20000)
        page.evaluate("settle()")

    if args.capture:
        page.evaluate("stepFrame()")
    sizes=SIZES if args.capture else [(320,480)]+shifter["VIEWS"]+insets["VIEWS"]
    for manual in ([False] if args.capture else [False,True]):
        if manual:
            tap("Switch to manual")
            page.evaluate("stepFrame()")
            page.evaluate("advanceGraphics([4,70,false])")
            assert page.locator(".gear-buttons .clutch").is_visible()
        seen=[]
        for w,h,*safe in sizes:
            safe=safe or [0]*4
            page.set_viewport_size({"width":w,"height":h})
            cdp.send("Emulation.setSafeAreaInsetsOverride",{
                "insets":dict(zip(["top","right","bottom","left"],safe))})
            page.evaluate("settle()")
            view=page.evaluate(SIGHT,safe)
            view["errors"]+=page.evaluate(shifter["MEASURE"])["errors"]
            if (w,h) in SIZES or view["errors"]:
                print(manual,w,h,safe,view,flush=True)
            if not args.baseline and (view["errors"] or view["center"] or view["open"]<54):
                errors.append((manual,w,h,safe,view))
            seen.append(view["open"])
            if args.capture:
                page.evaluate("advanceGraphics([2,75,true])")
                page.screenshot(path=args.capture/f"road-{w}x{h}.png")
        print(manual,"checked",len(seen),"minimum",min(seen),"errors",len(errors),flush=True)
    if not args.baseline:
        page.set_viewport_size({"width":400,"height":320})
        page.evaluate("settle()")
        tap("Driver")
        tap("Chase")
        pedal=page.locator(".road-pedal.throttle")
        rect=pedal.bounding_box()
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{
            "id":1,"x":rect["x"]+rect["width"]*.5,"y":rect["y"]+rect["height"]*.22}]})
        page.evaluate("settle()")
        held=int(pedal.get_attribute("aria-valuenow"))
        assert held>30,held
        page.get_by_role("button",name="Vehicle tools",exact=True).click()
        assert page.locator(".instrument-strip").is_visible()
        assert int(pedal.get_attribute("aria-valuenow"))==held
        assert page.evaluate("localStorage.getItem('sim.road-panel.v1')")=="full"
        page.get_by_role("button",name="Road view",exact=True).click()
        assert page.locator(".road-tape").is_visible()
        assert int(pedal.get_attribute("aria-valuenow"))==held
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        page.evaluate("settle()")
        assert pedal.get_attribute("aria-valuenow")=="0"
        assert page.evaluate("localStorage.getItem('sim.road-panel.v1')")=="compact"
        print("panels preserved held throttle and release",held,flush=True)
        tap("Open city map")
        tap("Directions")
        page.locator("button.map-stop",has_text="Glasshouse").first.tap()
        page.evaluate("advanceGraphics([4,70,false])")
        page.wait_for_selector(".route-cue",timeout=15000)
        for w,h in SIZES:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            view=page.evaluate(SIGHT,[0]*4)
            assert not view["errors"] and not view["center"],(w,h,view)
            if args.large:
                assert page.locator(".city-map .city-toggle").evaluate("""e=>{
                  const b=e.getBoundingClientRect();
                  return [-21,0,21].every(dx=>[-21,0,21].every(dy=>
                    e.contains(document.elementFromPoint(b.x+b.width/2+dx,b.y+b.height/2+dy))));
                }"""), (w,h)
            print("directions",w,h,view["open"],flush=True)
        tap("End directions")
        tap("Driving controls")
        tap("Done")
        print("camera, panels, map and settings passed",flush=True)
    page.close()
    assert not errors,errors[:4]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--large",action="store_true")
    cli.add_argument("--raised",action="store_true",help="Request maximum height above the bottom edge")
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
