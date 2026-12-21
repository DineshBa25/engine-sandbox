import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import type {City} from "../../scenery";
import type {Point} from "../../plan";
import {foyerFace} from "../../parking/cabPlan";
import {lanternCar} from "../../parking/arrival/car";
import {brass,ink,oak,walnut,type House} from "../houseKit";
import {lodge} from "../route";

export function foyerLift(h:House,city:City){
  const {inside:b,glow}=h,{x,z}=foyerFace;
  const cabin=lanternCar(h.room,"#246965",walnut,2,0,true);
  cabin.root.position.set(x,.064,z);
  cabin.root.rotation.y=-Math.PI/2;
  b.box(walnut,[.897,3.507,z],1.508,.944,3.623);
  for(const side of [-1,1]){
    const face=z+side*1.789;
    b.box(walnut,[.862,1.569,face],1.44,3.024,.072);
    for(let i=0;i<13;i++)
      b.box(i%4===0 ? brass:oak,[.265+.101*i,1.754,face+side*.043],.048,3.338,.042);
    b.box(brass,[x+.032,1.591,z+side*1.641],.082,3.019,.053);
    glow.box("#ffe1af",[x+.076,1.607,z+side*1.64],.019,2.783,.019);
  }
  b.box(brass,[x+.087,1.264,z-1.402],.065,.426,.163);
  glow.box("#74ecbd",[x+.128,1.354,z-1.402],.019,.067,.067);
  const sign=new T.Mesh(new T.PlaneGeometry(2.28,.391),new T.MeshBasicMaterial({map:canvasMap(768,132,c=>{
    c.fillStyle=ink;c.fillRect(0,0,768,132);
    c.font="bold 46px sans-serif";c.fillStyle="#ffdc98";c.textAlign="center";
    c.fillText("B1   MOTOR GALLERY    /    B2   SPA",384,83,683);
  })}));
  sign.rotation.y=Math.PI/2;sign.position.set(x+.061,3.377,z);h.room.add(sign);
  h.lighting.light(x+.5,z,2.71);
  const px=lodge.x+x,pz=lodge.z+z,y=h.root.position.y;
  city.solids.add(px-.644,pz,1.651,3.635,y+3.961,y-.1,(u,v,r)=>cabin.blocked(v-pz,px-u,r));
  let last=0;
  return (p:Point & {height?:number},time:number)=>{
    cabin.update(Math.abs((p.height??y)-y)<.45,p.z-pz,px-p.x,Math.min(.15,Math.max(0,time-last)));
    last=time;
  };
}
