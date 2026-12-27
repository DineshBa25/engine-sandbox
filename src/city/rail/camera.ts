import { atStreetLevel } from "../paving";
import type { PerspectiveCamera } from "three";
import type { StreetSession } from "../walk";
import type { createCity } from "../world";
import { unitsPerMetre as scale, vehicleLayout } from "../../components/powertrain/layout";
import { entry, line, passage, ease, nextBoarding, other } from "./line";
import { reply } from "./talk";

const liftTime=2.9;
const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
const platformLook={heading:-Math.PI/2,pitch:-.16};

export function railCamera(street:StreetSession,camera:PerspectiveCamera) {
  return (city:ReturnType<typeof createCity>,dt=0)=>{
    const p=street.pose!;
    const seconds=city.seconds;
    if(!street.transit) {
      if(!street.encounter?.rail || !street.action || street.brewing || street.chat) return false;
      const station=entry(p);
      if(!station || !atStreetLevel(p.height)) return false;
      street.transit={station,phase:"rising",started:seconds,countdown:0,view:0,direction:0,speed:0};
      street.action=street.changeSeat=street.taxiMenu=false;
      street.rank=street.reply=undefined;
      street.keys.clear();
      Object.assign(p,platformLook);
    }
    const t=street.transit;
    const train=passage(seconds);
    const {action,changeSeat}=street;
    street.action=street.changeSeat=false;
    street.encounter=undefined;
    if(t.until && t.until<=seconds) t.reply=undefined;
    let level=1.64;
    if(t.phase==="riding" && seconds>=t.started+line.door) {
      t.station=other(t.station);
      t.phase="arrived";
      t.reply=undefined;
      t.view=0;
      Object.assign(p,platformLook);
      city.ding();
    }
    const waiting=t.phase==="platform" || t.phase==="arrived";
    const selectView=changeSeat && t.phase!=="arrived";
    if(waiting && (action || t.leave)) {
      t.phase="descending";
      t.started=seconds;
      Object.assign(p,platformLook);
    } else if(t.phase==="arrived" && changeSeat) {
      t.phase="platform";
      t.view=0;
    }
    if(t.phase==="rising" || t.phase==="descending") {
      const up=t.phase==="rising";
      const elapsed=seconds-t.started;
      const progress=up ? elapsed : liftTime-elapsed;
      p.x=t.station.x;
      p.height=line.deck*ease(progress/2.06);
      p.z=t.station.z+.42+7.24*ease((progress-2.06)/.84);
      if(elapsed>=liftTime) {
        city.ding();
        if(!up) {
          p.z=t.station.z+4.32;
          Object.assign(p,platformLook,{height:0});
          street.transit=undefined;
          street.keys.clear();
          return false;
        }
        t.phase="platform";
      }
    }
    if(t.phase==="platform" || t.phase==="arrived") {
      t.countdown=Math.ceil(nextBoarding(t.station,seconds)-seconds);
      if(t.phase==="platform" && train.from===t.station && train.open===1) {
        t.phase="riding";
        t.started=train.arrival;
        t.direction=train.dir;
        t.chatted=0;
        t.view=0;
        p.heading=train.dir<0 ? 0:Math.PI;
        p.pitch=-.135;
        city.ding();
      } else {
        // Watch down the line until the shuttle pulls in.
        if(selectView && t.phase==="platform") {
          t.view=1-t.view;
          Object.assign(p,platformLook);
          if(t.view) p.heading+=Math.sign(t.station.x-other(t.station).x)*1.07;
        }
        if(p.height!==line.deck || selectView || Math.abs(t.station.x-p.x)>19 || p.z>line.z-2)
          Object.assign(p,{height:line.deck,x:t.station.x,z:line.z-(t.view ? 2.66:5)});
        const held=(k:string)=>Number(street.keys.has(k));
        const f=held("w")+held("arrowup")-held("s")-held("arrowdown"),r=held("d")-held("a");
        const stride=Math.min(dt,.1)*2.35/Math.max(1,Math.hypot(f,r));
        const clear=(x:number,z:number)=>{
          const u=Math.abs(x-t.station.x),v=line.z-z;
          if(u>18.36 || v<2.35 || v>10.67)return false;
          if(Math.abs(u-10.25)<2.86 && Math.abs(v-8.54)<.74)return false;
          if(Math.abs(u-10)<3.09 && Math.abs(v-4.84)<.39)return false;
          return Math.abs(Math.abs(v-6.48)-3.41)>.41 || [2.7,8,16].every(a=>Math.abs(u-a)>.4);
        };
        const x=p.x+stride*(-f*Math.cos(p.heading)+r*Math.sin(p.heading));
        const z=p.z+stride*(-f*Math.sin(p.heading)-r*Math.cos(p.heading));
        if(clear(x,p.z))p.x=x;
        if(clear(p.x,z))p.z=z;
      }
    }
    if(t.phase==="riding") {
      // The train reverses its cab on arrival. Keep looking out of our
      // original cab until the platform doors have actually opened.
      const dir=t.direction;
      if(selectView) {
        t.view=(t.view+1)%3;
        p.heading=t.view===1 ? Math.PI/2:(dir<0 ? 0:Math.PI)+(t.view===2 ? Math.PI:0);
        p.pitch=t.view===1 ? -.24:-.135;
      }
      level=t.view===1 ? 1.59:1.62;
      p.x=train.x+dir*(t.view===1 ? 15.15:15.93);
      p.height=line.deck;
      p.z=line.z-(t.view===1 ? .99:0);
      t.speed=train.v;
      t.countdown=Math.ceil(Math.max(0,t.started-seconds));
      if(action && t.view===2 && !t.reply) {
        t.reply=reply(t,p.x,street.carrying ? street.drink:undefined);
        t.chatted=(t.chatted??0)+1;
        t.until=seconds+5.2;
      }
    }
    camera.position.set(p.x*scale,ground+scale*(p.height+level),p.z*scale);
    camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
    return true;
  };
}
