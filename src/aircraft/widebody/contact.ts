import * as T from "three";
import {canvasMap} from "../geometry";
import {airportIsland} from "../gannet";
import {softSurface} from "./airfield";
import type {Circuit} from "./circuit";
import type {landingGear} from "./landingGear";
import {trucks} from "./dimensions";
import {pivot} from "./taxiPath";

// Tire-size ambient shadows keep the contact patch visible inside the
// much coarser shadow of the whole wing. Fade them out as each axle lifts.
export function tireShadows(scene:T.Scene,wheels:ReturnType<typeof landingGear>){
  const map=canvasMap(64,64,c=>{
    const fade=c.createRadialGradient(32,32,0,32,32,31);
    fade.addColorStop(0,"#060811f0");fade.addColorStop(.28,"#060811bd");
    fade.addColorStop(.55,"#06081157");fade.addColorStop(1,"#06081100");
    c.fillStyle=fade;c.fillRect(0,0,64,64);
  });
  const material=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,
    side:T.FrontSide,toneMapped:false});
  const n=(wheels.main.count+wheels.front.count)*4;
  const position=new T.BufferAttribute(new Float32Array(n*3),3);
  const color=new T.BufferAttribute(new Float32Array(n*4).fill(1),4);
  const uv=new T.BufferAttribute(new Float32Array(n*2),2);
  const indices=[];
  for(let i=0;i<n;i+=4){
    uv.setXY(i,0,0);uv.setXY(i+1,1,0);uv.setXY(i+2,1,1);uv.setXY(i+3,0,1);
    indices.push(i,i+2,i+1,i,i+3,i+2);
  }
  const g=new T.BufferGeometry().setAttribute("position",position).setAttribute("color",color)
    .setAttribute("uv",uv).setIndex(indices);
  const shade=new T.Mesh(g,material);
  shade.name="Tire contact shadows";
  shade.frustumCulled=false;
  scene.add(shade);
  const pose=new T.Matrix4(),centre=new T.Vector3(),axis=new T.Vector3();
  const sets=[wheels.front,wheels.main];
  return (body:T.Group,s:Circuit,show:boolean)=>{
    const height=s.height;
    shade.visible=show && height<1.75;
    if(!shade.visible)return;
    let used=0;
    for(let k=0;k<sets.length;k++){
      const {radius,width}=trucks[k],set=sets[k];
      for(let i=0;i<set.count;i++){
        set.getMatrixAt(i,pose);
        centre.setFromMatrixPosition(pose);
        centre.x-=pivot;
        centre.applyQuaternion(body.quaternion).add(body.position);
        const surface=s.manual && softSurface(s.alder,s.u-centre.z,s.v+centre.x) ? airportIsland.turf:0;
        const clearance=centre.y+height-radius-surface;
        const gap=Math.max(0,clearance);
        if(gap>=.84)continue;
        axis.setFromMatrixColumn(pose,2).applyQuaternion(body.quaternion);
        const load=Math.min(1,Math.max(0,-clearance/trucks[k].squash));
        const a=radius*(1.13+gap+.16*load),b=width*(1+gap+.12*load),alpha=(1-gap/.84)**2;
        for(let j=0;j<4;j++){
          const along=j===1 || j===2 ? a:-a,side=j<2 ? -b:b;
          position.setXYZ(used,centre.x+along*axis.z+side*axis.x,surface+.016-height,centre.z-along*axis.x+side*axis.z);
          color.setW(used++,alpha);
        }
      }
    }
    shade.visible=used>0;
    g.setDrawRange(0,used*1.5);
    color.needsUpdate=position.needsUpdate=true;
  };
}
