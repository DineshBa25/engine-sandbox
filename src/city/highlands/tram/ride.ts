import * as T from "three";
import {unitsPerMetre as scale,vehicleLayout} from "../../../components/powertrain/layout";
import type {Pose} from "../../plan";
import type {StreetSession} from "../../walk";
import {at,boarding,bearing,period,track,travel,ascent,rest,distance,run,hanger} from "./line";
import {peakLens,survey,walkDeck,type Deck} from "./terrace";

export type Gondola={elapsed:number;outside:boolean;paused:boolean;returnTo:Pose;deck?:Deck};
const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
export function aerialTour(street:StreetSession,camera:T.PerspectiveCamera,p:Pose,dt:number){
  let ride=street.gondola;
  const {x,z,height}=boarding;
  if(!ride){
    if(Math.abs(p.height-height)>.22 || Math.hypot(p.x-x,p.z-z)>2.01 ||
      street.carrying || street.seat || street.chat || street.brewing || street.loan.reading)return false;
    street.encounter={x,z,name:"Alder Express",action:"Board gondola",line:"Lake crossing and summit panorama / round trip",reply:""};
    if(!street.action)return false;
    street.action=street.changeSeat=false;
    street.keys.clear();
    street.reply=undefined;
    ride=street.gondola={elapsed:0,outside:false,paused:false,returnTo:{...p}};
    p.heading=Math.PI+bearing-.23;
    p.pitch=-.148;
  }
  if(!ride.paused && !ride.deck)ride.elapsed+=dt*(street.keys.has("w") ? 2:1);
  if(ride.elapsed>=ascent && ride.elapsed<=ascent+rest && !ride.deck){
    ride.elapsed=ascent;
    ride.deck={u:-7.85,v:-8.276};
    ride.outside=false;
    street.action=false;
    street.keys.clear();
    p.heading=peakLens.heading;
    p.pitch=-.278;
  }
  if(ride.deck){
    street.changeSeat=false;
    if(!street.action){
      walkDeck(ride.deck,p,street.keys,dt);
      survey(camera,p,scale,ground);
      if(street.encounter?.name!==peakLens.name){
        street.encounter={...peakLens,name:"Alder summit / 171 m",action:"Take gondola down",reply:"",
          line:"Explore the terrace. The brass telescope faces the estate."};
      }
      return true;
    }
    street.keys.clear();
    street.action=false;
    ride.deck=undefined;
    ride.elapsed=ascent+rest+.001;
    p.heading=bearing-.081;
    p.pitch=-.307;
  }
  if(street.action || ride.elapsed>=period){
    Object.assign(p,ride.returnTo);
    street.action=street.changeSeat=false;
    street.keys.clear();
    street.gondola=street.encounter=undefined;
    return false;
  }
  const {s,y,downhill,metres}=travel(ride.elapsed);
  const center=at(s,-track);
  p.x=center.x;p.z=center.z;p.height=y-hanger;
  if(street.changeSeat){
    ride.outside=!ride.outside;
    street.changeSeat=false;
    p.pitch=ride.outside ? .32:downhill ? -.308:-.148;
    p.heading=bearing+(downhill ? 0:Math.PI)+(ride.outside ? (downhill ? -1.014:1.014):downhill ? -.081:-.23);
  }
  if(ride.outside){
    // Align with the open side of each bay before crossing the eaves.
    const open=T.MathUtils.smoothstep(Math.min(s,run-s),10,29);
    const side=bearing+(s<run/2 ? -.121:Math.PI+.121);
    const delta=p.heading-side;
    const angle=side+open*Math.atan2(Math.sin(delta),Math.cos(delta));
    const orbit=T.MathUtils.lerp(10.54,Math.max(11.4,7.36/camera.aspect),open);
    const a=T.MathUtils.lerp(.161,T.MathUtils.clamp(p.pitch,.259,1.16),open);
    camera.position.set((p.x+orbit*Math.cos(a)*Math.cos(angle))*scale,
      ground+(p.height+1.385+orbit*Math.sin(a))*scale,(p.z+orbit*Math.cos(a)*Math.sin(angle))*scale);
    camera.lookAt(p.x*scale,ground+(p.height+1.385)*scale,p.z*scale);
  }else{
    const window=at(s+(downhill ? -1.174:1.174),-track);
    camera.position.set(window.x*scale,ground+(p.height+1.384)*scale,window.z*scale);
    const approach=T.MathUtils.smoothstep(s,run-73,run-31);
    camera.rotation.set(p.pitch+(downhill ? .194:.367)*approach,Math.PI/2-p.heading,0,"YXZ");
  }
  const next=downhill ? Math.ceil(metres)+" m to the lake":Math.ceil(distance-metres)+" m to the summit";
  street.encounter={x,z,name:"Alder Express / "+Math.round(p.height)+" m",action:"Back to pier",reply:"",
    line:ride.paused ? "Trip paused":next};
  return true;
}
