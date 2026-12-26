"""Compare the eight Glasshouse canvases and the first two WebGL draws."""
import argparse
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DRIVER="""
import * as T from "three";
import {scenery} from "./src/city/scenery";
import {houseKit} from "./src/city/highlands/houseKit";
import {gallery} from "./src/city/highlands/interiors/gallery";
import {triptych} from "./src/city/highlands/interiors/triptych";
import {collection} from "./src/city/highlands/desk/collection";
import {baize} from "./src/city/highlands/billiards/cloth";
import {poster} from "./src/city/highlands/billiards/hillclimb";

const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)))
  .map(x=>x.toString(16).padStart(2,"0")).join("");
window.measureArtwork=async ()=>{
  const house=houseKit(scenery(new T.Group()));
  // Count paint operations between opportunities for the loader to yield.
  // Wall-clock times in a shared browser depend on other work on the machine.
  const steps=[],proto=CanvasRenderingContext2D.prototype,original=proto.fillRect;
  let marks=0;
  proto.fillRect=function(...args){marks++;return original.apply(this,args);};
  function count(){steps.push(marks);marks=0;}
  gallery(house); count();
  triptych(house); count();
  collection(house,house.inside); count();
  baize(house); count();
  poster(house,house.inside); count();
  if(house.artwork) {
    for(const _ of house.artwork.paint()) count();
  }
  proto.fillRect=original;
  const pictures=house.room.children.filter(m=>m.material?.map && (
    m.name.startsWith("Study / plate ") || m.name==="Alder Hillclimb / 1968" ||
    m.name==="Alder at dusk / lacquer triptych" || m.name==="Billiards / combed baize" ||
    [4.877,-4.875].includes(m.position.z)));
  if(pictures.length!==8)throw Error("Missing artwork: "+pictures.map(m=>m.name));
  const records=[];
  let bytes=0;
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
  renderer.setSize(256,192);
  const gl=renderer.getContext(),scene=new T.Scene();
  scene.add(new T.HemisphereLight(0xffffff,0xffffff,2));
  for(const m of pictures) {
    const texture=m.material.map;
    scene.add(m);
    m.updateMatrixWorld();
    const shape=m.geometry.attributes;
    const box=new T.Box3().setFromObject(m);
    const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
    const normal=new T.Vector3().fromBufferAttribute(shape.normal,0).transformDirection(m.matrixWorld);
    const span=Math.max(size.x*.38,size.y*.51,size.z*.51);
    const camera=new T.OrthographicCamera(-span*4/3,span*4/3,span,-span,.01,20);
    camera.position.copy(center).addScaledVector(normal,5);
    if(Math.abs(normal.y)>.95)camera.up.set(0,0,-1);
    camera.lookAt(center);
    const frame=async()=>{
      renderer.render(scene,camera);
      const data=new Uint8Array(256*192*4);
      gl.readPixels(0,0,256,192,gl.RGBA,gl.UNSIGNED_BYTE,data);
      if(gl.getError()!==gl.NO_ERROR || !data.some((val,i)=>i%4!==3 && val))
        throw Error("Empty first draw: "+m.name);
      return hash(data);
    };
    if(m.onBeforeRender!==T.Mesh.prototype.onBeforeRender || texture.version!==1)
      throw Error("Unprepared artwork: "+m.name);
    const first=await frame();
    const canvas=texture.image,{width,height}=canvas;
    if(width<720 || texture.version!==1 || first!==await frame())throw Error("Unfinished art: "+m.name);
    const paint=canvas.getContext("2d").getImageData(0,0,width,height).data;
    bytes+=paint.byteLength;
    records.push([m.name,width,height,texture.colorSpace,texture.anisotropy,m.matrixWorld.elements,
      await hash(shape.uv.array),await hash(paint),first]);
    scene.remove(m);
    m.geometry.dispose();
    m.material.dispose();
    texture.dispose();
  }
  renderer.dispose();
  return {bytes,records,steps};
};
"""


def measure(browser,root):
    code=subprocess.run([root/"node_modules/.bin/esbuild","--bundle","--minify","--format=esm"],
                        input=DRIVER,text=True,capture_output=True,check=True,cwd=root)
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.route("http://localhost/**",lambda r:r.fulfill(content_type="text/html",body="<html></html>"))
    page.goto("http://localhost/")
    page.add_script_tag(content=code.stdout,type="module")
    page.wait_for_function("!!window.measureArtwork",timeout=180000)

    result=page.evaluate("measureArtwork()")
    page.close()
    assert not errors,errors[:3]
    assert len(result["records"])==8
    steps=result["steps"]
    print(root.name,"bytes",result["bytes"],"steps",len(steps),"rectangles",sum(steps),"peak",max(steps),flush=True)
    return result


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--compare",type=Path,help="Earlier checkout with installed dependencies")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            new=measure(browser,ROOT)
            assert max(new["steps"])<=5000
            if args.compare:
                old=measure(browser,args.compare.resolve())
                assert old["records"]==new["records"],"changed pixels, geometry or WebGL output"
                assert sum(old["steps"])==sum(new["steps"])
                assert max(old["steps"])>max(new["steps"])
        finally:
            browser.close()
