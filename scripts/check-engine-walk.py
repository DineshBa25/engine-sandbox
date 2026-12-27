"""Record a stationary car from the grille, passenger side, tips and down the street."""
import argparse
from array import array
import base64
import math
from pathlib import Path
import shutil
import subprocess
import wave

from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
source="""
import * as T from "three";
import {engineListener} from "./components/powertrain/engineListener";
import {vehicleLayout,integraLayout,unitsPerMetre as u} from "./components/powertrain/layout";
window.record=async model=>{
  const hz=48000, ctx=new OfflineAudioContext(2,hz*15,hz);
  const graph=buildGraph(ctx,model);
  await graph.ready;
  if(!graph.worklet)throw Error("Missing processor");
  const truck=model==="sierra",layout=truck ? vehicleLayout:integraLayout;
  const floor=layout.wheelCenterY-layout.rollingRadius;
  const camera=new T.PerspectiveCamera(),assembly=new T.Group(),engine=new T.Group();
  assembly.add(engine);
  if(!truck){
    // Same mount as transaxle(), with the floor and model scale applied.
    engine.position.set(-1.61*u,floor+.515*u,-.415*u);
    engine.rotation.y=Math.PI/2;
    engine.scale.setScalar(.129*u);
  }
  const listen=engineListener(camera,assembly,engine,model);
  const controls={rpm:truck?675:775,cylinders:truck?8:4,throttle:0,running:true,firing:true,
    load:0,boost:0,audioMode:"SYNTH",volume:.55,resonance:.4,rumble:.7,growl:.55,burble:.6,
    dirt:.55,noise:.35,combustion:.4,exhaust:"STOCK"};
  const onChange=e=>graph.update({...controls,...e.detail});
  addEventListener("engine:perspective",onChange);
  const center=truck?.59:0,radius=truck?4.05:3.42;
  const clamp=x=>Math.min(1,Math.max(0,x));
  function position(t){
    const a=Math.PI/2*(clamp((t-2.5)/2.5)+clamp((t-7)/2.5));
    const x=center-radius*Math.cos(a)+Math.max(0,t-12)*2.35;
    camera.position.set(x*u,floor+u*1.65,-2.25*u*Math.sin(a));
    camera.lookAt(center*u,floor+.64*u,0);
    listen("exterior",0,true);
  }
  position(0);
  const points=Array.from({length:749},(_,i)=>ctx.suspend((i+1)/50));
  const result=ctx.startRendering();
  for(let i=0;i<points.length;i++){
    await points[i];
    position((i+1)/50);
    await ctx.resume();
  }
  const buffer=await result;
  removeEventListener("engine:perspective",onChange);
  graph.dispose();
  const pcm=new Int16Array(buffer.length*2);
  for(let side=0;side<2;side++){
    const x=buffer.getChannelData(side);
    for(let i=0;i<x.length;i++){
      if(!Number.isFinite(x[i])||Math.abs(x[i])>=1)throw Error("Invalid sample");
      pcm[2*i+side]=Math.round(x[i]*32767);
    }
  }
  let data="";
  const bytes=new Uint8Array(pcm.buffer);
  for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(data);
};
"""

def check(page,model,capture):
    raw=base64.b64decode(page.evaluate("model=>record(model)",model))
    with wave.open(str(capture/(model+".wav")),"wb") as out:
        out.setparams((2,2,48000,0,"NONE",""))
        out.writeframes(raw)
    pcm=array("h",raw)
    def levels(t,side):
        # The first difference weights high frequencies. Divide by total
        # RMS to separate changes in timbre from distance attenuation.
        x=pcm[round(t*48000)*2+side:round((t+1.5)*48000)*2:2]
        power=sum(v*v for v in x)
        return (math.sqrt(power/len(x))/32767,math.sqrt(sum((a-b)**2 for a,b in zip(x,x[1:]))/power))
    nose,side,back,away=[[levels(t,i) for i in range(2)] for t in (.5,5.25,10,13.5)]
    for name,pair in zip(("front","side","rear","away"),(nose,side,back,away)):
        print(model,name,"RMS and normalized difference per ear",
              [[round(a,5),round(b,5)] for a,b in pair],flush=True)
    assert nose[0][1]>back[0][1]*1.15
    # Looking toward +Z from the passenger side puts the grille (-X)
    # on the listener's right and the exhaust on the left.
    assert side[1][1]>side[0][1]*1.15
    assert away[0][0]<back[0][0]*.55

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--capture",type=Path,default=Path(".cache/engine-walk"))
    args=cli.parse_args()
    args.capture.mkdir(parents=True,exist_ok=True)
    bundle=subprocess.check_output([root/"node_modules/.bin/esbuild","--loader=ts","--bundle",
        "--platform=browser","--format=iife","--log-level=warning"],
        input=(root/"src/engineAudio.ts").read_text()+source,text=True,cwd=root/"src")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            page=browser.new_page()
            page.route("http://127.0.0.1/walk",lambda r:r.fulfill(content_type="text/html",body="<!doctype html>"))
            page.goto("http://127.0.0.1/walk")
            page.add_script_tag(content=bundle)
            for model in ["sierra","integra"]:
                check(page,model,args.capture)
        finally:
            browser.close()

if __name__=="__main__":
    main()
