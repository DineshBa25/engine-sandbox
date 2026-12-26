"""Project studio bodywork into the actual WebGL viewport and measure overlap."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

hangar=runpy.run_path(str(Path(__file__).with_name("check-hangar.py")))
MEASURE="""()=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const stage=rect('.converter-stage canvas'),tools=rect('.sim-heading'),
    gear=rect('.studio-shifter .gear-buttons'),cameras=rect('.sim-camera-row');
  const matrix=new DOMMatrix(projectionMatrix).multiply(new DOMMatrix(viewMatrix));
  const unit=2.1/.45, ground=-3.38;
  const points=[];
  // Sample the Acura's bumper, tires and roof in metres from the axle midpoint.
  for(const sign of [-1,1]) {
    for(const side of [-1,1]) {
      points.push([sign*1.368,0,side*.779],[sign*1.368,.34,side*.86],
                  [sign*2.23,.3,side*.64],[sign*.5,1.37,side*.46]);
    }
    points.push([sign*2.34,.32,0]);
  }
  const screen=points.map(([x,y,z])=>{
    const p=matrix.transformPoint(new DOMPoint(x*unit,ground+y*unit,z*unit));
    return [stage.x+(1+p.x/p.w)*stage.width/2,stage.y+(1-p.y/p.w)*stage.height/2];
  });
  const hits=r=>screen.filter(([x,y])=>x>=r.left && x<=r.right && y>=r.top && y<=r.bottom).length;
  const [x,y]=[0,1].map(i=>screen.map(point=>point[i]));
  return {stage:[stage.width,stage.height],tools:Math.ceil(tools.bottom-stage.top),
    keys:[gear.right-stage.left,gear.top-stage.top],bar:cameras.top-stage.top,
    width:Math.round(Math.max(...x)-Math.min(...x)),height:Math.round(Math.max(...y)-Math.min(...y)),
    gear:hits(gear),hud:hits(tools)+hits(cameras),
    outside:screen.length-hits(stage),zoom:+(projectionMatrix[5]*Math.tan(29*Math.PI/360)).toFixed(3)};
}"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},is_mobile=True,has_touch=True,
                          reduced_motion="reduce")
    page.set_default_timeout(180000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(hangar["layout"]["DRIVER"]+hangar["quality"]["PROBE"]+hangar["PROBE"])
    page.goto(f"http://127.0.0.1:{args.port}/?vehicle=integra")
    page.locator(".studio-shifter").wait_for()
    page.evaluate("document.fonts.ready")

    def advance(render=False):
        page.evaluate("settle()")
        page.evaluate("draw=>advanceGraphics([3,50,draw])",render)

    def tap(name,render=False):
        page.get_by_role("button",name=name,exact=True).tap()
        advance(render)

    for i,(w,h) in enumerate(hangar["SIZES"]):
        page.set_viewport_size({"width":w,"height":h})
        advance(bool(args.capture))
        if i==0:
            tap("Switch to manual",bool(args.capture))
        advance(bool(args.capture))
        result=page.evaluate(MEASURE)
        print(w,h,result,flush=True)
        if args.capture:
            page.screenshot(path=args.capture/f"studio-{w}x{h}.png")
        if not args.baseline:
            assert not (result["outside"] or result["gear"] or result["hud"]),result
            assert result["width"]>min(180,.57*w),result
        if args.baseline and (w,h) in [(400,320),(320,480)]:
            assert result["gear"]>0,result
    if not args.baseline:
        page.set_viewport_size({"width":400,"height":320})
        advance()
        tap("Switch to automatic")
        before=page.evaluate(MEASURE)
        assert not before["gear"] and not before["hud"]
        page.evaluate("window.reads=0")
        advance()
        assert page.evaluate("reads")==0
        tap("Hide vehicle tools")
        assert page.evaluate("projectionMatrix[8]===0 && projectionMatrix[9]===0")
        tap("Show vehicle tools")
        assert page.evaluate(MEASURE)==before
        for view in ("Front","Side","Rear","Orbit"):
            tap(view)
            result=page.evaluate(MEASURE)
            assert not (result["outside"] or result["gear"] or result["hud"]),(view,result)
        tap("Engine")
        assert page.evaluate("projectionMatrix[8]===0 && projectionMatrix[9]===0")
        tap("Orbit")
        assert page.evaluate(MEASURE)==before
        print("gear change, idle layout, tool visibility and presets passed",flush=True)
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
