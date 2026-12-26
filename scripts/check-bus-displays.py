"""Check all Market Loop destination displays and their WebGL texture lifetime."""
import argparse
import io
from pathlib import Path
import shutil
import subprocess
from statistics import median

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
FIXTURE="""
import * as T from "three";
import {buildMotorPool} from "./src/city/bus/render";
import {dispatchLoop,stops} from "./src/city/bus/line";
import {weatherFront} from "./src/city/weather/conditions";

window.inspectBus=async ()=>{
  const world=new T.Group(), buses=dispatchLoop(0), canvases=[];
  // Count source pixels even for materials no longer assigned to a mesh.
  const create=document.createElement;
  document.createElement=function(name,...rest){
    const element=create.call(this,name,...rest);
    if(name==="canvas")canvases.push(element);
    return element;
  };
  const pool=buildMotorPool({world,front:weatherFront("Clear")},buses);
  let result=pool.next();
  while(!result.done)result=pool.next();
  document.createElement=create;
  const update=result.value;
  const bytes=()=>canvases.reduce((n,c)=>n+4*c.width*c.height,0);
  const startup=bytes();
  for(const [i,bus] of buses.entries())Object.assign(bus,{x:400*i,z:0,heading:0});
  const signs=world.children.map(root=>{
    let sign;
    root.traverse(m=>{if(m.isMesh && m.position.x===2.579)sign=m;});
    return sign;
  });
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
  const maps=new Set(), hashes=[], timings=[];
  for(const [i,bus] of buses.entries()){
    for(const elapsed of [0,1]){
      bus.bus.elapsed=elapsed;
      const start=performance.now();
      update(bus,0);
      timings.push(performance.now()-start);
      const texture=signs[i].material.map;
      maps.add(texture);
      renderer.initTexture(texture);
      const {width,height}=texture.image;
      if(width!==1024 || height!==160)throw new Error("Unready stop display");
      const pixels=texture.image.getContext("2d").getImageData(0,0,width,height).data;
      hashes.push(Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",pixels))));
      const version=texture.version;
      update(bus,.05);
      if(texture!==signs[i].material.map || texture.version!==version)throw new Error("Repeated upload");
    }
  }
  const seen=bytes(), textures=renderer.info.memory.textures;
  // Apply the scene teardown used by the aircraft and car. Count textures
  // before releasing the renderer so detached signs stay observable.
  const attached=new Set();
  world.traverse(m=>{if(m.material?.map)attached.add(m.material.map);});
  for(const texture of attached)texture.dispose();
  const left=renderer.info.memory.textures;
  const report={startup,seen,textures,left,hashes,timings};
  for(const texture of maps)if(!attached.has(texture))texture.dispose();
  renderer.dispose();
  return report;
};

window.seatViews=()=>{
  const world=new T.Group(),buses=dispatchLoop(0).slice(0,1);
  const pool=buildMotorPool({world,front:weatherFront("Clear")},buses);
  let result=pool.next();
  while(!result.done)result=pool.next();
  const update=result.value,bus=buses[0];
  Object.assign(bus,{heading:0,x:0,z:0});
  const scene=new T.Scene();
  scene.background=new T.Color("#99bad7");
  scene.add(world,new T.HemisphereLight(0xffffff,0xd0c3ae,2.4));
  const sun=new T.DirectionalLight(0xfff5dc,2.2);
  sun.position.set(4,8,5);
  scene.add(sun);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  document.body.append(renderer.domElement);
  const camera=new T.PerspectiveCamera(72,1,.03,45);
  return ([near,w,h])=>{
    bus.bus.elapsed=near ? 2:0;
    update(bus,0);
    renderer.setSize(w,h);
    camera.aspect=w/h;
    camera.fov=near ? 2*Math.atan(Math.max(.39,1.04/camera.aspect)/1.2)*180/Math.PI:72;
    camera.position.set(near ? 1.379:-2.86,near ? 2.373:1.837,0);
    camera.rotation.set(near ? 0:-.098,-Math.PI/2,0,"YXZ");
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  };
};
"""


def inspect(browser,root,capture):
    bundle=subprocess.run([root/"node_modules/.bin/esbuild","--bundle","--format=esm","--minify"],
                          input=FIXTURE,cwd=root,text=True,capture_output=True,check=True)
    page=browser.new_page(is_mobile=True,has_touch=True,reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.route("http://localhost/**",lambda r:r.fulfill(content_type="text/html",
               body='<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;overflow:hidden">'))
    page.goto("http://localhost/")
    page.add_script_tag(content=bundle.stdout,type="module")
    page.wait_for_function("!!window.inspectBus")
    result=page.evaluate("inspectBus()")
    print(root.name,"canvases",result["startup"],"to",result["seen"],"uploaded",result["textures"],
          "after cleanup",result["left"],"update ms",median(result["timings"]),max(result["timings"]),flush=True)
    assert len(set(tuple(h) for h in result["hashes"]))==10
    images={}
    if capture:
        page.evaluate("window.drawBus=seatViews();void 0")
        for near,name in enumerate(["aisle","arrival"]):
            for w,h in [(400,320),(320,480),(320,568),(568,320),(844,390),(390,844),(768,1024),(1366,768)]:
                page.set_viewport_size({"width":w,"height":h})
                page.evaluate("a=>drawBus(a)",[near,w,h])
                images[f"{name}-{w}x{h}.png"]=page.screenshot()
    page.close()
    assert not errors,errors[:4]
    return result,images


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare",type=Path)
    parser.add_argument("--capture",type=Path)
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
                                   args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            if args.compare:
                old,previous=inspect(browser,args.compare.resolve(),args.capture)
            data,images=inspect(browser,ROOT,args.capture)
            assert data["textures"]==5 and data["left"]==0
            if args.compare:
                assert old["hashes"]==data["hashes"] and old["startup"]>data["seen"]
            if args.capture:
                args.capture.mkdir(exist_ok=True,parents=True)
                for key,content in images.items():
                    (args.capture/key).write_bytes(content)
                    if args.compare:
                        a,b=[Image.open(io.BytesIO(buf)).convert("RGB") for buf in (previous[key],content)]
                        assert not ImageChops.difference(a,b).getbbox(),key
                print(len(images),"bus views inspected",flush=True)
        finally:
            browser.close()
