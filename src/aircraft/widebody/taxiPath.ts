import {bay,gatePath} from "../gannet";
import {b3,parkingNose} from "./dimensions";

// Use one reversible centre path for push and parking. The reference point
// lies between the wing and body bogies, 35 m behind the nose.
export const pivot=35;
const quarter=Math.PI/2,r=bay.radius;
const radius=48,straight=parkingNose-pivot-bay.parallel-radius;
export const pushEnd=straight+quarter*radius;
export function pushPose(d:number){
  const a=Math.max(0,Math.min(quarter,(d-straight)/radius));
  return {
    v:parkingNose-pivot-Math.min(d,straight)-radius*Math.sin(a),
    u:b3.u-radius*(1-Math.cos(a)),yaw:Math.PI+a
  };
}

export const exitStart=bay.exit+r,exitArc=r*quarter;
// Keep the entire tail beyond the holding bars before asking the pilot
// for taxi clearance. The stop is on the straight before the next turn.
export const clearAt=exitArc+149-r;
const turn=exitArc+bay.parallel-2*r;
const parallel=turn+exitArc;
export const gateTurn=parallel+b3.u-radius-exitStart;
export const gateStop=gateTurn+pushEnd;
export function inbound(d:number){
  if(d<exitArc){
    const a=d/r;
    return {u:exitStart-r*Math.sin(a),v:r*(1-Math.cos(a)),yaw:quarter+a};
  }
  if(d<parallel){
    const [u,v]=gatePath(bay.exit-r+d);
    return {u,v,yaw:Math.PI+Math.max(0,(d-turn)/r)};
  }
  if(d<gateTurn)return {u:exitStart+d-parallel,v:bay.parallel,yaw:3*quarter};
  return pushPose(gateStop-d);
}
