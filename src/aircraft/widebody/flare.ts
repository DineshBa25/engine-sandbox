import {strip} from "../flight";
import {bay} from "../gannet";
import type {Circuit} from "./circuit";
import {wingTrack} from "./dimensions";
import {groundTrack,knot} from "./wind";
import {liftSlope} from "./wingLoad";

// Airbus Safety First, A Focus on the Landing Flare, pp. 6–8.
// The manual exercise uses main gear height above the runway.
export const flareHeight=40*.3048;
export const pitchAuthority=.132;

// The aircraft can keep descending briefly after the pilot adds power.
// Use the lever command so the landing prompts stop before engine spool-up.
export const goAroundPower=(s:Circuit)=>(s.manual?.throttle??s.lever)>=.75;

// Both ends of each Gannet runway. Use ground track so a crabbed
// crosswind approach can qualify. Leave room for the outer tires.
export function overRunway(s:Circuit){
  if(s.alder)return Math.abs(s.u)<=strip.halfWidth-wingTrack-1 && Math.cos(groundTrack(s).track)>Math.cos(5*Math.PI/180) &&
    s.v<=strip.start+100 && s.v-strip.end>=850;
  const offset=Math.min(Math.abs(s.v),Math.abs(s.v-bay.separation));
  if(offset>bay.width/2-wingTrack-1)return false;
  const {track}=groundTrack(s);
  if(Math.abs(Math.cos(track))>Math.sin(5*Math.PI/180))return false;
  const remaining=Math.sin(track)<0 ? s.u:bay.length-s.u;
  return remaining>=1200 && remaining<=bay.length+100;
}

export function flareZone(s:Circuit){
  const f=s.manual;
  return !!f && s.height>0 && s.height<=flareHeight && s.climbRate<0 &&
    f.gearDown && s.gear===1 && !s.gearState.mainRolling && !goAroundPower(s) && overRunway(s);
}

export function canAssist(s:Circuit){
  const f=s.manual;
  if(!f || (!s.guide && !f.inputs.flareAssist) || f.throttle>.05 || f.inputs.throttle>0 ||
     f.inputs.pitch || f.inputs.roll || !flareZone(s))return false;
  const speed=s.airspeed/(knot*s.fuel.speedScale);
  return speed>=122 && speed<=158 && Math.abs(s.bank)<5*Math.PI/180 &&
    f.flap>=3 && s.highLift.flap>=26 && !f.handle(s) && s.controls.spoilers<.02 &&
    !f.warning(s);
}

// Estimate the acceleration needed to dissipate vertical speed over
// the remaining height. Allow for actuator and pitch lag, then convert
// the load increment into a stick order through the live lift slope.
// The target sink rate and gains are gameplay estimates.
export function flarePull(s:Circuit,q:number,trimPitch:number){
  const sink=-s.climbRate;
  const height=Math.max(1,s.height-.48*sink);
  // Aim for .75 m/s before tire contact and partial ground lift dump.
  const normal=(sink*sink-.75**2)/(2*height);
  const incidence=normal/(q*liftSlope*Math.cos(s.bank));
  return Math.max(0,Math.min(.42,(incidence-trimPitch)/pitchAuthority));
}
