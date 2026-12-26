"""Compare the Glasshouse lighting masks and room views to the four-channel upload."""
import argparse
import base64
from pathlib import Path
import runpy
import shutil
import statistics
import subprocess

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SIZES=runpy.run_path(str(ROOT/"scripts/check-flight-view.py"))["SIZES"]
DRIVER="""
import * as T from "three";
import {scenery} from "./src/city/scenery";
import {glasshouse} from "./src/city/highlands/glasshouse";

window.inspectLighting=async ()=>{
  const scene=new T.Scene(),city=scenery(new T.Group()),house=glasshouse(city);
  scene.add(city.world,new T.HemisphereLight(0xf4faff,0xffdec1,1.5));
  scene.background=new T.Color(0x94b4cb);
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
  const gl=renderer.getContext(),storage=gl.texStorage2D,allocations=[];
  const {field}=house.lighting,mask=field.value,{width,height}=mask.image;
  const control=mask.clone();
  control.format=T.RGBAFormat;
  gl.texStorage2D=function(target,levels,internal,w,h){
    if(width===w && height===h){
      // WebGL converts Three's 1+log2(max dimension) to an integer GLsizei.
      levels=Math.trunc(levels);
      let texels=0;
      for(let i=0;i<levels;i++)texels+=Math.max(1,w>>i)*Math.max(1,h>>i);
      const channels=internal===gl.RG8?2:internal===gl.RGBA8?4:0;
      allocations.push({channels,levels,bytes:texels*channels});
    }
    return storage.apply(this,arguments);
  };
  function ensure(){
    const error=gl.getError();
    if(error || gl.isContextLost())throw Error("WebGL error "+error);
  }
  const uniform={value:null},probe=new T.Scene(),eye=new T.Camera();
  probe.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{atlas:uniform},
    vertexShader:"void main(){gl_Position=vec4(position,1.);}",
    fragmentShader:"uniform sampler2D atlas;void main(){gl_FragColor=vec4(texelFetch(atlas,ivec2(gl_FragCoord.xy),0).rg,0.,1.);}"
  })));
  function pixels(){
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const data=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
    ensure();
    return data;
  }
  function draw(texture){
    uniform.value=texture;
    renderer.render(probe,eye);
    return pixels();
  }
  renderer.setSize(1,1);
  draw(control);draw(mask);
  const times=[[],[]];
  for(let i=0;i<9;i++){
    for(const j of [i%2,1-i%2]){
      const tex=j===0?control:mask;
      tex.dispose();
      tex.needsUpdate=true;
      const start=performance.now();
      draw(tex);
      if(i)times[j].push(performance.now()-start);
    }
  }
  renderer.setSize(width,height);
  const before=draw(control),after=draw(mask);
  if(before.some((v,i)=>v!==after[i]))throw Error("Lighting masks differ");
  const floors=[];
  for(let floor=0;floor<3;floor++){
    const end=after.length*(floor+1)/3;
    let red=0,green=0;
    for(let i=end-after.length/3;i<end;i+=4){
      if(after[i])red++;
      if(after[i+1])green++;
    }
    floors.push([red,green]);
  }
  gl.texStorage2D=storage;
  const camera=new T.PerspectiveCamera(65,1,.035,500);
  const at=(x,y,z)=>new T.Vector3(x,y,z).add(house.root.position);
  const lights=house.actions.find(a=>a.label==="Foyer / lighting");
  window.viewRoom=([w,h,upper])=>{
    renderer.setSize(w,h);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    camera.position.copy(upper?at(13,6.14,2):at(.93,1.73,0));
    camera.lookAt(upper?at(16,5.67,9):at(8,1.3,0));
    const {x,y,z}=camera.position;
    house.update({x,z,height:y},20,true);
    house.view.prepare(camera);
    function frame(texture,on){
      field.value=texture;
      lights.switch(on);
      renderer.render(scene,camera);
      return pixels();
    }
    const dark=frame(mask,false),reference=frame(control,true),current=frame(mask,true);
    const differences=[0,0,0];
    for(let i=0;i<current.length;i++){
      const d=Math.abs(current[i]-reference[i]);
      if(d)differences[0]++;
      differences[1]=Math.max(differences[1],d);
      if(current[i]!==dark[i])differences[2]++;
    }
    return {differences,png:renderer.domElement.toDataURL().split(",")[1]};
  };
  window.releaseLighting=()=>{
    const start=renderer.info.memory.textures;
    house.root.getObjectByName("Travertine & cedar").material.dispose();
    const released=start-renderer.info.memory.textures;
    control.dispose();
    renderer.dispose();
    ensure();
    return [released,field.value===null];
  };
  return {allocations,times,floors};
};
"""

def check(browser,args):
    code=subprocess.run([ROOT/"node_modules/.bin/esbuild","--bundle","--minify","--format=esm"],
                        input=DRIVER,text=True,capture_output=True,check=True,cwd=ROOT)
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.route("http://localhost/**",lambda r:r.fulfill(content_type="text/html",body="<html></html>"))
    page.goto("http://localhost/")
    page.add_script_tag(content=code.stdout,type="module")
    page.wait_for_function("!!window.inspectLighting",timeout=180000)
    result=page.evaluate("inspectLighting()")
    storage=result["allocations"]
    assert not errors,errors[:3]
    print("Storage",storage[:2],"nonzero shadow and lamp texels by floor",result["floors"])
    assert len(storage)==20 and [s["channels"] for s in storage[:2]]==[4,2]
    assert all(s["levels"]==12 for s in storage)
    assert storage[0]["bytes"]==storage[1]["bytes"]*2
    assert all(red and green for red,green in result["floors"])
    print("Median upload and 1px draw in ms",*[round(statistics.median(t),2) for t in result["times"]])
    for w,h in SIZES if args.capture else SIZES[:1]:
        for upper,room in enumerate(["foyer","lounge"]):
            view=page.evaluate("args=>viewRoom(args)",[w,h,upper])
            delta,peak,switched=view["differences"]
            print(room,w,h,"channels changed",delta,"max",peak,"reacting to light switch",switched)
            if args.capture:
                (args.capture/f"{room}-{w}x{h}.png").write_bytes(base64.b64decode(view["png"]))
            assert not delta and switched>w*h*.01
    assert page.evaluate("releaseLighting()")==[1,True]
    page.close()
    assert not errors,errors[:3]


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--capture",type=Path)
    args=cli.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            check(browser,args)
        finally:
            browser.close()
