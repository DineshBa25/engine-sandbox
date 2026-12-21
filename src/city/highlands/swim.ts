import * as T from "three";
import type {Pose} from "../plan";
import type {StreetSession} from "../walk";
import {unitsPerMetre as scale,vehicleLayout} from "../../components/powertrain/layout";
import {groundAt,lodge} from "./route";
import {mineralBath} from "../parking/spa/plan";

export const pool={x:39,z:0,length:8.628,width:28.44,surface:.566};
export const ladder={x:33.749,z:-1.24};
const infinity={...pool,x:lodge.x+pool.x,z:lodge.z+pool.z,height:groundAt(lodge.x,lodge.z),
  ladder:{x:lodge.x+ladder.x,z:lodge.z+ladder.z},entry:{x:lodge.x+35.862,z:lodge.z+ladder.z},heading:Math.PI,
  name:"Glasshouse / infinity pool",line:"Swim overlooking Lake Alder."};
export type Swim={elapsed:number;returnTo:Pose;vx:number;vz:number;stroke:number;progress:number;leaving:boolean};

// The pool remains solid to vehicles and walking. Only a ladder entry
// switches locomotion and allows a swimmer inside the coping.
export function swim(session:StreetSession,camera:T.PerspectiveCamera,p:Pose,dt:number) {
  const indoor=Math.abs(p.height-mineralBath.height)<.16;
  const basin=indoor ? mineralBath:infinity;
  const {ladder:{x,z},height:ground,entry,length,width}=basin;
  let state=session.swimming;
  if(!state){
    if(Math.abs(p.height-ground)>.16 || Math.hypot(p.x-x,p.z-z)>1.16 ||
      session.carrying || session.brewing || session.loan.reading || session.chat)return false;
    session.encounter={x,z,name:indoor ? "Mineral bath / ladder":"Infinity pool / ladder",line:basin.line,action:"Enter pool",reply:""};
    if(!session.action)return false;
    session.keys.clear();
    state=session.swimming={returnTo:{...p},elapsed:0,vx:0,vz:0,stroke:0,progress:0,leaving:false};
    session.action=false;
    session.reply=undefined;
    p.heading=basin.heading;p.pitch=-.084;
  }
  const s=state;
  if(session.action) {
    s.leaving=!s.leaving;
    session.action=false;
    session.keys.clear();
  }
  const down=(key:string)=>Number(session.keys.has(key));
  const f=down("w")+down("arrowup")-down("s")-down("arrowdown"),r=down("d")-down("a");
  const stride=(down("shift") ? 2.12:1.297)/Math.max(1,Math.hypot(f,r));
  const c=Math.cos(p.heading),a=Math.sin(p.heading);
  const backX=entry.x-p.x,backZ=entry.z-p.z,d=Math.hypot(backX,backZ);
  const crossing=s.progress<1 || (s.leaving && d<.19);
  if(crossing) {
    s.progress=T.MathUtils.clamp(s.progress+dt*(s.leaving ? -1:1),0,1);
    const u=T.MathUtils.smoothstep(s.progress,0,1);
    const align=T.MathUtils.smoothstep(s.progress,0,.46);
    p.x=T.MathUtils.lerp(s.returnTo.x,entry.x,indoor ? align:u);
    p.z=T.MathUtils.lerp(s.returnTo.z,entry.z,indoor ? u:align);
    s.vx=s.vz=0;
    if(s.leaving && !s.progress) {
      Object.assign(p,s.returnTo);
      session.swimming=undefined;
      session.encounter=undefined;
      session.keys.clear();
      return false;
    }
  } else {
    const returnRate=Math.min(3,2.6/d);
    const dx=s.leaving ? returnRate*backX:stride*(-f*c+r*a);
    const dz=s.leaving ? returnRate*backZ:stride*(-f*a-r*c);
    s.vx=T.MathUtils.damp(s.vx,dx,5.6,dt);
    s.vz=T.MathUtils.damp(s.vz,dz,5.6,dt);
    p.x=T.MathUtils.clamp(p.x+dt*s.vx,basin.x-length/2+.728,basin.x+length/2-.443);
    p.z=T.MathUtils.clamp(p.z+dt*s.vz,basin.z-width/2+.447,basin.z+width/2-.728);
    s.stroke+=dt*Math.hypot(s.vx,s.vz)*3.66;
  }
  s.elapsed+=dt;
  const bob=.023*Math.sin(2.05*s.elapsed)+.031*Math.sin(s.stroke);
  const eye=T.MathUtils.lerp(1.77,basin.surface+.289+bob,T.MathUtils.smoothstep(s.progress,.39,.947));
  camera.position.set(p.x*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+scale*(ground+eye),p.z*scale);
  camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
  session.encounter={x,z,name:basin.name,line:s.leaving ? "Returning to the ladder.":indoor ? basin.line:"Swim or float and enjoy the view.",
    action:s.leaving ? "Stay in":"Climb out",reply:""};
  return true;
}
