"""Check the Skyhawk inspection opening, projected cylinder badges and panel switch."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

hangar=runpy.run_path(str(Path(__file__).with_name("check-hangar.py")))
SIZES=[(400,320),(320,480),*hangar["layout"]["VIEWS"]]
EXTRA=[(375,667),(390,580),(480,320),(510,360),(511,360),(540,340),(600,360),
       (700,375),(820,390),(960,540),(768,610),(390,640),(390,700),(568,581),
       (568,320,0,44,21,44),(390,701),(390,760),(400,580),(390,320),(480,320,0,0,21,0)]
MEASURE="""()=>{
  const rect=e=>e.getBoundingClientRect(),box=s=>rect(document.querySelector(s));
  const scene=box(".flight-stage.engine"), canvas=box(".flight-canvas canvas");
  const all=s=>Array.from(document.querySelectorAll(s)).filter(e=>rect(e).width && rect(e).height);
  const controls=all(".engine-toolbar [role=group],.engine-phases>*,.flow-key,.sim-cameras");
  const tags=all(".engine-callouts span,.engine-callouts b"),errors=[];
  const collides=(a,b)=> Math.min(a.right,b.right)>Math.max(a.left,b.left)+1 &&
    Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
  for(const el of all(".engine-toolbar button,.sim-camera-row button,.flight-deck button,.flight-deck input")){
    const b=rect(el);
    if(!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)) ||
       b.left<-.5 || b.top<-.5 || b.right>innerWidth+.5 || b.bottom>innerHeight+.5)
      errors.push(["miss",el.ariaLabel||el.innerText]);
  }
  let hidden=0;
  for(const tag of tags){
    const b=rect(tag);
    if(controls.some(other=>collides(b,rect(other)))){hidden++;errors.push(["tag",tag.innerText]);}
    if(b.left<-.5 || b.right>innerWidth+.5)errors.push(["clipped",tag.innerText]);
  }
  controls.forEach((el,i)=>{
    if(controls.slice(i+1).some(other=>collides(rect(el),rect(other))))errors.push(["overlap",el.className]);
  });
  const matrix=new DOMMatrix(projectionMatrix).multiply(new DOMMatrix(viewMatrix));
  const badges=all(".engine-callouts b");
  const offset=badges.map((el,i)=>{
    const p=matrix.transformPoint(new DOMPoint(-1.748+i*.127,1.29,i%2?.555:-.555));
    const r=rect(el);
    return Math.hypot(canvas.x+(1+p.x/p.w)*canvas.width/2-r.x-r.width/2,
      canvas.y+(1-p.y/p.w)*canvas.height/2-r.y-r.height/2);
  });
  const top=box(".engine-toolbar").bottom;
  const bottom=Math.min(box(".sim-cameras").top,box(".engine-phases").top);
  const key=box(".flow-key");
  const space=bottom-(key.top<scene.top+scene.height/2 && key.left<=innerWidth/2 ? Math.max(top,key.bottom):top);
  return {height:Math.round(canvas.height),space:Math.round(space),tags:tags.length,hidden,
          errorPx:+Math.max(...offset).toFixed(2),errors};
}"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    page.set_default_timeout(120000)
    cdp=page.context.new_cdp_session(page)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(hangar["layout"]["DRIVER"]+hangar["quality"]["PROBE"]+hangar["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/aircraft.html")
    page.locator(".sim-stage canvas").wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def button(name):
        return page.get_by_role("button",name=name,exact=True)

    def advance(render=False):
        page.evaluate("settle()")
        page.evaluate("render=>advanceGraphics([3,50,render])",render)

    def tap(name):
        assert button(name).is_visible(),name
        button(name).tap()
        advance()

    def resize(w,h,margins=()):
        page.set_viewport_size({"width":w,"height":h})
        cdp.send("Emulation.setSafeAreaInsetsOverride",{
            "insets":dict(zip(["top","right","bottom","left"],margins or (0,0,0,0)))})
        advance(bool(args.capture))

    advance()
    tap("Start engine")
    tap("Engine")
    cases=SIZES if args.capture or args.baseline else [*SIZES,*EXTRA,*hangar["insets"]["VIEWS"]]
    failures=[]
    for w,h,*margins in cases:
        resize(w,h,margins)
        result=page.evaluate(MEASURE)
        print(w,h,margins,result,flush=True)
        if result["errors"] or result["tags"]!=10 or result["errorPx"]>1 or result["space"]<100:
            failures.append((w,h,result))
        if args.capture:
            page.screenshot(path=args.capture/f"skyhawk-engine-{w}x{h}.png")
    if args.baseline:
        assert failures and failures[0][:2]==(400,320)
    else:
        assert not failures,failures[:3]
        for w,h in [(320,480),(400,320),(568,320)]:
            resize(w,h)
            yoke=page.locator(".flight-stick")
            assert not yoke.is_visible()
            tap("Controls")
            assert yoke.is_visible()
            assert page.get_by_role("slider",name="Mixture").is_visible()
            tap("Controls")
            assert not yoke.is_visible()
            tap("On plane")
            tap("Isolated")
            tap("Labels")
            assert not page.locator(".engine-callouts b").count()
            tap("Labels")
            tap("Hide UI")
            assert not page.locator(".engine-toolbar").is_visible()
            assert page.locator(".flight-canvas").bounding_box()["height"]==h
            tap("Show controls")
            tap("Orbit")
            tap("Controls")
            assert yoke.is_visible()
            tap("Engine")
            assert not yoke.is_visible()
            tap("Orbit")
            assert yoke.is_visible()
            tap("Controls")
            tap("Engine")
            assert not page.evaluate(MEASURE)["errors"]
            print(w,h,"independent deck, camera and labels passed",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
