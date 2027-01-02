"""Recover vehicle and street sound on Unmute while holding the foot brake."""
import argparse
from pathlib import Path
import runpy
import shutil

from playwright.sync_api import sync_playwright

flight=runpy.run_path(str(Path(__file__).with_name("check-flight-view.py")))
HORN_PROBE="""
window.customVoices=[];
const periodic=OscillatorNode.prototype.setPeriodicWave;
OscillatorNode.prototype.setPeriodicWave=function(wave){
  periodic.call(this,wave);
  const stop=this.stop.bind(this);
  this.stop=(t)=>{this.stopped=true;stop(t)};
  customVoices.push(this);
};
"""
OUTPUT=HORN_PROBE+"""
const Device=window.AudioContext;
window.audioMode="blocked";
window.opens=window.closes=0;
window.liveOutputs=[];
window.AudioContext=class extends Device {
  constructor(){
    opens++;
    if(audioMode==="blocked")throw new DOMException("Output denied","NotAllowedError");
    super();
    liveOutputs.push(this);
    if(audioMode==="suspended"){
      Object.defineProperty(this,"state",{get:()=>"suspended"});
      this.resume=()=>Promise.reject(new DOMException("Resume denied","NotAllowedError"));
    }
  }
  close(){closes++;return super.close()}
};
window.addEventListener("engine:drivetrain",e=>window.driveState=e.detail);
"""


def check(browser,args):
    page=browser.new_page(viewport={"width":400,"height":320},has_touch=True,
                          is_mobile=True,reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script(flight["layout"]["ROAD_PANEL"]+flight["layout"]["DRIVER"]+flight["quality"]["PROBE"]+OUTPUT)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle=integra")
    page.wait_for_selector(".sim-stage canvas")
    page.evaluate("stepFrame()")
    cdp=page.context.new_cdp_session(page)
    toggle=page.locator("#muteToggle")

    def step(draw=False):
        page.evaluate("v=>advanceGraphics([12,75,v])",draw)
        return page.evaluate("[opens,closes,driveState.running,driveState.brake]")

    def press(name):
        b=page.locator(".road-pedal."+name).bounding_box()
        point={"x":b["x"]+b["width"]/2,"y":b["y"]+3,"id":1}
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
        return point

    def release():
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})

    def button(label):
        return page.get_by_role("button",name=label,exact=True)

    press("throttle")
    initial=step()
    release()
    print("failed requests",initial,flush=True)
    assert initial[:3]==[2,0,True],initial
    for camera in ("Driver","Chase"):
        button(camera).tap()
        assert step()[0]==2
    held=press("brake")
    assert step()==[2,0,True,100]
    flight["tap_while_holding"](page,cdp,[held],button("Mute"))
    print("after second finger",toggle.get_attribute("aria-label"),flush=True)
    if args.baseline:
        assert toggle.get_attribute("aria-label")=="Mute"
        release()
        button("Mute").tap()
        page.evaluate("audioMode='allowed'")
        button("Unmute").tap()
        assert step()[0]==2 and not errors,errors
        print("no retry after unmute",flush=True)
        page.close()
        return
    assert toggle.get_attribute("aria-label")=="Unmute"
    page.evaluate("audioMode='suspended'")
    flight["tap_while_holding"](page,cdp,[held],button("Unmute"))
    failed=step()
    assert failed==[4,2,True,100],failed
    flight["tap_while_holding"](page,cdp,[held],button("Mute"))
    assert step()==failed
    page.evaluate("audioMode='allowed'")
    flight["tap_while_holding"](page,cdp,[held],button("Unmute"))
    assert step()==[6,2,True,100]
    page.wait_for_function("liveOutputs.slice(-2).every(c=>c.state==='running')",timeout=20000)
    release()
    for view in ("Chase","Driver"):
        if view=="Driver":
            button("Driver").tap()
        step()
        started=page.evaluate("customVoices.length")
        button("Horn").tap()
        step()
        voices=page.evaluate("n=>customVoices.slice(n).map(x=>x.context.state)",started)
        assert voices==["running","running"],(view,voices)
        print(view,"horn",voices,flush=True)
    button("Chase").tap()
    step()
    # Hold the foot brake while a second finger sounds the horn. A key
    # can take over the same pair of diaphragms until both sources lift.
    held=press("brake")
    b=button("Horn").bounding_box()
    point={"x":b["x"]+b["width"]/2,"y":b["y"]+b["height"]/2,"id":2}
    started=page.evaluate("customVoices.length")
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[held,point]})
    assert step()[-1]==100
    def stopped():
        return page.evaluate("n=>customVoices.slice(n).map(v=>!!v.stopped)",started)
    assert stopped()==[False,False],stopped()
    page.keyboard.down("h")
    release()
    step()
    assert stopped()==[False,False],stopped()
    page.keyboard.up("h")
    step()
    assert stopped()==[True,True],stopped()
    print("Both horn voices held through touch and H, then released",flush=True)
    for w,h in flight["SIZES"]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("settle()")
        held=press("brake")
        for current,after in [("Mute","Unmute"),("Unmute","Mute")]:
            flight["tap_while_holding"](page,cdp,[held],button(current))
            state=step(bool(args.capture and after=="Unmute"))
            assert state==[6,2,True,100] and toggle.get_attribute("aria-label")==after,state
            if args.capture and after=="Unmute":
                page.screenshot(path=args.capture/f"mute-{w}x{h}.png")
        print("unmuted",w,h,state,flush=True)
        release()
        assert step()[-1]==0
    assert not errors,errors[:4]
    page.close()


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--capture",type=Path)
    cli.add_argument("--baseline",action="store_true")
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        chromium=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(chromium,args)
        finally:
            chromium.close()
