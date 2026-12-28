import {arcades,lanterns,lawn,marketSlip,soundSlip,soundZ,wheel} from "./landing";
import {clamp} from "./engines";

// Sea Lark is double ended. Both crossings follow the same track in
// opposite directions, alongside the east face at the market and the
// west face at Sound Landing. Speed in m/s. +X is toward the airport.
const lane=-600,radius=108;
const clear=lane-radius-marketSlip.x;
const arc=radius*Math.PI/2,reach=marketSlip.z-soundSlip.z-radius*2;
export const sailingLength=clear+2*arc+reach+lane-radius-soundSlip.x;
export const cruise=11.5*1852/3600;
const runUp=26;
export const crossingTime=sailingLength/cruise+runUp;

export function hullAt(metres:number){
  if(metres<clear)return {x:marketSlip.x+metres,z:marketSlip.z,angle:0};
  metres-=clear;
  if(metres<arc){
    const angle=metres/radius;
    return {x:lane-radius+radius*Math.sin(angle),z:marketSlip.z-radius+radius*Math.cos(angle),angle};
  }
  metres-=arc;
  if(metres<reach)return {x:lane,z:marketSlip.z-radius-metres,angle:Math.PI/2};
  metres-=reach;
  if(metres<arc){
    const angle=Math.PI/2+metres/radius;
    return {x:lane-radius+radius*Math.sin(angle),z:soundSlip.z+radius+radius*Math.cos(angle),angle};
  }
  return {x:lane-radius-(metres-arc),z:soundSlip.z,angle:Math.PI};
}

export function castOff(home:boolean){
  return {home,seconds:0,remaining:sailingLength,speed:0,fast:false,deck:false,look:0,tilt:0,
    pose:hullAt(home ? sailingLength:0)};
}
export type Sailing=ReturnType<typeof castOff>;

export function sail(v:Sailing,dt:number){
  v.seconds=Math.min(v.seconds+dt,crossingTime);
  const left=crossingTime-v.seconds;
  v.speed=cruise*clamp(Math.min(v.seconds,left)/runUp);
  // Integrate the ramp analytically. Neither acceleration nor the final
  // gangway alignment depends on the frame rate or playback speed.
  const ramp=(t:number)=>cruise*t*t/(2*runUp);
  v.remaining=left<runUp ? ramp(left):v.seconds<runUp ?
    sailingLength-ramp(v.seconds):cruise*(left-runUp/2);
  v.pose=hullAt(v.home ? v.remaining:sailingLength-v.remaining);
  return left<=0;
}

// The shore promenade connects to the head of the pier. The two wheel
// legs, planting boxes, canopy posts and lanterns share the model centres.
export function onLanding(x:number,z:number){
  const v=Math.abs(z-soundZ);
  if(x< -891.6 || x> -763.8 || v>66 || (x> -881.65 && v>16.52))return false;
  if(Math.abs(x-wheel.x-12)<3.4 && Math.abs(v-25)<3.4)return false;
  if(Math.abs(x-wheel.x-10)<2.9 && lawn.some(k=>Math.abs(z-soundZ-k)<3.9))return false;
  if(Math.abs(v-7)<.64 && arcades.some(u=>Math.abs(x-u)<.64))return false;
  if(Math.abs(v-14.4)<.58 && lanterns.some(u=>Math.abs(x-u)<.58))return false;
  return true;
}
