"""Record the production audio processor against a stepped drive in Port Alder."""
import argparse
from array import array
import base64
import json
from pathlib import Path
import runpy
import shutil
import wave
from playwright.sync_api import sync_playwright

qa=runpy.run_path(str(Path(__file__).with_name("check-quality.py")))
TRACE="""
const create=URL.createObjectURL.bind(URL);
let patch, config, values={}; window.recordMotor=false;
window.pull=[];
window.impacts=0;
window.addEventListener('engine:drive-input',e=>{
  if(window.recordMotor && e.detail.blockedTravel)window.impacts++;
});
URL.createObjectURL=obj=>{
  if(obj.type==='text/javascript')patch=obj;
  return create(obj);
};
const Worklet=window.AudioWorkletNode;
window.AudioWorkletNode=class extends Worklet {
  constructor(ctx,name,options){
    super(ctx,name,options);
    if(name!=="exhaust-pressure")return;
    config=options;
    window.engineNode=this;
    this.addEventListener("processorerror",()=>console.error("Audio processor failed"));
    for(const [key,parameter] of this.parameters){
      const set=parameter.setValueAtTime.bind(parameter);
      parameter.setValueAtTime=(v,t)=>{
        values[key]=v;
        if(window.recordMotor && pull.length)pull[pull.length-1].settings[key]=v;
        return set(v,t);
      };
    }
  }
};
window.addEventListener('engine:drivetrain',e=>{
  const {gear,engineRpm,vehicleSpeed,transmission,brake,brakeSlip,absActive,absPulses,reduction,turbineRpm,throttle,inputTorque}=e.detail;
  if(window.recordMotor)pull.push({gear,engineRpm,vehicleSpeed,transmission,brake,brakeSlip,absActive,absPulses,reduction,turbineRpm,throttle,inputTorque,settings:{...values}});
});
// The long straight on runway 36 avoids intersections and cross traffic.
localStorage.setItem("port-alder.v1.truck",JSON.stringify({
  x:-440,z:6,heading:0,height:0,pitch:0,bank:0
}));
window.renderDrive=async(cabin)=>{
  const hz=48000;
  const ctx=new OfflineAudioContext(1,pull.length*hz/50,hz);
  const url=create(patch);
  await ctx.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);
  const engine=new Worklet(ctx,"exhaust-pressure",config);
  const master=ctx.createGain();
  engine.connect(master).connect(ctx.destination);
  master.gain.value=0;
  const v8=config.processorOptions.order.length===8;
  const prev={};
  for(let i=0;i<pull.length;i++){
    const s={...pull[i].settings,cab:Number(cabin)};
    for(const [k,v] of Object.entries(s))if(prev[k]!==v){
      engine.parameters.get(k).setValueAtTime(v,i/50);
      prev[k]=v;
    }
    if(!i || !!(s.rpm || s.stage)!==!!(pull[i-1].settings.rpm || pull[i-1].settings.stage))
      master.gain.setTargetAtTime(s.rpm || s.stage ? .55*(v8 ? .94:1.12):0,i/50,.024);
  }
  const data=(await ctx.startRendering()).getChannelData(0);
  const pcm=new Int16Array(data.length);
  let peak=0;
  for(let i=0;i<data.length;i++){
    peak=Math.max(peak,Math.abs(data[i]));
    pcm[i]=Math.round(data[i]*32767);
  }
  const bytes=new Uint8Array(pcm.buffer);
  let str="";
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return [peak,btoa(str)];
}
"""

def check(browser,args,car):
    page=browser.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True)
    page.set_default_timeout(210000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
    page.add_init_script(qa["layout"]["DRIVER"]+qa["PROBE"]+TRACE)
    page.goto(f"http://127.0.0.1:{args.port}/?city&vehicle={car}")
    page.locator(".road-wheel").wait_for()
    page.evaluate("stepFrame()")
    def advance(n,frame=None):
        page.evaluate("args=>advanceGraphics(args)",[n,20,bool(frame)])
        if frame:
            page.screenshot(path=args.capture/f"{car}-{frame}.png")
    advance(18)
    page.get_by_role("button",name="Start engine",exact=True).tap()
    page.wait_for_function("!!window.engineNode && engineNode.context.state==='running'",polling=70,timeout=20000)
    page.evaluate("window.recordMotor=true")
    advance(124)
    print(car,"idle",page.evaluate("[pull.length,pull.at(-1)?.settings,engineNode.context.state]"),flush=True)
    assert page.evaluate("pull.length>100")
    page.keyboard.down("w")
    for second in range(1,8):
        advance(50,"load" if second==5 else None)
    page.keyboard.up("w")
    advance(48,"lift")
    advance(38)
    page.keyboard.down("s")
    advance(176)
    advance(7)
    page.get_by_role("button",name="Stop engine",exact=True).tap()
    advance(50)
    page.evaluate("window.recordMotor=false")
    page.keyboard.up("s")
    trip=page.evaluate("window.pull")
    impacts=page.evaluate("impacts")
    print(car,"obstructions",impacts,flush=True)
    assert impacts==0
    out=args.capture
    (out/(car+".json")).write_text(json.dumps(trip))
    print(car,len(trip),"gears",sorted(set(r["gear"] for r in trip)),
          "max rpm",round(max(r["engineRpm"] for r in trip)),
          "mph",round(max(r["vehicleSpeed"] for r in trip)*2.237),
          "end speed",trip[-1]["vehicleSpeed"],"errors",errors[:2],flush=True)
    assert len(trip)==793 and trip[474]["vehicleSpeed"]>20
    high=[r for r in trip if r["throttle"]>98]
    cuts=sum(not r["settings"]["ignition"] for r in high)
    print("Cut frames under full pedal",cuts,flush=True)
    if not args.before:
        assert cuts==0
        assert max(r["engineRpm"] for r in trip[29:60])>1050
        peak_torque=519.3 if car=="sierra" else 260
        assert all(abs(r["settings"]["load"]-r["inputTorque"]/peak_torque)<.001 for r in high)
        assert all(r["settings"]["throttle"]>.97 for r in high)
        rundown=[r for r in trip if r["settings"]["stage"]==3]
        assert len(rundown)>15
        assert all(not r["settings"]["ignition"] and not r["settings"]["load"] for r in rundown)
        # The drivetrain publishes just before the matching audio update.
        assert all(abs(r["engineRpm"]-r["settings"]["rpm"])<1 for r in rundown[1:])
    assert trip[-1]["vehicleSpeed"]<.1 and not trip[-1]["settings"]["rpm"]
    assert not errors,errors[:3]
    assert any(r["settings"]["load"]>.8 and r["engineRpm"]>2000 for r in trip)
    if car=="sierra":
        assert max(r["gear"] for r in trip)>=2 and not any(r["settings"]["boost"] for r in trip)
    else:
        assert max(r["settings"]["boost"] for r in trip)>.5
    for mode in ("street","cabin"):
        peak,encoded=page.evaluate("inside=>renderDrive(inside)",mode=="cabin")
        assert .005<peak<.95,peak
        data=base64.b64decode(encoded)
        pcm=array("h",data)
        rms=(sum(x*x for x in pcm)/len(pcm))**.5/32767
        print(car,mode,"peak",round(peak,5),"rms",round(rms,5),flush=True)
        if not args.before:
            assert max(map(abs,pcm[round(15.02*48000):round(15.18*48000)]))>20
            assert max(map(abs,pcm[-4800:]))<=1
        with wave.open(str(out/(car+"-"+mode+".wav")),"wb") as f:
            f.setparams((1,2,48000,0,"NONE",""))
            f.writeframes(data)
    assert not errors,errors
    page.close()

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--before",action="store_true")
    cli.add_argument("--port",type=int,default=4173)
    cli.add_argument("--model",choices=("integra","sierra"))
    cli.add_argument("--capture",type=Path,default=Path(".cache/engine-pulls"))
    args=cli.parse_args()
    args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for model in ([args.model] if args.model else ["sierra","integra"]):
                check(browser,args,model)
        finally:
            browser.close()
