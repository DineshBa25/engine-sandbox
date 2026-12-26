"""Read vertical speed during an approach without adding height to the flight instruments."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight=runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
MEASURE="""stress=>{
  const rect=e=>e.getBoundingClientRect();
  const tape=document.querySelector('.hud-tape'), box=rect(tape);
  const values=[...tape.querySelectorAll('span')];
  const nodes=values.map(e=>e.firstChild);
  const original=nodes.map(n=>n.textContent);
  if(stress)nodes.forEach((n,i)=>n.textContent=['358',original[1].endsWith('°')?'359°':'359','39000','-12000'][i]);
  const bounds=rect(tape),rate=rect(values[3]), problems=[];
  const siblings=[...document.querySelectorAll('.hud-bar>.hud-button')];
  const overlaps=(a,b)=> Math.min(a.right,b.right)>Math.max(a.left,b.left)+.5 &&
    Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.5;
  if(!rate.width || !rate.height)problems.push('hidden');
  if(Math.abs(bounds.height-rect(siblings[0]).height)>.5 || bounds.height!==box.height)problems.push('taller');
  for(const other of siblings){
    if(overlaps(bounds,rect(other)))problems.push('button');
    if(rect(other).right>innerWidth || rect(other).left<0)problems.push('outside');
  }
  const text=values.map(rect);
  for(const [i,b] of text.entries()){
    if(b.left<bounds.left-.5 || b.right>bounds.right+.5 ||
       b.top<bounds.top-.5 || b.bottom>bounds.bottom+.5)problems.push('clipped '+i);
    if(text.slice(i+1).some(o=>overlaps(b,o)))problems.push('overlap '+i);
    if(values[i].scrollWidth>values[i].clientWidth+1)problems.push('overflow '+i);
  }
  if(stress)nodes.forEach((n,i)=>n.textContent=original[i]);
  return {w:Math.round(bounds.width),height:bounds.height,rate:original[3],problems};
}"""


def check(browser,args,jet):
    model="jet" if jet else "aircraft"
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,is_mobile=True,
                          reduced_motion="reduce")
    page.set_default_timeout(300000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(flight["layout"]["DRIVER"]+flight["quality"]["PROBE"])
    route=model+".html"+("?city" if args.capture and not jet else "")
    page.goto(f"http://127.0.0.1:{args.port}/{route}")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        target=page.get_by_role("button",name=name,exact=True)
        assert target.is_visible(),name
        target.tap()
        page.evaluate("settle()")

    if jet or not args.capture:
        tap("Fly manually" if jet else "Runway")
    if args.capture:
        page.evaluate("stepFrame()")
        if jet:
            tap("Flight menu")
            tap("Final")
            tap("Take controls")
        else:
            tap("Open city map")
            tap("Practice landing on runway 36")
        tap("Camera views")
        tap("Nose")
        page.evaluate("advanceGraphics([3,50,false])")

    cases=flight["SIZES"] if args.capture or args.baseline else [
        *flight["deck"]["VIEWS"],*flight["insets"]["VIEWS"],(380,640),(381,640),
        (620,390),(621,390),(480,320,0,40,21,40)]
    failed=[]
    for w,h,*safe in cases:
        safe=safe or [0]*4
        page.set_viewport_size({"width":w,"height":h})
        cdp.send("Emulation.setSafeAreaInsetsOverride",{
            "insets":dict(zip(["top","right","bottom","left"],safe))})
        page.evaluate("settle()")
        if args.capture:
            page.evaluate("advanceGraphics([1,50,true])")
        result=page.evaluate(MEASURE,False)
        if args.baseline:
            print(model,w,h,result,flush=True)
            assert bool("hidden" in result["problems"]) == (w<=620)
            continue
        stress=page.evaluate(MEASURE,True)
        sight=page.evaluate(flight["SIGHT"],safe)
        if result["problems"] or stress["problems"] or sight["horizon"] or sight["errors"]:
            failed.append((w,h,result,stress,sight))
        if args.capture:
            assert int(result["rate"])<0,result
            print(model,w,h,result,"clear",sight["open"],flush=True)
            page.screenshot(path=args.capture/f"{model}-descent-{w}x{h}.png")
    print(model,len(cases),"sizes",len(failed),"failed",flush=True)
    assert not failed,failed[:4]
    if not args.baseline:
        tap("Flaps and trim")
        assert page.locator(".hud-adjust").is_visible()
        tap("Flaps and trim")
        tap("Pause")
        tap("Resume")
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--mode",choices=["aircraft","jet"])
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for jet in ([args.mode=="jet"] if args.mode else (False,True)):
                check(browser,args,jet)
        finally:
            browser.close()
