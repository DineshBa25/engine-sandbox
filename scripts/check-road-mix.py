"""Listen at the output of the real tire filters while driving and changing camera."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

hill=runpy.run_path(str(Path(__file__).with_name("check-neutral-grade.py")))
probe="""
const connect=AudioNode.prototype.connect;
const destinations=new WeakMap();
AudioNode.prototype.connect=function(other,...args) {
  const next=destinations.get(this)||[];
  next.push(other);
  destinations.set(this,next);
  return connect.call(this,other,...args);
};
const start=AudioBufferSourceNode.prototype.start;
window.patches=0;
window.rocks=0;
AudioBufferSourceNode.prototype.start=function(...args){
  const duration=this.buffer?.duration || 0;
  if(Math.abs(duration-7.37)<.001){
    patches++;
    window.contact=this;
  }
  if(duration===11)rocks++;
  return start.apply(this,args);
};
window.watchRoad=()=>{
  const path=(node,n)=>n ? path(destinations.get(node)[0],n-1):node;
  // texture, load, pan, pair, band, level, sum, shell.
  const shell=path(contact,7);
  if(shell.type!=="lowpass")throw Error("No cabin filter");
  window.shell=shell;
  const meter=shell.context.createAnalyser();
  meter.fftSize=2048;
  connect.call(shell,meter);
  const data=new Float32Array(meter.fftSize);
  window.level=()=>{
    meter.getFloatTimeDomainData(data);
    return Math.sqrt(data.reduce((a,v)=>a+v*v,0)/data.length);
  };
};
"""

def check(browser,args,model):
    page=browser.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True)
    errors=[]
    page.set_default_timeout(210000)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    mountain=model=="sierra"
    position="startOnWetTrail(false);" if mountain else """
      localStorage.setItem('port-alder.v1.truck',JSON.stringify({
        x:-440,z:6,heading:0,height:0,pitch:0,bank:0
      }));"""
    page.add_init_script(hill["layout"]["DRIVER"]+hill["quality"]["PROBE"]+hill["ROAD"]+position+probe)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={model}&weather=rain")
    page.locator(".road-wheel").wait_for()
    page.evaluate("stepFrame()")
    def go(n,shot=None):
        page.evaluate("args=>advanceGraphics(args)",[n,30,bool(shot)])
        if shot:
            page.screenshot(path=args.capture/f"{model}-{shot}.png")
    def click(text):
        page.get_by_role("button",name=text,exact=True).tap()
    page.keyboard.down("s")
    go(20)
    click("Start engine")
    go(50)
    page.keyboard.up("s")
    page.keyboard.down("w")
    go(48,"exterior")
    page.keyboard.up("w")
    print(model,page.evaluate("[patches,rocks,car.vehicleSpeed,pose?.z]"),errors[:2],flush=True)
    assert page.evaluate("patches===2 && car.vehicleSpeed>1")
    assert page.evaluate("rocks") == int(mountain)
    page.evaluate("watchRoad()")
    page.wait_for_function("shell.frequency.value>8000 && level()>.00001",polling=60,timeout=5000)
    print(model,"exterior",page.evaluate("[shell.frequency.value,level()]"),flush=True)
    click("Driver")
    go(6,"driver")
    page.wait_for_function("shell.frequency.value<1500 && level()>.00001",polling=60,timeout=5000)
    print(model,"cabin",page.evaluate("[shell.frequency.value,level()]"),flush=True)
    page.keyboard.down("s")
    go(105)
    page.wait_for_function("car.vehicleSpeed<.01 && level()<.00001",polling=60,timeout=5000)
    print(model,"stopped",page.evaluate("[car.vehicleSpeed,level()]"),flush=True)
    assert not errors,errors[:4]
    page.close()

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--model",choices=("integra","sierra"))
    cli.add_argument("--capture",type=Path,default=Path(".cache/rolling-views"))
    args=cli.parse_args()
    args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for model in ([args.model] if args.model else ["integra","sierra"]):
                check(browser,args,model)
        finally:
            browser.close()
