"""Compare the lobby artwork, sign pixels and placement against a previous city build."""
import argparse
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DRIVER="""
import {Group} from "three";
import {scenery} from "./src/city/scenery";
import {streetNetwork} from "./src/city/streets";
import {districts} from "./src/city/districts";
import {hotels,hotelLift} from "./src/city/parking/hotels";

window.lobbyArt=async()=>{
  const world=new Group(),city=scenery(world);
  streetNetwork(city);
  const update=districts(city);
  for(const h of hotels){
    const lift=hotelLift(h,0);
    update(lift.x,lift.z,h.floor,3);
  }
  world.updateMatrixWorld(true);
  const prints=new Map(),planes=[];
  const counts={},unique={};
  let bytes=0;
  const rooms=world.children.filter(obj=>obj.name.startsWith("Lobby / "));
  const suites=world.children.filter(obj=>obj.name.startsWith("Penthouse / "));
  for(const room of [...rooms,...suites])for(const mesh of room.children){
    const map=mesh.material?.map,canvas=map?.image;
    if(!(canvas instanceof HTMLCanvasElement))continue;
    const {width,height}=canvas;
    const size=width+"x"+height;
    if(!["1024x384","768x300","768x112"].includes(size))continue;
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
  return {planes,rooms:rooms.length,suites:suites.length,unique,counts,bytes};
};
"""


def sample(browser,root):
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
    args=cli.parse_args()
    with sync_playwright() as pw:
        chromium=pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--disable-dev-shm-usage"])
        try:
            old=sample(chromium,args.compare.resolve()) if args.compare else None
            current=sample(chromium,ROOT)
            if old:
                assert current["planes"]==old["planes"],"print pixels, UVs, placement or texture settings changed"
                print(len(current["planes"]),"planes match, RGBA bytes saved",old["bytes"]-current["bytes"])
            assert current["unique"]["1024x384"]==4 and current["unique"]["768x300"]==1
            assert current["unique"]["768x112"]==len({p[3] for p in current["planes"] if p[2]=="768x112"})
        finally:
            chromium.close()
