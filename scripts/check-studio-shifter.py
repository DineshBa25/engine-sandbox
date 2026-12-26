"""Check every touch target in the studio gearbox and shift with the clutch held."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

frame=runpy.run_path(str(Path(__file__).with_name("check-studio-frame.py")))
hangar=frame["hangar"]
flight=runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
EXTRA=[(340,620),(375,667),(400,580),(450,320),(460,350),(480,320),(560,340),
       (600,360),(670,385),(740,400),(760,380),(768,400),(820,400),(912,540),
       (1024,768),(1259,720),(1260,720),(1280,720),(1365,768),(1440,900)]
KEYS="""()=>{
  const group=document.querySelector(".studio-shifter .gear-buttons");
  const keys=[...group.querySelectorAll("button")],errors=[];
  const watch=[...document.querySelectorAll(".sim-cameras,.sim-actions,.restore-data,.drawer-rail-toggle")];
  const box=group.getBoundingClientRect(),minimum=[Infinity,Infinity];
  for (const other of watch) {
    const b=other.getBoundingClientRect();
    if (b.width && b.height && b.left<box.right && b.right>box.left && b.top<box.bottom && b.bottom>box.top)
      errors.push(["overlap",other.className]);
  }
  for(const el of keys){
    const r=el.getBoundingClientRect();
    minimum[0]=Math.min(minimum[0],r.width);minimum[1]=Math.min(minimum[1],r.height);
    if(el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)errors.push(["clipped",el.ariaLabel]);
    for (const [u,v] of [[.5,.5],[.05,.5],[.95,.5],[.5,.05],[.5,.95]]) {
      if (!el.contains(document.elementFromPoint(r.left+r.width*u,r.top+r.height*v))) {
        errors.push(["covered",el.ariaLabel]);break;
      }
    }
  }
  return {minimum:minimum.map(v=>+v.toFixed(1)),errors};
}"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    page.set_default_timeout(180000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(hangar["layout"]["DRIVER"]+hangar["quality"]["PROBE"]+hangar["PROBE"]+"""
    window.addEventListener('engine:drivetrain',e=>window.drive=e.detail);
    window.changes=[];
    window.addEventListener('engine:shift',e=>changes.push(e.detail));
    """)
    page.goto(f"http://127.0.0.1:{args.port}/?vehicle={args.model}")
    page.locator(".studio-shifter").wait_for()
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button",name=name,exact=True)

    def advance(n=3,render=False):
        page.evaluate("a=>advanceGraphics(a)",[n,50,render])

    def resize(w,h):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")

    advance()
    failures=[]
    for manual in (False,True):
        if manual:
            button("Switch to manual").tap()
            advance()
        for w,h in [*hangar["SIZES"],*EXTRA]:
            resize(w,h)
            result=page.evaluate(KEYS)
            if (w,h) in hangar["SIZES"] or min(result["minimum"])<44 or result["errors"]:
                print(args.model,manual,w,h,result,flush=True)
            if result["errors"] or min(result["minimum"])<44:
                failures.append((manual,w,h,result))
    print(len(failures),"of",2*(len(EXTRA)+len(hangar["SIZES"])),"layouts with small or obscured targets",flush=True)
    if args.baseline:
        assert len(failures)>0
    else:
        assert not failures,failures[:6]
        for w,h in hangar["SIZES"]:
            resize(w,h)
            advance()
            c=button("Clutch").bounding_box()
            finger={"id":1,"x":c["x"]+c["width"]*.5,"y":c["y"]+c["height"]*.5}
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[finger]})
            advance(10)
            assert page.evaluate("drive.clutchPressure===1")
            for name,key,gear in [("Upshift","up",2),("Downshift","down",1)]:
                page.evaluate("changes.length=0")
                flight["tap_while_holding"](page,cdp,[finger],button(name))
                advance(4,bool(args.capture and gear==2))
                assert page.evaluate("changes")==[key]
                assert page.evaluate("drive.gear") == gear and page.evaluate("drive.clutchPressure===1")
                if gear==2 and args.capture:
                    page.screenshot(path=args.capture/f"{args.model}-shift-{w}x{h}.png")
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            advance(6)
            assert page.evaluate("drive.clutchPressure===0")
            print(w,h,"held clutch, up and down",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--model",default="integra",choices=["integra","miata","mustang","mini","carrera"])
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
