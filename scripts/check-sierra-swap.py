"""Check Sierra engine changes and the matching audio and transmission controls."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

qa=runpy.run_path(str(Path(__file__).with_name("check-quality.py")))

def check(browser,port):
    page=browser.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True)
    page.set_default_timeout(50000)
    errors=[]
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(qa["layout"]["DRIVER"]+qa["PROBE"]+"""
      window.addEventListener("engine:drivetrain",e=>window.drive=e.detail);
      window.soundLog=[];
      const Power=window.AudioWorkletNode;
      window.AudioWorkletNode=class extends Power {
        constructor(ctx,name,opt){
          super(ctx,name,opt);
          if(name==="exhaust-pressure")soundLog.push({...opt.processorOptions,ctx});
        }
      };
    """)
    page.goto(f"http://127.0.0.1:{port}/?vehicle=sierra")
    def step(n=4):
        page.evaluate("n=>advanceGraphics([n,50,false])",n)
    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap()
        step()
    def current(n):
        page.locator(".converter-stage canvas").wait_for()
        step()
        count,turbo,gears=page.evaluate("""()=>[drive.cylinders,drive.turbo,
          document.querySelectorAll('input[id^=gear]').length]""")
        print("Selected",page.url,count,"turbo",turbo,"ratios",gears,flush=True)
        assert (count,turbo,gears)==(n,n==4,6 if n==4 else 10)
    current(8)
    tap("Show simulator panels")
    tap("2.7 L I4")
    current(4)
    tap("Show simulator panels")
    tap("Panel neutral")
    tap("Hide simulator panels")
    tap("Start engine")
    step(32)
    page.wait_for_function("soundLog.length===1",polling=80)
    assert page.evaluate("drive.running && soundLog[0].cc===2727")
    tap("Show simulator panels")
    assert page.get_by_role("button",name="5.3 L V8",exact=True).is_disabled()
    tap("Hide simulator panels")
    tap("Stop engine")
    step(15)
    tap("Show simulator panels")
    tap("5.3 L V8")
    current(8)
    tap("Start engine")
    step(32)
    page.wait_for_function("soundLog.length===2 && soundLog[0].ctx.state==='closed'",polling=80)
    assert page.evaluate("drive.running && soundLog[1].cc===5328")
    page.locator(".vehicle-selector").select_option("integra")
    step(7)
    tap("Start engine")
    step(32)
    page.wait_for_function("soundLog.length===3 && soundLog[1].ctx.state==='closed'",polling=80)
    assert page.evaluate("drive.running && soundLog[2].cc===1498 && drive.turbo && drive.cylinders===4")
    print("Audio",page.evaluate("soundLog.map(s=>[s.cc,s.ctx.state])"),flush=True)
    assert not errors,errors[:2]
    page.close()

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args.port)
        finally:
            browser.close()
