import {floors,locateWalk,walks,type Waypoint} from "./places";
import type {Pose} from "../../plan";

const nodes=[...new Set(walks.flat())];
const edges=walks.flatMap(path=>path.slice(1).map((b,i)=>({a:path[i],b})));
export const sameLevel=(a:number,b:number)=>a===b || a<2 && b<2;
const byLift=(a:Waypoint,b:Waypoint)=>a.floor!==b.floor && Math.max(a.floor,b.floor)>=4;
const length=(a:Waypoint,b:Waypoint)=>Math.hypot(a.x-b.x,a.h-b.h,a.z-b.z);
const paths=edges.filter(({a,b})=>!byLift(a,b));
const graph=new Map(nodes.map(p=>[p,new Map<Waypoint,number>()]));
for(const {a,b} of edges){
  // Don't count the lift ride as walking. Prefer a direct car over a transfer.
  const metres=byLift(a,b) ? .01:length(a,b);
  graph.get(a)!.set(b,metres);
  graph.get(b)!.set(a,metres);
}

type Step={metres:number;next?:Waypoint};
const cache=new Map<Waypoint,Map<Waypoint,Step>>();
function towards(target:Waypoint){
  const cached=cache.get(target);
  if(cached)return cached;
  const steps=new Map<Waypoint,Step>([[target,{metres:0}]]);
  const pending=new Set([target]);
  while(pending.size){
    let p=pending.values().next().value!;
    for(const option of pending)if(steps.get(option)!.metres<steps.get(p)!.metres)p=option;
    pending.delete(p);
    for(const [q,m] of graph.get(p)!){
      const metres=steps.get(p)!.metres+m;
      if(metres>=(steps.get(q)?.metres??Infinity))continue;
      steps.set(q,{metres,next:p});
      pending.add(q);
    }
  }
  cache.set(target,steps);
  return steps;
}

// Project onto a clear section of path rather than aiming through a wall at
// the nearest junction. Include elevation so stacked flights stay distinct.
function project(p:Waypoint,a:Waypoint,b:Waypoint):Waypoint{
  const x=b.x-a.x,z=b.z-a.z,h=b.h-a.h;
  const t=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.z-a.z)*z+(p.h-a.h)*h)/(x*x+z*z+h*h)));
  return {floor:p.floor,x:a.x+x*t,z:a.z+z*t,h:a.h+h*t};
}

export function guidance(p:Pose,target:Waypoint){
  const here=locateWalk(p),steps=towards(target);
  let gap=Infinity,metres=Infinity,start=here,entry=target;
  for(const {a,b} of paths){
    if(!sameLevel(a.floor,here.floor) && !sameLevel(b.floor,here.floor))continue;
    const foot=project(here,a,b),d=length(here,foot);
    if(d>gap+.08)continue;
    for(const q of [a,b]){
      const cost=d+length(foot,q)+steps.get(q)!.metres;
      if(d>=gap-.08 && cost>=metres)continue;
      gap=d;metres=cost;start=foot;entry=q;
    }
  }
  const path=[start,entry];
  let next=steps.get(entry)?.next;
  while(next){
    path.push(next);
    next=steps.get(next)?.next;
  }
  const arrived=sameLevel(here.floor,target.floor) && length(here,target)<.92;
  let aim=0;
  while(aim+1<path.length && length(here,path[aim])<.64 && !byLift(path[aim],path[aim+1]))aim++;
  const point=path[aim],after=path[aim+1];
  const lift=after && byLift(point,after) && length(point,here)<1.44 ? floors[after.floor].code:undefined;
  const angle=Math.atan2(point.z-here.z,point.x-here.x)-p.heading-Math.PI;
  const radians=Math.atan2(Math.sin(angle),Math.cos(angle));
  const turn=Math.abs(radians)>2.58 ? "Turn back":Math.abs(radians)<.42 ? "Ahead":radians<0 ? "Left":"Right";
  const incline=after && !byLift(point,after) && Math.abs(after.h-point.h)>3 && length(here,point)<1.7
    ? after.h-point.h : point.h-here.h;
  const cue=arrived ? "Arrived":lift ? "Lift to "+lift:gap>1.75 ? "Rejoin path":
    Math.abs(incline)>1.6 ? incline>0 ? "Stairs up":"Stairs down":turn;
  return {path,metres:arrived ? 0:Math.ceil(metres-.02),radians,arrived,lift,cue};
}
