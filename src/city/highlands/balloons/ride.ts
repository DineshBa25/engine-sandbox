import * as T from "three";
import {unitsPerMetre as scale,vehicleLayout} from "../../../components/powertrain/layout";
import type {StreetSession} from "../../walk";
import type {Pose} from "../../plan";
import {flightAt,duration,launchPoint,altitude} from "./flight";

const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
export type BalloonTrip={elapsed:number;outside:boolean;paused:boolean;returnTo:Pose;direction:number;pitch:number};

export function balloonTour(s:StreetSession,camera:T.PerspectiveCamera,p:Pose,dt:number){
  let ride=s.balloon;
  const {x,z,height}=launchPoint;
  if(!ride){
    if(Math.abs(p.height-height)>.24 || Math.hypot(p.x-x,p.z-z)>1.69 ||
      s.chat || s.carrying || s.seat || s.brewing || s.loan.reading || s.gondola || s.launch)return false;
    s.encounter={x,z,name:"Solstice / Alder Aeronauts",action:"Board balloon",reply:"",
      line:"A two-minute round trip over the Glasshouse and Lake Alder."};
    if(!s.action)return false;
    s.action=s.changeSeat=false;
    s.keys.clear();
    s.reply=undefined;
    const start=flightAt(0);
    ride=s.balloon={elapsed:0,returnTo:{...p},outside:false,paused:false,direction:start.heading,pitch:start.pitch};
    p.heading=start.heading;
    p.pitch=start.pitch;
  }
  if(!ride.paused)ride.elapsed+=dt*(s.keys.has("w") ? 2.5:s.keys.has("s") ? .38:1);
  if(s.action || ride.elapsed>=duration){
    Object.assign(p,ride.returnTo);
    s.action=s.changeSeat=false;
    s.keys.clear();
    s.balloon=s.encounter=undefined;
    return false;
  }
  // Carry the guest's look offset along with the basket, including
  // at the west end of the loop where atan2 wraps around.
  const pos=flightAt(ride.elapsed);
  const delta=pos.heading-ride.direction;
  p.heading+=Math.atan2(Math.sin(delta),Math.cos(delta));
  ride.direction=pos.heading;
  if(!ride.outside)p.pitch=T.MathUtils.clamp(p.pitch+pos.pitch-ride.pitch,-1.15,1.1);
  ride.pitch=pos.pitch;
  p.x=pos.x;p.height=pos.height;p.z=pos.z;
  if(s.changeSeat){
    s.changeSeat=false;
    ride.outside=!ride.outside;
    p.pitch=ride.outside ? .39:pos.pitch;
    p.heading=pos.heading+(ride.outside ? .68:0);
  }
  if(ride.outside){
    const distance=Math.max(34,18.14/camera.aspect);
    const a=T.MathUtils.clamp(p.pitch,.12,1.22),r=distance*Math.cos(a);
    const u=p.x+r*Math.cos(p.heading),v=p.z+r*Math.sin(p.heading);
    camera.position.set(u*scale,ground+(p.height+12+distance*Math.sin(a))*scale,v*scale);
    // Keep the villa alongside the balloon on wide screens. Centre
    // the craft on phones so neither side of the envelope is clipped.
    const offset=.392*T.MathUtils.smoothstep(camera.aspect,.76,1.66);
    camera.rotation.set(-a,Math.PI/2-p.heading+offset,0,"YXZ");
  }else{
    camera.position.set(p.x*scale,ground+(p.height+1.719)*scale,p.z*scale);
    camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
  }
  const remaining=Math.ceil(duration-ride.elapsed);
  s.encounter={x,z,name:"Solstice / "+Math.round(p.height-altitude)+" m above the lawn",reply:"",action:"Back to lawn",
    line:ride.paused ? "Flight paused / drag to look around":(
      remaining>110 ? "Ascending":remaining>75 ? "Glasshouse":remaining>30 ? "Lake Alder":"Returning")+
      " / "+Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0")+" remaining"};
  return true;
}
