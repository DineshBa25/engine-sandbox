"""Render isolated car horns from the street graph with Chromium Web Audio."""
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
rate=48000
render="""async ([model,cabin,press])=>{
  const ctx=new OfflineAudioContext(2,38400,48000);
  const gain=ctx.createGain.bind(ctx);
  let master;
  ctx.createGain=()=>{const node=gain();master??=node;return node};
  const street=window.buildStreet(ctx);
  // Hold only the street master at unity. Leave the source mix, filters,
  // envelope, pan and level as played in the simulator.
  master.gain.value=1;
  const release=street.honk(0,model,cabin,0,!!press);
  if(press==="tap")release();
  const held=press==="hold" && ctx.suspend(.54);
  const rendering=ctx.startRendering();
  if(held){
    await held;
    release();
    await ctx.resume();
  }
  const audio=await rendering;
  const samples=new Int16Array(audio.length*2);
  let peak=0;
  for(let i=0;i<2;i++){
    const lane=audio.getChannelData(i);
    lane.forEach((s,n)=>{
      peak=Math.max(peak,Math.abs(s));
      samples[2*n+i]=Math.round(s*32767);
    });
  }
  const data=new Uint8Array(samples.buffer);
  let binary="";
  for(let j=0;j<data.length;j+=8192)binary+=String.fromCharCode(...data.subarray(j,j+8192));
  return [peak,btoa(binary)];
}"""


def rms(samples,start,end):
    clip=samples[int(rate*start):int(rate*end)]
    return math.sqrt(sum(x*x for x in clip)/len(clip))/32767


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--capture",type=Path,default=Path(".cache/horns"))
    cli.add_argument("--baseline",action="store_true")
    args=cli.parse_args()
    args.capture.mkdir(parents=True,exist_ok=True)
    city=root/"src"/"city"
    source=(city/"ambience.ts").read_text()+"\nwindow.buildStreet=soundscape;"
    script=subprocess.check_output([root/"node_modules/.bin/esbuild","--loader=ts","--bundle",
        "--platform=browser","--format=iife","--log-level=warning"],input=source,text=True,cwd=city)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            page=browser.new_page()
            page.add_script_tag(content=script)
            mixed=[]
            for model in (["integra"] if args.baseline else ["integra","sierra"]):
                for cabin in ([False] if args.baseline else [False,True]):
                    peak,encoded=page.evaluate(render,[model,cabin,None])
                    data=base64.b64decode(encoded)
                    assert .003 < peak < .65,peak
                    name="previous" if args.baseline else model+("-cabin" if cabin else "-outside")
                    with wave.open(str(args.capture/(name+".wav")),"wb") as stream:
                        stream.setparams((2,2,rate,0,"NONE",""))
                        stream.writeframes(data)
                    left=array("h",data)[::2]
                    sustain=rms(left,.15,.26)
                    print(name,"peak",round(peak,5),"sustain RMS",round(sustain,5),flush=True)
                    assert rms(left,.7,.8)<.0001
                    if not args.baseline:
                        assert sustain>.009 and sustain>rms(left,0,.006)
                        if cabin:
                            assert sustain<mixed[-1]
                        mixed.append(sustain)
                if not args.baseline:
                    for press in ["tap","hold"]:
                        peak,encoded=page.evaluate(render,[model,False,press])
                        data=base64.b64decode(encoded)
                        left=array("h",data)[::2]
                        assert .003<peak<.65 and rms(left,.05,.11)>.009
                        assert (rms(left,.4,.5)>.009)==(press=="hold")
                        assert rms(left,.68,.8)<.0001
                        print(model,press,"peak",round(peak,5),"late RMS",round(rms(left,.4,.5),5),flush=True)
                        with wave.open(str(args.capture/(model+"-"+press+".wav")),"wb") as stream:
                            stream.setparams((2,2,rate,0,"NONE",""))
                            stream.writeframes(data)
        finally:
            browser.close()


if __name__=="__main__":
    main()
