import {clamp,rad} from "./engines";
import type {Pilot} from "./ranges";
import type {Jet} from "./flight";

export type WheelDetail="switches"|"checklist"|"memory";
export type WheelAction="disconnect"|"down"|"up"|0|1|2;
export const wheelSide=(seat:Pilot)=>seat ? -1:1;
export const stationZ=.673;
export const hubHeight=.71,hubReach=.133;
export const columnX=-15.478,floorY=2.971;
// Approximate no-load travel. A normal full aileron input does not
// demand the extra force needed to reach the mechanical stop.
export const wheelLimit=87.5*rad;
export function columnAngle(pull:number){
  return -clamp(pull,-1,1)*(pull>0 ? 11:8)*rad;
}

export function wheelState(){
  return {digits:[7,3,8],trimAt:-1,direction:0,disconnectAt:-1};
}

export function pressWheel(s:Jet,seat:Pilot,key:WheelAction){
  const w=s.wheels[seat];
  if(typeof key==="number"){
    w.digits[key]=(w.digits[key]+1)%10;
  }else if(key==="disconnect"){
    w.disconnectAt=s.elapsed;
    s.auto=false;
  }else{
    const direction=key==="down" ? -1:1;
    const trim=clamp(s.trim+direction*.5,-6,8);
    if(trim===s.trim)return false;
    w.direction=direction;
    w.trimAt=s.elapsed;
    s.trim=trim;
  }
  return true;
}

// The paired switches are spring loaded. Flight director trim changes
// don't move either pilot's thumb switches.
export const pressed=(age:number)=>clamp((.32-age)/.14);
