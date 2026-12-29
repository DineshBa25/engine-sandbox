import {bay,gatePath,taxiExits} from "../gannet";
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
export const onParallel=turn+exitArc;
export const gateTurn=onParallel+b3.u-radius-exitStart;
export const gateStop=gateTurn+pushEnd;
export const aligned=gateStop-straight;
// Stations count from the first bend. A different exit changes only
// the length of the straight on the parallel and the turn directions.
export function arrival(exit:number,west=true){
  const side=exit<b3.u ? 1:-1;
  const extra=Math.abs(b3.u-exit)-(b3.u-bay.exit);
  return {exit,west,side,extra,name:"E"+(taxiExits.indexOf(exit)+1)};
}
const standard=arrival(bay.exit);
export function inbound(d:number,route=standard){
  const {exit,west,side,extra}=route;
  if(d<exitArc){
    const a=d/r;
    return {u:exit+(west ? r:-r)*(1-Math.sin(a)),v:r*(1-Math.cos(a)),yaw:west ? quarter+a:3*quarter-a};
  }
  if(d<onParallel){
    const [u,v]=gatePath(bay.exit-r+d);
    return {u:exit+side*(u-bay.exit),v,yaw:Math.PI+side*Math.max(0,(d-turn)/r)};
  }
  if(d<gateTurn+extra)return {u:exit+side*(r+d-onParallel),v:bay.parallel,yaw:Math.PI+side*quarter};
  const p=pushPose(gateStop+extra-d);
  return side===1 ? p:{u:2*b3.u-p.u,v:p.v,yaw:2*Math.PI-p.yaw};
}

// Pick an exit ahead with room to centre the bogies and slow to the
// bend speed. The northern strip serves the B concourse in both directions.
export function runwayJoin(u:number,v:number,yaw:number,speed:number){
  if(Math.abs(v)>17 || u<35 || u>bay.length-35 || Math.abs(Math.cos(yaw))>.2 || speed>12)return;
  const west=Math.sin(yaw)>0,dir=west ? 1:-1;
  const slope=-Math.cos(yaw)/Math.abs(Math.sin(yaw));
  const need=Math.max(5,Math.sqrt(360*Math.abs(v))+240*Math.abs(slope),(speed**2-4.6**2)/.88);
  for(let i=0;i<taxiExits.length;i++){
    const exit=taxiExits[west ? taxiExits.length-1-i:i];
    const ahead=(u-exit)*dir-r;
    if(ahead<need)continue;
    const length=Math.min(150,ahead);
    const route=arrival(exit,west);
    // Match position and tangent at both ends of a cubic lead-in.
    function pose(d:number){
      if(d>=0)return inbound(d,route);
      const t=Math.min(1,(d+ahead)/length),a=1-t;
      const offset=a*a*(v*(1+2*t)+slope*length*t);
      const gradient=a*(slope*(1-3*t)-6*v*t/length);
      return {u:exit+dir*(r-d),v:offset,yaw:dir*(quarter+Math.atan(gradient))};
    }
    return {route,ahead,pose};
  }
}
