"""Keep the view of the runway clear while changing cameras or cabin seats."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight=runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
# Measure visible controls and opaque panels. An empty part of a transparent
# layout group should pass touches through to the canvas.
# Square split windows also need room for the live yoke and wheel brake.
# Short landscape screens can have less usable width due to a cutout.
SMALL = [
    (320,320), (350,335), (360,320), (375,320), (375,335), (390,320), (399,320),
    (568,320,0,30,16,30), (600,340,0,42,16,42), (674,376,0,42,18,42),
]
MEASURE="""safe=>{
  const box=e=>e.getBoundingClientRect(),w=innerWidth,h=innerHeight;
  const pane=document.querySelector(".hud-views");
  const items=[...pane.querySelectorAll("button")].filter(e=>box(e).width);
  const active=items.map(box);
  const large=pane.closest(".flight-hud").dataset.large==="true";
  const secondary=e=>e.closest(".glances,.look-tools");
  if(getComputedStyle(pane).backgroundColor!=="rgba(0, 0, 0, 0)")active.push(box(pane));
  const errors=[];
  const [t,r,b,l]=safe;
  for(const item of items){
    const a=box(item);
    const square=w<375 && h<350 && item.closest('.cabin-look,.look-tools');
    const target=square ? 35:44;
    if(large && (secondary(item) || h>=360) && a.height<target-.1)
      errors.push(["short",item.textContent,a.height]);
    if(a.x<l-.5||a.y<t-.5||a.right>w-r+.5||a.bottom>h-b+.5||a.width<43.9||a.height<30.9||
       !item.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))||
       item.scrollWidth>item.clientWidth+1)errors.push([item.textContent,a.x,a.y,a.width,a.height,item.scrollWidth]);
  }
  const rows=new Set([...pane.querySelectorAll(".sim-cameras button")].map(e=>Math.round(box(e).top))).size;
  let blocked=0,count=0;
  for(let y=.28*h;y<.6*h;y+=4)for(let x=.25*w;x<.75*w;x+=4){
    count++;
    if(active.some(a=>x>=a.left&&x<a.right&&y>=a.top&&y<a.bottom))blocked++;
  }
  const middle=document.elementFromPoint(w/2,h/2);
  if(middle.closest(".hud-views"))errors.push(["gestures blocked",middle.className]);
  return {errors,rows,blocked,minLook:Math.min(...items.filter(secondary).map(e=>box(e).height)),pct:Math.round(blocked*1000/count)/10,buttons:items.length};
}"""


def exercise(browser,args,mode):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(flight["layout"]["DRIVER"]+flight["quality"]["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/{mode}.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")
    session=page.context.new_cdp_session(page)

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap(timeout=30000)
        page.evaluate("settle()")

    tap("Fly manually" if mode=="jet" else "Runway")
    if args.capture:
        page.evaluate("stepFrame()")
    sizes=flight["SIZES"] if args.capture or args.baseline else [*flight["deck"]["VIEWS"],*flight["insets"]["VIEWS"],*SMALL]
    for large in ([True] if args.large else [False] if args.capture or args.baseline else [False,True]):
        if large:
            tap("Flight menu")
            tap("Flight control settings")
            for key in ("Swap yoke side","Larger flight controls"):
                page.get_by_role("checkbox",name=key,exact=True).check()
            page.get_by_role("slider",name="Distance from edges").press("End")
            tap("Done")
        for view in (["Cockpit","Cabin"] if mode=="jet" else ["Cockpit"]):
            tap("Camera views")
            tap(view)
            tap("Camera views")
            failures=[]
            for w,h,*safe in sizes:
                safe=safe or [0]*4
                page.set_viewport_size({"width":w,"height":h})
                session.send("Emulation.setSafeAreaInsetsOverride",{
                    "insets":dict(zip(["top","right","bottom","left"],safe))})
                page.evaluate("settle()")
                if args.capture:
                    page.evaluate("advanceGraphics([3,80,true])")
                result=page.evaluate(MEASURE,safe)
                overlaps=page.evaluate(flight["deck"]["MEASURE"])
                if (w,h) in flight["SIZES"]:
                    print(mode,view,large,w,h,"rows",result["rows"],"horizon blocked",result["pct"],"look height",result["minLook"],flush=True)
                if (result["buttons"]!=(12 if view=="Cabin" else 10) or result["errors"] or
                        result["rows"]!=1 or result["blocked"] or overlaps):
                    failures.append((w,h,safe,result,overlaps[:3]))
                if args.capture:
                    page.screenshot(path=args.capture/f"{mode}-{view.lower()}-{w}x{h}.png")
            print(mode,view,large,len(failures),"of",len(sizes),"failed",failures[:2],flush=True)
            if not args.baseline:
                errors.extend(failures)
            tap("24F" if view=="Cabin" else "forward" if mode=="jet" else "Forward")
            assert not page.locator(".hud-views").is_visible()
    page.close()
    assert not errors,errors[:3]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--mode",choices=("aircraft","jet"))
    cli.add_argument("--large",action="store_true",help="Exercise larger flight controls and swapped pads")
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        chromium=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for mode in ([args.mode] if args.mode else ["jet","aircraft"]):
                exercise(chromium,args,mode)
        finally:
            chromium.close()
