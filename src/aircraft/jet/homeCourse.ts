import {bay} from "../gannet";
import {strip} from "../flight";
import {clamp} from "./engines";

// Curve south over the sound, level the wings over the inlet, then turn
// right onto 36. Negative Z points east. All stations use world metres.
export const inlet=6200,turn=1700,join=inlet-turn;
const westStart=-65000,westEnd=-17000;
const delta=inlet-bay.x;
export const turnLength=turn*Math.PI/2;

export function westbound(z:number){
  const t=clamp((z-westStart)/(westEnd-westStart));
  const x=bay.x+delta*t*t*(3-2*t);
  const dx=delta*6*t*(1-t)/(westEnd-westStart);
  return {x,course:-Math.PI/2-Math.atan(dx)};
}

export function coastTurn(x:number,z:number){
  const angle=Math.atan2(z+turn,x-join);
  const error=Math.hypot(x-join,z+turn)-turn;
  return {angle,error};
}

// Station measured back from 36 along the level and turning legs.
const coastOffset=turnLength+join-strip.start-turn;
export function homeStation(distance:number){
  const z=coastOffset-distance;
  return {x:westbound(z).x,z};
}

export function homeLeg(x:number,z:number){
  if(z< -turn){
    const leg=westbound(z);
    return {d:coastOffset-z,
      course:leg.course+Math.atan((x-leg.x)/1100),curvature:0};
  }
  const {angle,error}=coastTurn(x,z);
  return {d:join-strip.start+turnLength-turn*angle,
    course:angle-Math.PI/2+Math.atan(error/530),curvature:1/turn};
}

// The navigation display and the full route chart use the same centreline.
export const homeRoute=[
  [bay.x,bay.z-bay.length],
  ...Array.from({length:77},(_,i)=>{
    const z=bay.z+(i/76)*(-turn-bay.z);
    return [westbound(z).x,z];
  }),
  ...Array.from({length:16},(_,i)=>{
    const a=(i+1)*Math.PI/32;
    return [join+turn*Math.cos(a),turn*(Math.sin(a)-1)];
  }),
  [strip.start,0]
];
