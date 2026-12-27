// Exercise the production shader at Skyhawk and 738 final distances on both
// approaches. A plain backdrop isolates the four signal colors for readback.
import * as T from "three";
import { approachLights, thresholds } from "../src/aircraft/approach";
import { weatherFront } from "../src/city/weather/conditions";

const renderer=new T.WebGLRenderer({antialias:true});
const gl=renderer.getContext();
const lampState={value:0};
const world=new T.Group();
const weather=weatherFront("Clear");
approachLights(world,lampState,weather);
const scene=new T.Scene();
scene.add(world);
const sources=world.getObjectByName("Runway 18/36 lights") as T.InstancedMesh;
const optic=sources.geometry.getAttribute("optic");
const camera=new T.PerspectiveCamera(66,1,.1,4000);
const matrix=new T.Matrix4(),target=new T.Vector3();
const pixel=new Uint8Array(4);

export function measure([width,height,scale,night,distance=763]:number[]) {
  weather.step("Clear",0,0);
  renderer.setPixelRatio(scale);
  renderer.setSize(width,height);
  lampState.value=night;
  scene.background=new T.Color(night ? "#0b101b" : "#667639");
  camera.aspect=width/height;
  camera.fov=camera.aspect<1 ? 76:66;
  camera.updateProjectionMatrix();
  const rows=[];
  for (const {number,approach:s} of thresholds) {
    const lenses=[];
    for(let i=0;i<sources.count;i++) {
      if(optic.getY(i)!==s || !optic.getZ(i)) continue;
      sources.getMatrixAt(i,matrix);
      lenses.push(new T.Vector3().setFromMatrixPosition(matrix));
    }
    const {x,y}=lenses[0];
    for(const degrees of [2,3,4]) {
      camera.position.set(x+s*distance,y+Math.tan(degrees*Math.PI/180)*distance,0);
      camera.lookAt(x,y,0);
      renderer.render(scene,camera);
      // The inner emitter stays on its housing. In this level head-on
      // camera the other three should be visible to the left, at least
      // 2.6 CSS pixels apart, or at their physical spacing when nearer.
      const anchor=target.copy(lenses[3]).project(camera).x;
      const colors=lenses.map((lens,i)=>{
        target.copy(lens).project(camera);
        const screenX=Math.min(target.x,anchor-(3-i)*2.6*2/width);
        gl.readPixels(Math.floor((screenX+1)*gl.drawingBufferWidth/2),
          Math.floor((target.y+1)*gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        const [r,g,b]=pixel;
        return r<195 ? "." : g>190 && b>165 ? "W" : g<165 && b<135 ? "R" : "?";
      }).join("");
      rows.push({number,degrees,colors,draws:renderer.info.render.calls});
    }
  }
  return rows;
}

// Read both identifier fixtures through an entire second of the actual
// shader. A visual check at one instant could easily miss a stuck light.
export function identifiers() {
  renderer.setPixelRatio(1);
  renderer.setSize(844,390);
  camera.aspect=844/390;
  camera.fov=66;
  camera.updateProjectionMatrix();
  lampState.value=1;
  scene.background=new T.Color("#0b101b");
  return thresholds.map(({x,approach:s,number})=>{
    const lenses=[];
    for(let i=0;i<sources.count;i++) {
      if(optic.getY(i)!==s || optic.getZ(i)!==0) continue;
      sources.getMatrixAt(i,matrix);
      const position=new T.Vector3().setFromMatrixPosition(matrix);
      if(Math.abs(position.x-x)<1) lenses.push(position);
    }
    camera.position.set(x+s*480,25,0);
    camera.lookAt(x,0,0);
    const samples=[0,.25,.5,.75].map(t=>{
      weather.step("Clear",0,t);
      renderer.render(scene,camera);
      return lenses.map(lens=>{
        target.copy(lens).project(camera);
        gl.readPixels(Math.floor((target.x+1)*gl.drawingBufferWidth/2),
          Math.floor((target.y+1)*gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        return Math.min(pixel[0],pixel[1],pixel[2]);
      });
    });
    return {number,samples};
  });
}
