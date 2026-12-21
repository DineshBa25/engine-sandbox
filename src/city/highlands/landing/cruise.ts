import * as T from "three";
import type {Pose} from "../../plan";
import type {StreetSession} from "../../walk";
import {unitsPerMetre as scale,vehicleLayout} from "../../../components/powertrain/layout";
import {groundAt,lodge} from "../route";
import {pier,stair} from "./plan";

export const berth={x:121.86,z:stair.z-3.391};
export const jetty={x:lodge.x+berth.x-.56,z:lodge.z+stair.z-.94,
  y:groundAt(lodge.x,lodge.z)+pier.level};
const leg=[
  [berth.x,berth.z],[127,berth.z],[140,-23],[157,-57],[182,-102],[228,-127],
  [276,-94],[311,-31],[318,14],[291,75],[253,124],[214,112],[181,111],[170,69],[210,18],
  [199,-21],[151,-54],[125,-54],[117.5,-41],[123,-25],[131,berth.z],[136,berth.z]
];
const path=new T.CatmullRomCurve3(leg.map(([x,z])=>new T.Vector3(x,0,z)));
path.arcLengthDivisions=1280;
const turn=path.getLength();
export const length=turn+leg[leg.length-1][0]-berth.x;

export function cruisePose(distance:number) {
  // Aft first into the narrow berth. Never swing the bow across the deck.
  if(distance>=turn)return {x:berth.x+Math.max(0,length-distance),z:berth.z,yaw:0,steer:0};
  const fraction=T.MathUtils.clamp(distance/turn,0,1);
  const here=path.getPointAt(fraction);
  const dir=path.getTangentAt(fraction);
  const ahead=path.getTangentAt(Math.min(1,fraction+1.8/turn));
  const yaw=Math.atan2(dir.z,dir.x);
  const steer=T.MathUtils.clamp(3.2*(dir.x*ahead.z-dir.z*ahead.x),-.88,.88);
  return {x:here.x,z:here.z,yaw,steer};
}
export type Cruise=ReturnType<typeof cruisePose> & {
  distance:number;speed:number;astern:boolean;paused:boolean;chase:boolean;returnTo:Pose;
};

// The chart is followed at arc length, not at the spline parameter's
// variable speed. Slow to walking pace inside the marina at both ends.
export function cruise(street:StreetSession,camera:T.PerspectiveCamera,p:Pose,dt:number) {
  let t=street.launch;
  const {x,z,y}=jetty;
  if(!t){
    if(Math.abs(p.height-y)>.12 || Math.hypot(p.x-x,(p.z-z)*1.31)>2.36 ||
        street.carrying || street.chat || street.loan.reading || street.brewing)return false;
    street.encounter={x,z,name:"Vesper / Lake Alder",action:"Board launch",line:"Private lake tour with a return to this pier.",reply:""};
    if(!street.action)return false;
    street.action=false;
    street.reply=undefined;
    street.keys.clear();
    street.changeSeat=false;
    t=street.launch={...cruisePose(0),speed:0,distance:0,astern:false,paused:false,chase:false,returnTo:{...p}};
    p.heading=Math.PI;
    p.pitch=-.311;
  }
  const keys=street.keys;
  const forward=keys.has("w") || keys.has("arrowup");
  const remaining=turn-t.distance;
  const speedLimit=remaining>0 ? .59+12.97*T.MathUtils.smoothstep(Math.min(remaining,t.distance+12),0,77)
    : Math.min(2.38,.57+(length-t.distance)*.36);
  const target=t.paused || keys.has("s") || keys.has("arrowdown") ? 0:Math.min(forward ? 13.66:9.71,speedLimit);
  if(!t.paused)t.speed=T.MathUtils.damp(t.speed,target,target<t.speed ? 2.43:1.39,dt);
  else t.speed=0;
  t.distance+=dt*t.speed;
  if(remaining>0 && t.distance>=turn) {t.distance=turn;t.speed=0;}
  t.astern=t.distance>=turn;
  if(street.action || t.distance>=length){
    Object.assign(p,t.returnTo);
    keys.clear();
    street.action=street.changeSeat=false;
    street.launch=street.encounter=undefined;
    return false;
  }
  const yaw=t.yaw;
  Object.assign(t,cruisePose(t.distance));
  p.heading+=T.MathUtils.euclideanModulo(t.yaw-yaw+Math.PI,2*Math.PI)-Math.PI;
  if(street.changeSeat){
    street.changeSeat=false;
    t.chase=!t.chase;
    p.heading=t.yaw+Math.PI+(t.chase ? .482:0);
    p.pitch=t.chase ? .351:-.311;
  }
  p.x=lodge.x+t.x;
  p.z=lodge.z+t.z;
  p.height=9;
  const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  if(t.chase) {
    const d=Math.max(10.66,9.33/camera.aspect);
    // Rise above the pavilion when the stern is still alongside the jetty.
    const minPitch=.143+.574*(1-T.MathUtils.smoothstep(t.x,127,143));
    const a=T.MathUtils.clamp(p.pitch,minPitch,1.266);
    camera.position.set((p.x+d*Math.cos(a)*Math.cos(p.heading))*scale,
      ground+(p.height+.829+d*Math.sin(a))*scale,(p.z+d*Math.cos(a)*Math.sin(p.heading))*scale);
    camera.lookAt(p.x*scale,ground+(p.height+.829)*scale,p.z*scale);
  }else{
    camera.position.set((p.x-.464*Math.sin(t.yaw))*scale,ground+(p.height+1.497)*scale,(p.z+.464*Math.cos(t.yaw))*scale);
    camera.rotation.set(p.pitch,Math.PI/2-p.heading,-.088*t.steer,"YXZ");
  }
  street.encounter={x,z,name:"Vesper / "+(t.speed*1.94384).toFixed(1)+" kn",action:"Back to pier",
    line:t.paused ? "Tour paused":Math.ceil(length-t.distance)+" m to the pier",reply:""};
  return true;
}
