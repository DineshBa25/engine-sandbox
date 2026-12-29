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
  if(d<0)return {u:exit+(west ? 1:-1)*(r-d),v:0,yaw:west ? quarter:3*quarter};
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

type ArrivalPhase="exit"|"inbound"|"parking";
type Route=ReturnType<typeof arrival>;

// Match position and tangent on a straight segment of the painted path.
// Offset and slope use the left normal, independent of travel direction.
// Blending to zero before the next bend avoids cutting across a fillet.
export function taxiJoin(u:number,v:number,yaw:number,speed:number,previous?:Route){
  function join(route:Route,phase:ArrivalPhase,start:number,end:number){
    const p=inbound(start,route);
    const du=-Math.cos(p.yaw),dv=Math.sin(p.yaw);
    const offset=(u-p.u)*du+(v-p.v)*dv;
    const slope=Math.tan(yaw-p.yaw);
    if(Math.cos(yaw-p.yaw)<.979)return;
    const length=Math.min(150,end-start);
    // Bound the cubic's curvature near both endpoints. Slow, final
    // parking can use more steering than a runway correction.
    const minRadius=phase==="parking" ? r:60;
    if(length<Math.max(.05,Math.sqrt(6*minRadius*Math.abs(offset))+4*minRadius*Math.abs(slope)))return;
    function pose(d:number){
      const q=inbound(d,route);
      if(d>=start+length)return q;
      const t=(d-start)/length,a=1-t;
      const delta=a*a*(offset*(1+2*t)+slope*length*t);
      const gradient=a*(slope*(1-3*t)-6*offset*t/length);
      return {u:q.u+du*delta,v:q.v+dv*delta,yaw:q.yaw+Math.atan(gradient)};
    }
    const label=phase==="exit" ? "Taxi via "+route.name:phase==="inbound" ? "Taxi to B3":"Park at B3";
    return {route,phase,label,start,end:start+length,heading:p.yaw,pose};
  }

  // Pick the next usable exit on 27R or 09L, allowing for deceleration.
  if(Math.abs(v)<=17 && u>=35 && u<=bay.length-35 && speed<=12){
    const west=Math.sin(yaw)>0;
    for(let i=0;i<taxiExits.length;i++){
      const exit=taxiExits[west ? taxiExits.length-1-i:i];
      const ahead=(u-exit)*(west ? 1:-1)-r;
      if(ahead<Math.max(5,(speed**2-4.6**2)/.88))continue;
      const option=join(arrival(exit,west),"exit",-ahead,0);
      if(option)return option;
    }
    return;
  }

  // A pilot can drive through an exit, take over at the holding bars
  // or request assistance again part way along the parallel taxiway.
  if(v>=r && v<=bay.parallel-r && speed<=4.6){
    const exit=taxiExits.find(x=>Math.abs(u-x)<=4);
    if(exit===undefined)return;
    const here=exitArc+v-r,leaving=here<clearAt-.001;
    if(leaving && speed**2>.96*(clearAt-here))return;
    return join(arrival(exit,previous?.west),leaving ? "exit":"inbound",here,turn);
  }
  if(Math.abs(v-bay.parallel)<=4 && speed<=10.5){
    const side=u<b3.u ? 1:-1;
    const ahead=Math.abs(b3.u-u)-radius;
    if(ahead<Math.max(2,(speed**2-3.6**2)/.81))return;
    // Use the furthest upstream exit if the pilot arrived independently.
    const route=previous?.side===side && (u-previous.exit)*side>=r ? previous:
      arrival(side===1 ? taxiExits[0]:taxiExits[taxiExits.length-1],previous?.west);
    const end=gateTurn+route.extra;
    if(end-ahead>=onParallel)return join(route,"inbound",end-ahead,end);
  }
  const remaining=parkingNose-pivot-v;
  // Inside the docking tolerance, secure the actual stopped pose. Do
  // not shift the airframe underneath either bridge to match a nominal mark.
  if(!speed && Math.abs(remaining)<=.18 && Math.abs(u-b3.u)<=.12 && Math.cos(yaw)<-.999995){
    const route=previous??standard,start=gateStop+route.extra;
    return {route,phase:"parked" as const,label:"Secure B3",start,end:start,heading:yaw,pose:()=>({u,v,yaw})};
  }
  if(Math.abs(u-b3.u)<=3 && remaining<=straight && speed<=3.6 && speed**2<=.96*remaining){
    const route=previous??standard,end=gateStop+route.extra;
    return join(route,"parking",end-remaining,end);
  }
}
