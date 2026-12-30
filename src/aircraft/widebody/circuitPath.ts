import {bay} from "../gannet";

export type Runway="27R"|"09L";

// Reflect east/west positions around the centre of the north strip.
// Keeping the same north offset keeps both patterns over the ridge
// and clear of the parallel runway and its approaches.
export const courseU=(u:number,eastbound:boolean)=>eastbound ? bay.length-u:u;

// Distance along the Gannet circuit is measured from the start of the first turn.
const pi=Math.PI,quarter=pi/2;
const turnRadius=2450;
export const arc=pi*turnRadius;
export const west=-3650,east=11400;
export const downwind=arc+east-west,base=downwind+arc;
const clamp=(a:number)=>Math.max(0,Math.min(a,1));
export function smooth(a:number){
  const t=clamp(a);
  return t*t*(3-2*t);
}

export function routePose(d:number,eastbound=false){
  const p=westboundPose(d);
  if(eastbound){
    p.u=bay.length-p.u;
    p.yaw=-p.yaw;
    p.bank=-p.bank;
  }
  return p;
}

function westboundPose(d:number){
  // Two level-radius right turns. Both tangents and headings match where
  // the ridge, extended centreline and final approach meet.
  if(d<0)return {u:west-d,v:0,yaw:quarter,bank:0};
  const returning=d>=downwind;
  if(!returning && d>=arc)return {u:west+d-arc,v:-2*turnRadius,yaw:-quarter,bank:0};
  if(d>=base)return {u:east-(d-base),v:0,yaw:-3*quarter,bank:0};
  const s=returning ? d-downwind:d;
  const a=s/turnRadius;
  return {
    u:returning ? east+turnRadius*Math.sin(a):west-turnRadius*Math.sin(a),
    v:-turnRadius+(returning ? -1:1)*turnRadius*Math.cos(a),
    yaw:quarter-(returning ? pi:0)-a,
    bank:-.397*smooth(Math.min(s,arc-s)/580),
  };
}
