"""Follow the live engine output from chase to cabin and out onto the street."""
import argparse
from pathlib import Path
import runpy
import shutil
from playwright.sync_api import sync_playwright

quality=runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
probe="""
localStorage.setItem("port-alder.v1.truck",JSON.stringify({
  x:-440,z:6,heading:0,height:0,pitch:0,bank:0
}));
window.poses=[];
addEventListener("engine:drivetrain",e=>window.car=e.detail);
addEventListener("engine:perspective",e=>poses.push(e.detail));
const connect=AudioNode.prototype.connect;
AudioNode.prototype.connect=function(dest,...args) {
  if(this instanceof AudioWorkletNode && this.parameters.has('frontL')){
    window.voice=this;
    this.addEventListener('processorerror',()=>console.error('Audio processor failed'));
  }
  return connect.call(this,dest,...args);
};
window.readVoice=()=>[poses.at(-1),voice.parameters.get('cab').value,
  Object.fromEntries(['frontL','frontR','tailL','tailR','bay'].map(k=>[k,voice.parameters.get(k).value])),car.running];
window.received=()=>['frontL','frontR','tailL','tailR'].every(k=>
  Math.abs(voice.parameters.get(k).value-poses.at(-1)[k])<.001);
"""

def check(browser,args,model):
    page=browser.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True)
    page.set_default_timeout(180000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(quality["layout"]["DRIVER"]+quality["PROBE"]+probe)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={model}&weather=clear")
    page.locator(".road-wheel").wait_for()
    page.evaluate("stepFrame()")

    def step(n,shot=None):
        page.evaluate("args=>advanceGraphics(args)",[n,50,False])
        if args.capture and shot:
            # Ensure the last draw includes the 80 ms mirror refresh.
            page.evaluate("advanceGraphics([1,100,true])")
            page.screenshot(path=args.capture/f"{model}-{shot}.png")
    def read(name):
        page.wait_for_function("received()",polling=50,timeout=3500)
        state=page.evaluate("readVoice()")
        print(model,name,state,errors[:2],flush=True)
        assert state[3] and not errors
        return state
    step(8)
    page.get_by_role("button",name="Start engine",exact=True).tap()
    page.keyboard.down('s')
    step(40)
    page.wait_for_function("!!window.voice && voice.context.state==='running'",polling=60)
    assert read("chase")[1]==0
    page.get_by_role("button",name="Driver",exact=True).tap()
    step(8,"seat")
    page.wait_for_function("readVoice()[1]===1",polling=60,timeout=3000)
    read("cabin")
    if model=="integra":
        page.keyboard.press("o")
        step(19)
        opened=read("opening")[0]["opening"]
        assert 0<opened<1
        step(24,"open")
        page.wait_for_function("Math.abs(readVoice()[1]-.46)<.001",polling=60,timeout=3000)
        assert read("open")[0]["opening"]==1
        page.keyboard.press("o")
        step(40)
        assert read("shut")[0]["opening"]==0
    page.keyboard.press("f")
    step(8,"beside")
    page.keyboard.up('s')
    assert page.locator(".walk-pad").is_visible()
    page.wait_for_function("readVoice()[1]===0",polling=50,timeout=3500)
    near=read("walk")
    assert near[0]["perspective"]=="exterior" and near[2]["frontL"]>near[2]["frontR"]+.18
    def move(key,frames,shot=None):
        page.keyboard.down(key)
        step(frames,shot)
        page.keyboard.up(key)
    move("s",34,"rear")
    rear=read("rear")[2]
    assert rear["tailL"]>1.3*rear["frontL"]
    move("w",62,"nose")
    front=read("front")[2]
    assert front["frontL"]>1.3*front["tailL"]
    move("w",54,"away")
    away=read("distant")[2]
    for source in ("frontL","tailL"):
        assert away[source]<near[2][source]*.6
    if model=="integra":
        move("s",54)
        move("a",20)
        move("ArrowLeft",35,"closed")
        page.keyboard.press("e")
        step(24,"hood")
        assert abs(read("hood")[2]["bay"]-.68)<.002
        page.keyboard.press("e")
        step(24)
        assert read("closed")[2]["bay"]==0
    page.keyboard.press('f')
    step(9)
    assert page.locator(".road-wheel").is_visible()
    seated=read("return")
    assert all(seated[2][k]==1 for k in ("frontL","frontR","tailL","tailR"))
    assert not errors,errors[:4]
    page.close()

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--model",choices=["integra","sierra"])
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for model in [args.model] if args.model else ["integra","sierra"]:
                check(browser,args,model)
        finally:
            browser.close()
