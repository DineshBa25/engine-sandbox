"""Compare parking signs before and after parking, including the first WebGL frame."""
import argparse
from pathlib import Path
import shutil
import statistics
import subprocess

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DRIVER="""
import * as T from "three";
import {garages,terraces} from "./src/city/parking/sites";
import {scenery} from "./src/city/scenery";
import {portal} from "./src/city/parking/entry";
import {spaces} from "./src/city/parking/locator";
import {deck} from "./src/city/parking/deck";
import {drawFirstView} from "./src/city/firstView";

const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)))
  .map(x=>x.toString(16).padStart(2,"0")).join("");
window.deckSigns=async ([mode,entrances])=>{
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
  renderer.setSize(384,96);
  const gl=renderer.getContext(),scene=new T.Scene();
  const camera=new T.OrthographicCamera(-25,25,6.25,-6.25,.1,150);
  camera.position.set(13,2,65);
  camera.lookAt(13,2,0);
  const city=entrances ? scenery(new T.Group()):null;
  if(entrances){
    camera.position.set(-39,3,0);
    camera.lookAt(0,3,0);
    camera.zoom=2.5;
    camera.updateProjectionMatrix();
  }
  let startup=0,total=0;
  const timing=[],slices=[],records=[];
  for(const g of entrances ? garages:terraces)for(let n=entrances ? 0:1;n<=(entrances ? 0:g.levels);n++){
    const floor=entrances ? portal(city,g):deck(g,n);
    const signs=floor.root.children.find(o=>o.name==="Deck signs"||o.material?.map?.image?.width===1152);
    const material=signs.material;
    if(material.map)startup+=material.map.image.width*material.map.image.height*4;
    if(material.map.image.width===1 && material.map.version)throw Error("Unpainted sign ready for upload");
    if(mode!=="jump"){
      for(let i=0;i<64;i++){
        const start=performance.now();
        if(!floor.prepareSigns())break;
        slices.push(performance.now()-start);
        if(mode==="partial")break;
      }
    }
    if(!entrances && mode==="partial" && n<g.levels && material.map.version)throw Error("Partial upload");
    const uv=signs.geometry.getAttribute("uv");
    const initial=await hash(uv.array);
    const bay=entrances ? (g.private ? undefined:{charging:true}):spaces(g,n).find(b=>!b.model);
    const set=value=>entrances ? floor.show(0,5,0,value):floor.occupy(value && {g,n,bay:value});
    if(bay)set(bay);
    const occupied=await hash(uv.array);
    if(bay && initial===occupied)throw Error("Missing occupied state");
    const before=signs.onBeforeRender;
    signs.onBeforeRender=function timed(...args){
      const start=performance.now();
      before.apply(this,args);
      timing.push(performance.now()-start);
      if(this.onBeforeRender===timed)this.onBeforeRender=before;
    };
    scene.add(signs);
    let firstDraw=true;
    const frame=async()=>{
      if(firstDraw){
        firstDraw=false;
        const view={
          compile:(...args)=>renderer.compile(...args),
          initTexture:map=>{
            if(map.image.width!==1152||map.version===0)throw Error("Early sign upload");
            renderer.initTexture(map);
          },
          render:(...args)=>renderer.render(...args)
        };
        for(const step of drawFirstView(view,scene,camera)){}
      }else renderer.render(scene,camera);
      const pixels=new Uint8Array(384*96*4);
      gl.readPixels(0,0,384,96,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      if(gl.getError()!==gl.NO_ERROR||!pixels.some((x,i)=>i%4!==3 && x))throw Error("Empty WebGL frame");
      return hash(pixels);
    };
    const first=await frame();
    const texture=material.map;
    const canvas=texture.image,{width,height}=canvas;
    const pixels=canvas.getContext("2d").getImageData(0,0,width,height).data;
    total+=pixels.byteLength;
    if(first!==await frame()||texture!==material.map)throw Error("Sign changed on second render");
    set(undefined);
    if(initial!==await hash(uv.array))throw Error("Vacancy did not reset");
    const vacant=await frame();
    records.push([g.name,n,width,height,await hash(pixels),initial,occupied,first,vacant]);
    signs.removeFromParent();
    signs.geometry.dispose();
    material.dispose();
    texture.dispose();
  }
  renderer.dispose();
  return {startup,total,records,timing,slices};
};
"""


def measure(browser,root,mode="jump",entrances=False):
    code=subprocess.run([root/"node_modules/.bin/esbuild","--bundle","--minify","--format=esm"],
                        input=DRIVER,text=True,capture_output=True,check=True,cwd=root)
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.route("http://localhost/**",lambda r:r.fulfill(content_type="text/html",body="<html></html>"))
    page.goto("http://localhost/")
    page.add_script_tag(content=code.stdout,type="module")
    page.wait_for_function("!!window.deckSigns")
    result=page.evaluate("args=>deckSigns(args)",[mode,entrances])
    page.close()
    assert not errors,errors[:3]
    times=result["timing"]
    assert len(result["records"])==len(times)==(11 if entrances else 19)
    print(mode,"entrance" if entrances else "outdoor deck","atlas RGBA bytes at build",result["startup"],"all levels",result["total"],
          "first draw callback ms median",round(statistics.median(times),2),"peak",round(max(times),2),flush=True)
    if mode!="jump":
        parts=result["slices"]
        if entrances:
            assert len(parts)==11 if mode=="partial" else len(parts)>11
        else:
            assert len(parts)==16 if mode=="partial" else len(parts)>80
        print(len(parts),"preparation steps, ms median",round(statistics.median(parts),2),
              "peak",round(max(parts),2),flush=True)
    return result


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--compare",type=Path,help="Prior checkout with installed dependencies")
    cli.add_argument("--baseline",action="store_true")
    cli.add_argument("--entrances",action="store_true",help="Check underground garage entrances instead of open decks")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            old=measure(browser,args.compare.resolve(),entrances=args.entrances) if args.compare else None
            after=measure(browser,ROOT,entrances=args.entrances)
            if old:
                assert old["records"]==after["records"],"changed sign artwork, UVs or WebGL output"
                print("All",len(after["records"]),"atlas, UV and WebGL comparisons passed")
            if not args.baseline:
                assert after["startup"]<after["total"]*.2
                for mode in ("approach","partial"):
                    staged=measure(browser,ROOT,mode,args.entrances)
                    assert after["records"]==staged["records"],mode
        finally:
            browser.close()
