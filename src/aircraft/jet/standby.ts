import type {Jet} from "./flight";
import {feet} from "../flight";
import {clamp} from "./engines";
import {landingSignal} from "./ils";

export type StandbyControl="approach"|"units"|"brighter"|"dimmer"|"standard"|"decrease"|"increase"|"reset";
const standard=1013.25,hpaPerInch=33.86389;
export function standbySettings(){
  return {mode:"" as ""|"APP"|"BCRS",inches:true,pressure:standard,std:false,brightness:8,until:0,clicks:0,revision:0};
}
export function changeStandby(s:Jet,action:StandbyControl){
  const a=s.standby;
  a.revision++;
  switch(action){
    case "approach":a.mode=a.mode==="" ? "APP":a.mode==="APP" ? "BCRS":"";break;
    case "brighter":case "dimmer":
      a.brightness=clamp(a.brightness+(action==="brighter" ? 1:-1),1,10);
      break;
    case "units":a.inches=!a.inches;break;
    case "standard":a.std=!a.std;break;
    case "decrease":case "increase":{
      const tick=action==="decrease" ? -1:1;
      const unit=a.inches ? hpaPerInch/100:1;
      const next=clamp(Math.round(a.pressure/unit)+tick,Math.ceil(745/unit),Math.floor(1100/unit));
      const pressure=unit*next;
      if(pressure!==a.pressure)a.clicks+=tick;
      // Preserve a single reference when changing units. A return to
      // displayed standard pressure also returns to field elevation.
      a.pressure=next===Math.round(standard/unit) ? standard:pressure;
      break;
    }
    case "reset":a.until=s.elapsed+10;break;
  }
}

// Use the shared standard atmosphere. The standby selector changes
// indicated altitude only, leaving radio height, aircraft and PFD alone.
export function standbyData(s:Jet){
  const a=s.standby,pressure=a.std ? standard:a.pressure;
  const altitude=44330-(44330-s.height)*(standard/pressure)**.190263;
  const signal=a.mode ? landingSignal(s):undefined;
  return {
    speed:s.ias<30 ? undefined:Math.round(s.ias),
    altitude:Math.round(altitude*feet/10)*10,
    heading:(Math.round(s.heading*180/Math.PI)%360+360)%360,
    setting:a.std ? "STD":a.inches ? (pressure/hpaPerInch).toFixed(2)+" IN":Math.round(pressure)+" HPA",
    loc:signal ? signal.loc*(a.mode==="BCRS" ? -1:1):undefined,
    glide:a.mode==="APP" ? signal?.glide:undefined,
    aligning:Math.max(0,Math.ceil(a.until-s.elapsed)),
  };
}
