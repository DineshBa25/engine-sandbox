import {bay} from "../gannet";
import {strip} from "../flight";
import type {Jet} from "./flight";

export const ranges=[5,10,20,40,80,160,320,640] as const;
export type RangeNM=typeof ranges[number];
export type Pilot=0|1;

// Crew presets for this short route. Once a selector is moved the pilot's
// choice survives the switch from guidance to hand flying and the approach.
export function mapRange(s:Jet,seat:Pilot){
  const chosen=s.mapRanges[seat];
  if(chosen!==undefined)return chosen;
  if(seat || s.missed || !(s.gannet || s.returning))return 5;
  const leg=s.fd.leg??s.leg;
  if(leg==="Final" || leg==="Flare" || leg==="Rollout")return 5;
  if(leg==="Descent"){
    const d=(s.returning ? Math.hypot(s.x-strip.start,s.z):Math.hypot(s.x-bay.x,s.z-bay.z))/1852;
    if(d<=4.4)return 5;
    if(d<=9)return 10;
    if(d<=18)return 20;
  }
  return 40;
}

export function stepRange(s:Jet,seat:Pilot,delta:-1|1){
  const i=ranges.indexOf(mapRange(s,seat))+delta;
  if(i>=0 && i<ranges.length)s.mapRanges[seat]=ranges[i];
}

export const selectorAngle=(range:RangeNM)=>(ranges.indexOf(range)-3.5)*.57;
