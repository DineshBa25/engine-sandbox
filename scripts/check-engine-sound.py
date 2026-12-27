"""Render a repeatable starter, idle, acceleration and lift using the real synth."""
from pathlib import Path
import argparse
from array import array
import base64
import math
import shutil
import subprocess
import wave
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
render="""async (model)=>{
  let seed=340;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const ctx=new OfflineAudioContext(1,48000*6,48000);
  const g=build(ctx,model);
  await g.ready;
  if (model && !g.worklet) throw Error("Audio worklet failed to initialize");
  g.triggerStartup(.18,.4,.46);
  function update(t) {
    let load=Math.min(1,Math.max(0,(t-1.75)*2.6));
    if(t>3.65)load=0;
    let rpm=t<.18 ? 110:t<.58 ? 340:t<1.04 ? 750+1650*Math.sin(Math.PI*(t-.58)/.46):
      t<1.75 ? 750+17*Math.sin(t*11):t<3.65 ? 750+3150*(t-1.75)/1.9:
      t<4.6 ? 3900-1730*(t-3.65):2256.5*Math.exp(-4*(t-4.6));
    const boost=t<=3.65 ? load*Math.min(1,Math.max(0,(rpm-850)/1250)):Math.exp(-(t-3.65)*8);
    g.update({rpm,cylinders:model==="sierra" ? 8:4,stage:t<.18?"prime":t<.58?"crank":null,throttle:100*load,running:t<4.6,load,boost,
      firing:t>=.58&&t<=3.65,audioMode:"SYNTH",volume:.55,resonance:.4,rumble:.7,
      growl:.55,burble:.6,dirt:.55,noise:.35,combustion:.4,exhaust:"STOCK"});
  }
  update(0);
  const events=Array.from({length:179},(_,i)=>ctx.suspend((i+1)/30));
  const done=ctx.startRendering();
  for(let i=0;i<events.length;i++){
    await events[i];
    update((i+1)/30);
    await ctx.resume();
  }
  const data=(await done).getChannelData(0);
  const pcm=new Int16Array(data.length);
  let peak=0;
  for(let i=0;i<pcm.length;i++) {
    peak=Math.max(peak,Math.abs(data[i]));
    pcm[i]=Math.round(data[i]*32767);
  }
  const bytes=new Uint8Array(pcm.buffer);
  let s="";
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return [peak,btoa(s)];
}"""


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--capture",type=Path,default=Path(".cache/engines"))
    cli.add_argument("--before",action="store_true")
    args=cli.parse_args()
    args.capture.mkdir(parents=True,exist_ok=True)
    source=(root/"src/engineAudio.ts").read_text()+"\nwindow.build=buildGraph;"
    script=subprocess.check_output([root/"node_modules/.bin/esbuild","--loader=ts","--bundle",
        "--platform=browser","--format=iife","--log-level=warning"],input=source,text=True,cwd=root/"src")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            page=browser.new_page()
            # AudioWorklet requires a secure origin. Use an empty, local document.
            page.route("http://127.0.0.1/engine",lambda route:route.fulfill(
                status=200,content_type="text/html",body="<!doctype html><title>Engine sound</title>"))
            page.goto("http://127.0.0.1/engine")
            page.add_script_tag(content=script)
            clips=[]
            for model in ([None] if args.before else ["integra","sierra","sierraTurbo"]):
                peak,encoded=page.evaluate(render,model)
                model=model or "previous"
                data=base64.b64decode(encoded)
                assert .005<peak<.99,peak
                with wave.open(str(args.capture/(model+".wav")),"wb") as stream:
                    stream.setparams((1,2,48000,0,"NONE",""))
                    stream.writeframes(data)
                samples=array("h",data)
                def rms(start,end):
                    clip=samples[round(48000*start):round(48000*end)]
                    return math.sqrt(sum(x*x for x in clip)/len(clip))/32767
                idle,pull,lift=rms(1.25,1.7),rms(2.7,3.6),rms(4.05,4.45)
                print(model,"peak",round(peak,5),"RMS idle, pull, lift",
                      [round(x,5) for x in (idle,pull,lift)],flush=True)
                assert idle>.0005 and pull>idle and rms(5.96,6)<.001
                if not args.before:
                    assert pull>lift*1.5 and rms(4.96,5)>.0005
                    clips.append(data)
            if not args.before:
                assert clips[0]!=clips[1]
        finally:
            browser.close()


if __name__=="__main__":
    main()
