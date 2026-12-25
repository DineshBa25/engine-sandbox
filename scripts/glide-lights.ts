// Exercise the production shader at runway 36 short-final distance on both
// approaches. A plain backdrop isolates the four signal colors for readback.
import * as T from "three";
import { approachLights, thresholds } from "../src/aircraft/approach";

const renderer=new T.WebGLRenderer({antialias:true});
const gl=renderer.getContext();
const lampState={value:0};
const world=new T.Group();
approachLights(world,lampState);
const scene=new T.Scene();
scene.add(world);
const sources=world.getObjectByName("Runway 18/36 lights") as T.InstancedMesh;
const optic=sources.geometry.getAttribute("optic");
const camera=new T.PerspectiveCamera(66,1,.1,4000);
const matrix=new T.Matrix4(),target=new T.Vector3();
const pixel=new Uint8Array(4);

export function measure([width,height,scale,night]:number[]) {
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
      camera.position.set(x+s*763,y+Math.tan(degrees*Math.PI/180)*763,0);
      camera.lookAt(x,y,0);
      renderer.render(scene,camera);
      const colors=lenses.map(lens=>{
        target.copy(lens).project(camera);
        gl.readPixels(Math.floor((target.x+1)*gl.drawingBufferWidth/2),
          Math.floor((target.y+1)*gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        const [r,g,b]=pixel;
        return r<195 ? "." : g>190 && b>165 ? "W" : g<165 && b<135 ? "R" : "?";
      }).join("");
      rows.push({number,degrees,colors,draws:renderer.info.render.calls});
    }
  }
  return rows;
}
