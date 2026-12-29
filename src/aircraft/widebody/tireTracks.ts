import * as T from "three";
import {seeded} from "../../city/plan";
import {canvasMap} from "../geometry";
import type {Circuit} from "./circuit";
import {trucks} from "./dimensions";
import type {GroundLoad} from "./groundLoad";
import {turfView} from "./turfView";

// A strip per tire, with four circumferential grooves. Sample the
// texture in metres so the grain stays fixed as the strip lengthens.
export function tireTracks(scene:T.Scene){
  const turf=turfView(scene);
  const map=canvasMap(128,256,c=>{
    const random=seeded(15821);
    for(let x=0;x<128;x++){
      const edge=Math.min(1,x/11,(127-x)/11);
      const groove=Math.abs((x+13)%26-13);
      const alpha=edge*(.62+random()*.36)*(groove<3 && x>14 && x<114 ? .21:1);
      c.fillStyle="#fff";
      for(let y=0;y<256;y+=4){
        c.globalAlpha=alpha*(.54+.46*random());
        c.fillRect(x,y,1,4);
      }
    }
  });
  map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;
  const m=new T.MeshBasicMaterial({map,vertexColors:true,color:0x030407,transparent:true,
    toneMapped:false,depthWrite:false});
  const n=trucks.reduce((sum,t)=>sum+t.axles.length*2,0)*6;
  const p=new T.BufferAttribute(new Float32Array(n*3),3);
  const uv=new T.BufferAttribute(new Float32Array(n*2),2);
  const color=new T.BufferAttribute(new Float32Array(n*4).fill(1),4);
  const indices=[];
  for(let i=0;i<n;i+=6)indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4,i+4,i+3,i+5);
  const geometry=new T.BufferGeometry().setAttribute("position",p).setAttribute("uv",uv)
    .setAttribute("color",color).setIndex(indices);
  const bounds=new T.Box3(),point=new T.Vector3(),sphere=new T.Sphere();
  geometry.boundingSphere=sphere;
  const mesh=new T.Mesh(geometry,m);
  mesh.name="Touchdown rubber";
  // Draw on the opaque runway before the transparent smoke and spray.
  mesh.renderOrder=-1;
  scene.add(mesh);
  let last:GroundLoad|undefined,revision=-1,count=0;
  return (s:Circuit)=>{
    turf(s);
    const {legs,pavement}=s.gearState;
    mesh.visible=false;
    if(!pavement.marks || s.height>350)return;
    if(last!==pavement || revision!==pavement.marks){
      last=pavement;revision=pavement.marks;count=0;
      bounds.makeEmpty();
      for(const [i,leg] of legs.entries())for(const {track,mark} of leg.axles){
        const {startU,startV,endU,endV,strength,tail}=mark;
        const du=endU-startU,dv=endV-startV,length=Math.hypot(du,dv);
        if(length<.05 || strength<.035)continue;
        const a=du/length,b=dv/length,half=trucks[i].width*.36;
        for(const side of [-1,1]){
          const phase=.17*i+.3*side;
          const row=(d:number,weight:number)=>{
            for(const j of [-1,1]){
              const cross=side*track*.5+j*half;
              point.set(startV+d*b+cross*a,0,-startU-d*a+cross*b);
              bounds.expandByPoint(point);
              p.setXYZ(count,point.x,0,point.z);
              uv.setXY(count,j<0 ? 0:1,phase+d/4.3);
              color.setW(count++,strength*weight);
            }
          };
          row(0,0);
          row(Math.min(.76,length*.6),.69);
          row(length,tail*.62);
        }
      }
      bounds.getBoundingSphere(sphere);
      geometry.setDrawRange(0,count*2);
      p.needsUpdate=uv.needsUpdate=color.needsUpdate=true;
    }
    if(!count)return;
    mesh.position.set(-s.v,.007-s.height,s.u);
    mesh.visible=true;
  };
}
