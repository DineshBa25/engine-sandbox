"""Render actual wheel audio on matched surfaces and mix a captured drive in stereo."""
import argparse
import base64
from array import array
import json
import math
from pathlib import Path
import shutil
import subprocess
import wave
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
render="""async ({model,mode,trace})=>{
  const rate=48000;
  const count=trace ? trace.length:345;
  const ctx=new OfflineAudioContext(2,rate*count/50,rate);
  const street=ctx.createGain();
  street.gain.value=.55*.66;
  street.connect(ctx.destination);
  const rolling=wheelSound(ctx,street);
  const truck=model==='sierra',cab=mode==='cabin';
  const shoulder=mode==="shoulder" ? makeShoulderTest(truck):null;
  const engine=trace ? build(ctx,model):null;
  if(engine){
    await engine.ready;
    if(!engine.worklet)throw Error("Missing engine processor");
  }
  const contact={speed:0,lateral:0,radius:truck?.45:.322,slip:0,brakeSlip:0,bump:0,cabin:cab,gravel:false};
  function step(i){
    const t=i/50;
    let wet=mode==='dry'?0:1;
    if(trace){
      const row=trace[i],v=row.settings;
      contact.speed=row.vehicleSpeed;
      contact.brakeSlip=row.brakeSlip??0;
      contact.absPulses=row.absActive ? row.absPulses:0;
      engine.update({rpm:v.rpm,cylinders:truck ? 8:4,throttle:row.throttle,
        stage:v.stage===1?"prime":v.stage===2?"crank":null,
        running:v.stage!==3&&!!(v.rpm||v.stage),firing:!!v.ignition,load:v.load,boost:v.boost,
        audioMode:"SYNTH",volume:.55,resonance:v.resonance,rumble:v.rumble,
        growl:v.growl,burble:v.burble,dirt:v.dirt,noise:v.hiss,combustion:.4,
        perspective:cab?"cabin":"exterior",exhaust:"STOCK"});
    }else if(shoulder){
      wet=0;
      contact.speed=t<.4||t>=6.3?0:t<3.4?15.24:24.384;
      contact.grooves=shoulder(t>=1.3&&t<2.95 ? 1:t>=4.15&&t<5.8 ? -1:0);
    }else{
      contact.speed=t<.4||t>6.3?0:20;
      wet=Number(t>=1.4&&t<3.4);
      contact.cabin=t>=2.4&&t<3.4;
      contact.gravel=t>=3.4&&t<4.4;
      contact.bump=t>=3.92&&t<3.98?.75:0;
      contact.slip=t>=4.4&&t<5.4?.13:0;
      contact.lateral=t>=4.4&&t<5.4?7:0;
    }
    rolling(contact,wet);
  }
  step(0);
  const marks=Array.from({length:count-1},(_,i)=>ctx.suspend((i+1)/50));
  const done=ctx.startRendering();
  for(let i=0;i<marks.length;i++){
    await marks[i];
    step(i+1);
    await ctx.resume();
  }
  const buffer=await done;
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
  const pcm=new Int16Array(l.length*2);
  let peak=0;
  for(let j=0;j<l.length;j++){
    peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));
    pcm[j*2]=Math.round(l[j]*32767);
    pcm[j*2+1]=Math.round(r[j]*32767);
  }
  const bytes=new Uint8Array(pcm.buffer);
  let str="";
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return [peak,btoa(str)];
}"""

def record(page,folder,model,mode,trace=None):
    peak,encoded=page.evaluate(render,dict(model=model,mode=mode,trace=trace))
    assert .005<peak<.98,peak
    data=base64.b64decode(encoded)
    with wave.open(str(folder/(model+"-"+mode+".wav")),"wb") as stream:
        stream.setparams((2,2,48000,0,"NONE",""))
        stream.writeframes(data)
    pcm=array("h",data)
    def power(a,b,side=None):
        window=pcm[round(48000*a)*2:round(48000*b)*2]
        if side is not None:
            window=window[side::2]
        return math.sqrt(sum(x*x for x in window)/len(window))/32767
    if trace:
        print(model,mode,"peak",round(peak,4),"pull",round(power(5,9),5),
              "lift",round(power(10.5,11.1),5),flush=True)
        end=len(trace)/50
        assert power(end-.12,end)<.0001 and power(1.35,1.88)>.005
    elif mode=="shoulder":
        # The same strip passes under the right wheels on departure and
        # the left wheels when returning from the shoulder.
        for a,side,hz in [(1.7,1,50),(4.55,0,80)]:
            near=power(a,a+1,side)
            far=power(a,a+1,1-side)
            channel=pcm[round(a*48000)*2+side:round((a+1)*48000)*2:2]
            def tone(f):
                w=math.tau*f/48000
                return abs(sum(v*complex(math.cos(w*j),math.sin(w*j)) for j,v in enumerate(channel)))
            print(model,mode,hz,"Hz, near and far RMS",round(near,5),round(far,5),"peak",round(peak,4),flush=True)
            assert near>far*1.22 and tone(hz)>max(tone(hz-4),tone(hz+4))*3
        assert power(6.75,6.88)<.0001
    else:
        levels=[power(i+.78,i+1.27) for i in range(6)]
        print(model,mode,"peak",round(peak,4),"dry,wet,cabin,gravel,slip,dry",
              [round(x,6) for x in levels],flush=True)
        assert power(.0,.35)==0 and power(6.75,6.88)<.0001
        assert levels[1]>levels[0] and levels[2]<levels[1]
        assert min(levels[3:5])>levels[0] and power(4.8,5.26,1)>power(4.8,5.26,0)

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--pulls",type=Path,help="Data from check-engine-pull.py")
    cli.add_argument("--capture",type=Path,default=Path(".cache/rolling"))
    args=cli.parse_args()
    args.capture.mkdir(parents=True,exist_ok=True)
    source=(root/"src/engineAudio.ts").read_text()+"""
import {tireSound} from "./city/tireSound";
import {terrainRide} from "./components/powertrain/terrainRide";
import {integraLayout,vehicleLayout,unitsPerMetre} from "./components/powertrain/layout";
import {chassisFor} from "./components/powertrain/dynamics";
import {center} from "./city/highlands/route";
import {normalScale, highwaySlope, grooveOffset, highwayEdges} from "./city/highlands/highway";
window.makeShoulderTest=(truck)=>{
  const layout=truck ? vehicleLayout:integraLayout;
  const ride=terrainRide(layout,chassisFor(truck?"sierra":"integra"));
  const z=2150,heading=Math.PI/2+Math.atan(highwaySlope(z));
  const strip=highwayEdges(z).outer+grooveOffset;
  return side=>{
    const across=side ? strip-side*layout.wheelCenterZ/unitsPerMetre:1.95;
    return ride(center(z)-across/normalScale(z),z,heading,.02,true).grooves;
  };
};
window.wheelSound=tireSound;
window.build=buildGraph;
"""
    script=subprocess.check_output([root/"node_modules/.bin/esbuild","--loader=ts","--bundle",
        "--platform=browser","--format=iife","--log-level=warning"],input=source,text=True,cwd=root/"src")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            page=browser.new_page()
            page.route("http://127.0.0.1/sound",lambda r:r.fulfill(
                content_type="text/html",body="<!doctype html><title>Rolling test</title>"))
            page.goto("http://127.0.0.1/sound")
            page.add_script_tag(content=script)
            for model in ["integra","sierra"]:
                record(page,args.capture,model,"surface")
                record(page,args.capture,model,"shoulder")
                if args.pulls:
                    trace=json.loads((args.pulls/(model+".json")).read_text())
                    for mode in ("dry","wet","cabin"):
                        record(page,args.capture,model,mode,trace)
        finally:
            browser.close()

if __name__=="__main__":
    main()
