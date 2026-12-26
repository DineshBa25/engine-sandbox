"""Compare the lobby artwork, sign pixels and placement against a previous city build."""
import argparse
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DRIVER="""
import * as T from "three";
import {scenery} from "./src/city/scenery";
import {streetNetwork} from "./src/city/streets";
import {districts} from "./src/city/districts";
import {hotels,hotelLift} from "./src/city/parking/hotels";

window.lobbyArt=async()=>{
  const world=new T.Group(),city=scenery(world);
  streetNetwork(city);
  const update=districts(city);
  const rooms=world.children.filter(obj=>obj.name.startsWith("Lobby / "));
  const canvases=new Set();
  for(const room of rooms)for(const mesh of room.children){
    const canvas=mesh.material?.map?.image;
    if(canvas instanceof HTMLCanvasElement)canvases.add(canvas);
  }
  const inventory=()=>Array.from(canvases).reduce((sum,c)=>sum+4*c.width*c.height,0);
  const startup=inventory();
  const jump=room=>{
    update(room.position.x,room.position.z,0,1);
    if(!room.visible)throw Error(room.name+" is missing on entry");
    for(const mesh of room.children)if(mesh.material?.map?.image?.width===1)
      throw Error("Unfinished "+room.name+" / "+mesh.name);
  };
  const garage=rooms.find(room=>room.children.some(m=>m.name.startsWith("Directory / ")));
  const hotel=rooms.find(room=>room.getObjectByName("Arrival frieze"));
  const views=[];
  for(const room of [garage,hotel]){
    jump(room);
    views.push(room.clone());
  }
  // Compare two different arrivals before visiting the remaining rooms.
  window.arrival=()=>{
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    document.body.style.margin="0";
    document.body.append(renderer.domElement);
    const camera=new T.PerspectiveCamera(48,1,.05,90);
    const scene=new T.Scene();
    scene.background=new T.Color("#bad6ee");
    scene.add(new T.HemisphereLight(0xfff9ed,0xa09c99,1.9));
    const sun=new T.DirectionalLight(0xffe1bd,1.8);
    sun.position.set(-6,9,-4);
    scene.add(sun);
    for(const view of views){
      view.position.set(0,0,0);
      scene.add(view);
    }
    return ([side,w,h])=>{
      const direction=views[side].scale.z;
      views.forEach((root,i)=>{root.visible=i===side;});
      renderer.setSize(w,h);
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
      if(side){
        camera.position.set(14.4,2.12,7.4*direction);
        camera.lookAt(19.24,2.18,8.93*direction);
      }else{
        camera.position.set(0,2.24,-(3+Math.max(7,15*h/w))*direction);
        camera.lookAt(0,2.28,0);
      }
      renderer.render(scene,camera);
      if(renderer.getContext().getError())throw Error("WebGL error on arrival");
    };
  };
  for(const room of rooms)jump(room);
  const visited=inventory();
  for(const h of hotels){
    const lift=hotelLift(h,0);
    update(lift.x,lift.z,h.floor,3);
  }
  world.updateMatrixWorld(true);
  const prints=new Map(),planes=[];
  const counts={},unique={};
  let bytes=0;
  const suites=world.children.filter(obj=>obj.name.startsWith("Penthouse / "));
  for(const room of [...rooms,...suites])for(const mesh of room.children){
    const map=mesh.material?.map,canvas=map?.image;
    if(!(canvas instanceof HTMLCanvasElement))continue;
    const {width,height}=canvas;
    const size=width+"x"+height;
    if(!["1024x384","768x300","768x112","3200x448","384x384","1024x512","1536x192"].includes(size))continue;
    counts[size]=(counts[size]??0)+1;
    if(!prints.has(canvas)){
      const pixels=canvas.getContext("2d").getImageData(0,0,width,height).data;
      const hash=await crypto.subtle.digest("SHA-256",pixels);
      prints.set(canvas,Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,"0")).join(""));
      unique[size]=(unique[size]??0)+1;
      bytes+=pixels.byteLength;
    }
    const {position,uv}=mesh.geometry.attributes;
    planes.push([room.name,mesh.name,size,prints.get(canvas),map.colorSpace,map.anisotropy,
      mesh.matrixWorld.elements,Array.from(position.array),Array.from(uv.array)]);
  }
  return {planes,startup,visited,rooms:rooms.length,suites:suites.length,unique,counts,bytes};
};
"""


def sample(browser,root,captures=None):
    bundle=subprocess.run([root/"node_modules/.bin/esbuild","--bundle","--format=esm","--minify"],
                          input=DRIVER,cwd=root,text=True,capture_output=True,check=True)
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.route("http://localhost/**",lambda r:r.fulfill(content_type="text/html",body="<html></html>"))
    page.goto("http://localhost/")
    page.add_script_tag(content=bundle.stdout,type="module")
    page.wait_for_function("!!window.lobbyArt")
    data=page.evaluate("lobbyArt()")
    print("Entry and visited lobby RGBA bytes",data["startup"],data["visited"],flush=True)
    if captures is not None:
        page.evaluate("window.showArrival=arrival();void 0")
        for side,name in enumerate(["garage","hotel"]):
            for w,h in [(320,480),(400,320),(320,568),(568,320),(844,390),(390,844),(768,1024),(1366,768)]:
                page.set_viewport_size({"width":w,"height":h})
                page.evaluate("args=>showArrival(args)",[side,w,h])
                captures[f"{name}-{w}x{h}.png"]=page.screenshot()
        print("Captured first views",len(captures),flush=True)
    assert not errors,errors
    page.close()
    print(data["rooms"],"lobbies",data["suites"],"suites",data["counts"],"canvases",data["unique"],"RGBA bytes",data["bytes"],flush=True)
    assert data["rooms"]>200 and data["suites"]==4
    assert data["counts"]["1024x384"]==data["rooms"]+data["suites"]
    assert data["counts"]["768x300"]>=8 and data["counts"]["768x112"]>data["rooms"]
    return data


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--compare",type=Path,help="Prior checkout with installed dependencies")
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    with sync_playwright() as pw:
        chromium=pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            previous,images={},{}
            old=sample(chromium,args.compare.resolve(),previous if args.capture else None) if args.compare else None
            current=sample(chromium,ROOT,images if args.capture else None)
            assert current["startup"] < current["visited"]
            if args.capture:
                import io
                from PIL import Image,ImageChops
                args.capture.mkdir(exist_ok=True,parents=True)
                for name,buf in images.items():
                    (args.capture/name).write_bytes(buf)
                    if old:
                        a,b=[Image.open(io.BytesIO(buf)).convert("RGB") for buf in (previous[name],buf)]
                        assert ImageChops.difference(a,b).getbbox() is None,name
                if old:
                    print(len(images),"WebGL views matched")
            if old:
                assert current["planes"]==old["planes"],"print pixels, UVs, placement or texture settings changed"
                print(len(current["planes"]),"planes match, initial RGBA bytes saved",old["startup"]-current["startup"])
            assert current["unique"]["1024x384"]==4 and current["unique"]["768x300"]==1
            assert current["unique"]["768x112"]==len({p[3] for p in current["planes"] if p[2]=="768x112"})
        finally:
            chromium.close()
