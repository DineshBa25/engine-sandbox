"""Measure airfield painting in Chromium and compare the visible textures and geometry."""
import argparse
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DRIVER="""
import {BUILD} from "./src/aircraft/airfield";

const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)))
  .map(x=>x.toString(16).padStart(2,"0")).join("");
let draws=0;
for (const key of ["fillRect","fillText"]){
  const draw=CanvasRenderingContext2D.prototype[key];
  CanvasRenderingContext2D.prototype[key]=function(...args){
    draws++;
    return draw.apply(this,args);
  };
}
window.airfield=async()=>{
  const next=CONSTRUCT;
  let result;
  const calls=[];
  do {
    draws=0;
    result=next();
    calls.push(draws);
  } while(!result.done);
  const maps=[],geometry=[];
  result.value.world.traverse(obj=>{
    if (!obj.isMesh) return;
    const image=obj.material.map?.image;
    if (image instanceof HTMLCanvasElement) maps.push(image);
    const {attributes,index}=obj.geometry;
    for(const a of [index,attributes.position,attributes.normal,attributes.color,attributes.uv])
      if(a)geometry.push(hash(a.array));
  });
  const grass=maps.find(c=>c.width===1024 && c.height===1024);
  const data=grass.getContext("2d").getImageData(0,0,1024,1024).data;
  // Compare neighbouring texels at each wrap with changes inside the tile.
  function change(col,row) {
    const a=(col+row*1024)*4;
    const b=col===0 ? a+1023*4 : a-4;
    const c=row===0 ? a+1023*4096 : a-4096;
    return [Math.abs(data[a+1]-data[b+1]),Math.abs(data[a+1]-data[c+1])];
  }
  let left=0,top=0,x=0,y=0;
  for(let i=0;i<1024;i++){
    left+=change(0,i)[0];
    top+=change(i,0)[1];
    for(let j=1;j<1024;j+=16){
      x+=change(j,i)[0];
      y+=change(i,j)[1];
    }
  }
  const edges=[left/1024,top/1024],interior=[x/65536,y/65536];
  const pixels=await Promise.all(maps.map(async canvas=>{
    const {width,height}=canvas;
    const image=canvas.getContext('2d').getImageData(0,0,width,height);
    return [width,height,await hash(image.data)];
  }));
  return {pixels,edges,interior,geometry:await Promise.all(geometry),steps:calls.length,
    peak:Math.max(...calls),total:calls.reduce((a,b)=>a+b,0)};
};
"""


def sample(browser,root,legacy):
    code=DRIVER.replace("BUILD","createAirfield" if legacy else "buildAirfield")
    code=code.replace("CONSTRUCT","()=>({done:true,value:createAirfield()})" if legacy else
                      "(()=>{const work=buildAirfield();return ()=>work.next();})()")
    bundle=subprocess.run([root/"node_modules/.bin/esbuild","--bundle","--format=esm","--minify"],
                          input=code,cwd=root,text=True,capture_output=True,check=True)
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.route("http://localhost/**",lambda r:r.fulfill(content_type="text/html", body="<html></html>"))
    page.goto("http://localhost/")
    page.add_script_tag(content=bundle.stdout,type="module")
    page.wait_for_function("!!window.airfield")
    result=page.evaluate("airfield()")
    assert not errors,errors
    page.close()
    dims=[p[:2] for p in result["pixels"]]
    print("steps",result["steps"],"peak",result["peak"],"calls",result["total"],
          "maps",dims,"buffers",len(result["geometry"]),flush=True)
    assert [8192,512] in dims and [1024,1024] in dims
    print("Grass edge and interior differences",result["edges"],result["interior"],flush=True)
    return result


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--compare",type=Path,help="Prior checkout with installed dependencies")
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--fields",action="store_true",help="Check a revised ground texture against the existing runway and terrain")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--disable-dev-shm-usage"])
        try:
            old=sample(browser,args.compare.resolve(),True) if args.compare else None
            current=sample(browser,ROOT,args.baseline)
            if args.fields:
                mean=current["interior"]
                assert all(.5<inner and outer<2*inner for outer,inner in zip(current["edges"],mean))
                if old:
                    assert old["geometry"]==current["geometry"]
                    assert len(old["pixels"])==len(current["pixels"])
                    for a,b in zip(old["pixels"],current["pixels"]):
                        if a[:2]==[1024,1024]:
                            assert a[:2]==b[:2]
                        else:
                            assert a==b
                    assert max(current["edges"])<max(old["edges"])*.4
                    print("Only the ground texture changed",flush=True)
            elif old:
                for key in ("pixels","geometry","total"):
                    assert current[key]==old[key],key
                print("All canvas pixels, geometry buffers and call totals match",flush=True)
            if not args.baseline:
                assert current["steps"]>30 and current["peak"]<=2048
        finally:
            browser.close()
