"""Count WebGL submissions with the engine off and verify the studio wakes."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

hangar=runpy.run_path(str(Path(__file__).with_name("check-hangar.py")))
COUNT="""
window.draws=0;
window.passes=0;
for (const name of ["drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced","clear"]) {
  const gl=WebGL2RenderingContext.prototype, original=gl[name];
  gl[name]=function(...args) {
    if (this.canvas.closest(".converter-stage")) {
      if(name==="clear") passes++;
      else draws++;
    }
    return original.apply(this,args);
  };
}
window.addEventListener("engine:drivetrain", e=>window.drive=e.detail);
"""


def check(browser,args,model):
    page=browser.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,
                          reduced_motion="reduce")
    page.set_default_timeout(180000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(hangar["layout"]["DRIVER"]+hangar["quality"]["PROBE"]+COUNT)
    page.goto(f"http://127.0.0.1:{args.port}/?vehicle={model}")
    canvas=page.locator(".converter-stage canvas")
    canvas.wait_for(state="attached")
    page.evaluate("document.fonts.ready")

    def tap(name):
        target=page.get_by_role("button",name=name,exact=True)
        assert target.is_visible() and target.is_enabled(),name
        target.tap()
        page.evaluate("settle()")

    def step(n=1,show=False,ms=16):
        return page.evaluate("""async a=>{
            window.draws=window.passes=0;
            await advanceGraphics(a);
            return [passes,draws];
        }""",[n,ms,show])

    def idle():
        step(24)
        assert page.evaluate("!drive.running && drive.vehicleSpeed===0 && drive.engineRpm===0")
        result=step(60)
        print(model,"60 idle callbacks",result,flush=True)
        if args.baseline:
            assert result[0]>=60 and result[1]>0
        else:
            assert result==[0,0],result

    def live(action,telemetry=None):
        count=step()[1]
        if telemetry:
            # The engine publishes on its animation callback. The renderer can
            # run first, so check its next callback with that state available.
            assert page.evaluate(telemetry),action
            count+=step()[1]
        print(model,action,count,flush=True)
        assert count>0,action

    idle()
    if args.capture:
        for w,h in hangar["SIZES"]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("settle()")
            assert step(1,True)[1]>0
            # Capture after the inactive interval so a cleared buffer fails visually.
            if not args.baseline:
                assert step(60)==[0,0]
            page.screenshot(path=args.capture/f"{model}-parked-{w}x{h}.png")
            print(model,w,h,"resized",flush=True)

    if not args.baseline:
        tap("Front")
        live("preset")
        idle()
        canvas.evaluate("""el=>{
          const b=el.getBoundingClientRect();
          el.dispatchEvent(new WheelEvent("wheel",{clientX:b.left+b.width/2,clientY:b.top+b.height/2,
            bubbles:true,cancelable:true,deltaY:-120}));
        }""")
        live("zoom")
        step(160)
        idle()
        tap("Reset view")
        live("reset")
        idle()
        tap("Cutaway")
        live("cutaway")
        assert step(15)[0]>=15
        tap("Cutaway")
        live("body")
        idle()
        if model=="integra":
            tap("Hood")
            assert step(6)[0]>=6
            tap("Orbit")
            assert step(6)[0]>=6
            step(50,ms=50)
            idle()
            tap("Switch to manual")
            live("clutch","drive.manual")
            idle()
            tap("Upshift")
            live("gear","drive.gear===2")
            idle()
        tap("Start engine")
        live("start","drive.running")
        assert step(60,ms=50)[0]>=60
        assert page.evaluate("drive.running && drive.engineRpm>0")
        print(model,"engine running",flush=True)
    page.close()
    assert not errors,errors[:5]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--model",choices=["integra","sierra","miata"])
    cli.add_argument("--baseline",action="store_true")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for name in [args.model] if args.model else ("integra","sierra","miata"):
                check(browser,args,name)
        finally:
            browser.close()
