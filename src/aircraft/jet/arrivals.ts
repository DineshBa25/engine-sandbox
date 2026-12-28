import {castOff,onLanding,sail,type Sailing} from "./ferry";
import {marketGate,soundGate,soundZ,wheelGate,wheel,nextPod,podPosition,type WheelRide} from "./landing";
import {cab,driveCab,island,pierZ,type Cab} from "./causeway";
import {cafeDoor,dock,doorstep,indoors,onPier,overlook,serving} from "./pier";
import {arrivalsLevel,galleries,hallEdge,onGallery,type Gallery} from "../widebody/galleries";
import {bay} from "../gannet";
import {forwardDoor} from "./shape";
import {WalkKeys} from "../../city/walkKeys";
import {clamp} from "./engines";
import type {Jet} from "./flight";
import {alderAccess,atSteps,claim,closestDoor,entryX,rank,stair} from "./alderArrival";
import {atGate,standPosition} from "./taxi";
import {towing} from "./pushback";

// Local axes at the B2 terminal portal. X heads landside, +Z west.
// Distances are in metres, including the floor above the apron.
export const hall={x:bay.x,z:bay.z-island,floor:arrivalsLevel,front:330,exit:398,curb:405};
export type Point={x:number;z:number};
export type Block=[number,number,number,number]; // centre, length and width
export const benches:Block[]=[];
for(const x of [335,340,345,350,389]){
  for(const side of [-1,1])benches.push([x,side*9,1.65,9.6]);
}
export const desks:Block[]=[[335,2.98,3.9,1.02],[379,6,9,1.65]];
export const pots:Point[]=[];
for(const x of [332.4,352.8,362,392])for(const side of [-1,1])pots.push({x,z:side*3.5});
export const columns:Point[]=[];
for(const x of [344,356,368,380,392])for(const side of [-1,1])columns.push({x,z:side*14.7});
export const belt={x:373,z:-6.5,half:6,r:2.05};
export const parkedBridge={x:317.6,z:8};
const solids:Block[]=[...benches,...desks,[373,13.5,21,4],[373,-14,20,3]];
for(const p of [...pots,...columns])solids.push([p.x,p.z,1.12,1.12]);
for(const z of [-9.45,9.45])solids.push([356,z,.55,13.1]);
for(const z of [-9,9])solids.push([398,z,.32,14]);
for(const z of [-13,-6,6,13])solids.push([403.7,z,.7,.7]);

export function canVisit(s:Jet){
  return (atGate(s) || !!standPosition(s)?.parked) && !s.failed && !s.auto && s.speed===0 && !s.throttle && !s.reverse &&
    (!towing(s) || s.tug?.phase==="ready") && s.engines.every(e=>!e.enabled);
}

const origin={x:0,z:0};
export function doorPosition(s:Jet):Point{
  // Station of the forward left door on this 738. Transform it with the
  // parked heading, including the small yaw left over from a manual taxi.
  const c=Math.cos(s.heading),a=Math.sin(s.heading);
  const at=standPosition(s)?.parked ? origin:hall;
  return {x:s.x-at.x+forwardDoor*c-1.9*a,z:s.z-at.z+forwardDoor*a+1.9*c};
}

export function passenger(s:Jet){
  const door=doorPosition(s);
  const alder=standPosition(s)?.parked ? alderAccess(door,s.heading):undefined;
  return traveller(door,alder,s.heading);
}

export function b3Passenger(upper:boolean){
  const g=galleries[Number(upper)],p=traveller(g.door);
  p.gallery=g;
  p.phase="walking";
  p.extension=1;
  p.z=g.threshold.z;
  return p;
}

function traveller(door:Point,alder?:ReturnType<typeof alderAccess>,heading=0){
  const spawn=alder ? alder.path[0]:{x:door.x,z:door.z-1.35};
  return {door,alder,gallery:undefined as Gallery|undefined,origin:alder ? origin:hall,...spawn,
    yaw:alder ? Math.PI*1.5-heading:-Math.PI/2,pitch:alder ? -.46:-.074,pace:0,steps:0,
    phase:"connecting" as "connecting"|"walking"|"boarding",extension:0,panels:0,
    coffee:"empty" as "empty"|"brewing"|"ready"|"carrying"|"served",brew:0,
    shore:false,landing:false,pod:undefined as WheelRide|undefined,sailing:undefined as Sailing|undefined,ride:undefined as Cab|undefined,
    keys:new WalkKeys(),route:[] as Point[],target:"" as ""|"gate"|"exit"|"bags"|"taxi"|"pier"|"coffee"|"ferry"|"wheel",bag:undefined as number|undefined};
}
export type Passenger=ReturnType<typeof passenger>;
export function visitFloor(p:Passenger){
  if(p.alder)return p.alder.floor(p.x,p.z);
  if(p.pod)return p.pod.floor;
  if(p.sailing)return 8.55;
  if(p.ride)return p.ride.pose.y;
  if(p.shore)return 1.8;
  const g=p.gallery && onGallery(p.x,p.z);
  return g ? g.floor(p.z,p.x):hall.floor;
}
export const atTaxi=(p:Passenger)=>p.shore ? Math.hypot(p.x-dock.x,p.z-pierZ)<5:
  p.x>399.1 && Math.abs(p.z-1)<5;
export const atDoor=(p:Passenger)=>p.alder ? Math.hypot(p.x-p.door.x,p.z-p.door.z)<stair.platform-.13:!p.ride && !p.shore &&
  (p.gallery ? galleries.some(g=>Math.hypot(p.x-g.door.x,p.z-g.door.z)<2.35):Math.hypot(p.x-p.door.x,p.z-p.door.z)<2.35);
export const atExit=(p:Passenger)=>p.alder ? p.z<rank.z+1.3:p.x>399.1;
export const circuit=4*belt.half+2*Math.PI*belt.r;
export function bagPose(d:number){
  const a=2*belt.half,r=belt.r;
  d=(d%circuit+circuit)%circuit;
  if(d<a)return {x:d-belt.half,z:r,turn:0};
  d-=a;
  if(d<Math.PI*r)return {x:belt.half+r*Math.sin(d/r),z:r*Math.cos(d/r),turn:d/r};
  d-=Math.PI*r;
  if(d<a)return {x:belt.half-d,z:-r,turn:Math.PI};
  d-=a;
  return {x:-belt.half-r*Math.sin(d/r),z:-r*Math.cos(d/r),turn:Math.PI+d/r};
}

export const bagCount=24;
export function luggage(index:number,time:number){
  const t=bagPose(index*circuit/bagCount+time*.34);
  return {x:belt.x+t.x-.38*Math.sin(t.turn),z:belt.z+t.z-.38*Math.cos(t.turn),turn:t.turn};
}
export function nearestBag(p:Passenger,time:number){
  // The same type of carousel faces east in Port Alder and south at B2.
  const x=p.alder ? belt.x-(p.z-claim.z):p.x;
  const z=p.alder ? belt.z+(p.x-claim.x):p.z;
  if(p.bag!==undefined || Math.abs(x-belt.x)>belt.half+belt.r+2.1)return;
  let nearest:number|undefined,reach=2.1;
  for(let i=0;i<bagCount;i++){
    const bag=luggage(i,time),d=Math.hypot(bag.x-x,bag.z-z);
    if(d<reach){reach=d;nearest=i;}
  }
  return nearest;
}

export function bridgePosition(p?:Passenger){
  if(!p || p.gallery)return parkedBridge;
  // Swing clear of the aircraft before covering the last few metres.
  const ease=(n:number)=>clamp(n)**2*(3-2*clamp(n));
  return {x:parkedBridge.x+(p.door.x-parkedBridge.x)*ease(p.extension/.68),
    z:parkedBridge.z+(p.door.z-parkedBridge.z)*ease((p.extension-.52)/.48)};
}

export function walkable(door:Point,x:number,z:number){
  if(x<330.32){
    return (x>=door.x-1.04 && x<=door.x+1.04 && z>=-1.04 && z<=door.z-.64) ||
      (x>=door.x-1.04 && Math.abs(z)<=1.04);
  }
  if(Math.abs(z)>15.6 || x>hall.curb-.38)return false;
  if(Math.hypot(Math.max(0,Math.abs(x-belt.x)-belt.half),z-belt.z)<belt.r+.44)return false;
  for(const [cx,cz,l,w] of solids)
    if(Math.abs(x-cx)<l*.5+.32 && Math.abs(z-cz)<w*.5+.32)return false;
  return true;
}

// Find a line from the current position back to the unobstructed spine.
// Walkers may be behind a seat bank, counter or the baggage carousel.
// Compute only on a route request. Shortcuts never cut a corner through glass.
function free(p:Passenger,x:number,z:number){
  if(p.alder)return p.alder.allows(x,z);
  if(p.shore)return p.landing ? onLanding(x,z):onPier(x,z);
  if(p.gallery){
    if(z<hallEdge+.4)return !!onGallery(x,z);
    if(x<330.32)return false;
  }
  return walkable(p.door,x,z);
}
function clear(p:Passenger,a:Point,b:Point){
  const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)*12);
  for(let i=1;i<=n;i++)if(!free(p,a.x+dx*i/n,a.z+dz*i/n))return false;
  return true;
}
function toAisle(p:Passenger,goal?:Point,origin:Point={x:p.x,z:p.z}){
  if(!p.shore && p.gallery){
    const g=onGallery(p.x,p.z);
    if(g)return [g.corner,g.turn,g.aisle];
  }
  if(!p.shore && p.x<=330.32)return [];
  const aisle=p.landing ? soundZ:p.shore ? pierZ:0;
  const line=goal??{x:p.x,z:aisle};
  if(clear(p,origin,line))return [line];
  const queue=[origin],parent=[-1],seen=new Set<number>();
  for(let i=0;i<queue.length;i++){
    const a=queue[i];
    if(goal ? Math.hypot(a.x-goal.x,a.z-goal.z)<.38 && clear(p,a,goal):Math.abs(a.z-aisle)<.28){
      const path:Point[]=[goal??{x:a.x,z:aisle}];
      for(let j=i;j>0;j=parent[j]){
        if(!clear(p,path[0],queue[parent[j]]))path.unshift(queue[j]);
      }
      return path;
    }
    for(const [dx,dz] of [[0,-.5],[0,.5],[.5,0],[-.5,0]]){
      const b={x:a.x+dx,z:a.z+dz};
      const id=Math.round(2*b.x)*1024+Math.round(2*(b.z-aisle));
      if((!p.shore && b.x<330.32) || seen.has(id) || !free(p,b.x,b.z))continue;
      seen.add(id);queue.push(b);parent.push(i);
    }
  }
  return [];
}

export function followSigns(p:Passenger,target:Passenger["target"]){
  p.route=[];p.target=target;
  if(!target || p.ride || p.sailing || p.pod){p.target="";return;}
  if(p.landing){
    if(target!=="ferry" && target!=="wheel"){p.target="";return;}
    const end=target==="wheel" ? wheelGate:soundGate;
    if(clear(p,p,end))p.route=[end];
    else p.route=[...toAisle(p),{x:end.x,z:soundZ},end];
    return;
  }
  if(target==="wheel" || target==="ferry" && !p.shore){p.target="";return;}
  if(p.alder){
    if(target==="gate" || target==="exit" || target==="bags")p.route=p.alder.route(p,target);
    else p.target="";
    return;
  }
  const corner={x:-913.5,z:pierZ},turn={x:corner.x,z:cafeDoor.z};
  if(target==="coffee"){
    if(!p.shore){p.target="";return;}
    const end=serving(p);
    if(indoors(p) || clear(p,p,end)){
      p.route=toAisle(p,end);
    }else{
      // From the pier, take the clear promenade on the street side.
      // Keep the final leg square to the moving doors and the machine.
      if(!clear(p,p,doorstep)){
        if(!clear(p,p,turn)){
          p.route=toAisle(p);
          p.route.push(corner);
        }
        p.route.push(turn);
      }
      p.route.push(doorstep,...toAisle(p,end,doorstep));
    }
    if(!p.route.length)p.target="";
    return;
  }
  const end=target==="ferry" ? marketGate:target==="pier" ? overlook:target==="taxi" ? (p.shore ? dock:{x:402,z:0}):target==="gate" ? {x:p.door.x,z:p.door.z-2.1}:
    target==="bags" ? {x:belt.x,z:belt.z+belt.r+1.25}:{x:402,z:0};
  // Route back through the shop opening before following the promenade.
  // Avoid flooding the entire waterfront to find the centre of the pier.
  const path=p.shore && indoors(p) ? [...toAisle(p,doorstep),turn,corner]:toAisle(p);
  if(!p.shore && p.gallery && target==="gate"){
    const g=onGallery(p.x,p.z)??p.gallery;
    path.push(g.aisle,g.turn,g.corner);
    end.x=g.threshold.x;end.z=g.threshold.z;
  }else if(!p.shore && !p.gallery && (target==="gate" || p.x<p.door.x+1.15))path.push({x:p.door.x,z:0});
  if(target==="bags")path.push({x:belt.x,z:0});
  if(target==="ferry")path.push({x:end.x,z:pierZ});
  path.push(end);
  let start:Point=p;
  while(path.length){
    // Approach the carousel head-on so the luggage stays in view.
    let i=target==="bags" && path.length>1 ? path.length-2:path.length-1;
    while(i>0 && !clear(p,start,path[i]))i--;
    start=path[i];
    p.route.push(start);
    path.splice(0,i+1);
  }
}

export function hail(p:Passenger){
  if(p.ride || p.phase!=="walking" || !atTaxi(p))return;
  followSigns(p,"");
  p.keys.clear();
  p.ride=cab(p.shore);
  p.x=p.ride.pose.x;p.z=p.ride.pose.z;p.yaw=p.ride.pose.heading;
  p.panels=0;p.pace=0;
}

export const atWheel=(p:Passenger)=>p.landing && !p.sailing && !p.pod && Math.hypot(p.x-wheelGate.x,p.z-wheelGate.z)<1.43;

export function boardWheel(p:Passenger,time:number){
  if(!atWheel(p) || p.target || p.phase!=="walking")return;
  p.keys.clear();
  p.pod=nextPod(time);
  p.pace=0;
  p.yaw=Math.PI;
  p.pitch=.07;
}

function wheelTrip(p:Passenger,ride:WheelRide,time:number){
  const t=time-ride.start;
  if(t>=wheel.period){
    p.pod=undefined;
    p.keys.clear();
    p.x=wheelGate.x;p.z=wheelGate.z;
    p.yaw=0;p.pitch=-.066;
    return;
  }
  if(t>=0){
    if(ride.elapsed<0 || !ride.elapsed && ride.floor===1.8){
      p.yaw=0;p.pitch=-.19;
    }
    const seat=podPosition(ride.slot,time);
    p.x=wheel.x+.26;
    p.z=seat.z+1.03;
    ride.floor=seat.pivot-1.923;
  }
  ride.elapsed=t;
}

export type WalkAxes={x:number;y:number;left:number;right:number};
export const walkCodes:Record<string,string>={KeyW:"w",KeyS:"s",KeyA:"a",KeyD:"d",ArrowUp:"w",ArrowDown:"s",
  ArrowLeft:"left",ArrowRight:"right",KeyQ:"left",KeyE:"right",ShiftLeft:"fast",ShiftRight:"fast"};
export const visitRate=(p:Passenger)=>p.pod?.fast ? 32:p.sailing?.fast ? 10:p.ride?.fast && p.ride.auto ? 4:1;

export function walkTerminal(p:Passenger,s:Jet,dt:number,pad?:WalkAxes,grip=1){
  if(p.phase!=="walking"){
    if(p.phase==="boarding"){
      p.extension=Math.max(0,p.extension-dt/8);
      return;
    }
    if(s.engines.some(e=>e.n1>1 || e.n2>5))return;
    p.extension=Math.min(1,p.extension+dt/8);
    if(p.extension===1)p.phase="walking";
    return;
  }
  explore(p,s.elapsed,dt,pad,grip);
}

export function explore(p:Passenger,elapsed:number,dt:number,pad?:WalkAxes,grip=1){
  if(p.coffee==="brewing"){
    p.brew=Math.min(1,p.brew+dt/6);
    if(p.brew===1)p.coffee="ready";
  }
  if(p.pod){
    wheelTrip(p,p.pod,elapsed);
    return;
  }
  const down=(key:string)=>Number(p.keys.has(key));
  const f=down("w")-down("s")-(pad?.y??0),r=down("d")-down("a")+(pad?.x??0);
  const turn=down("right")-down("left")+(pad ? pad.right-pad.left:0);
  if(p.sailing){
    const trip=p.sailing;
    const docked=sail(trip,dt);
    p.x=trip.pose.x;p.z=trip.pose.z;
    p.yaw=(trip.home ? Math.PI:0)-trip.pose.angle;
    if(docked){
      p.landing=!trip.home;
      p.sailing=undefined;
      p.keys.clear();
      const stop=p.landing ? soundGate:marketGate;
      p.x=stop.x;p.z=stop.z;
      p.yaw=p.landing ? Math.PI+.15:Math.PI-.18;
      p.pitch=p.landing ? .31:-.056;
    }
    return;
  }
  if(p.ride){
    const ride=p.ride;
    const arrived=driveCab(ride,dt,{drive:clamp(f),brake:clamp(-f),turn:clamp(turn+r,-1,1)},grip);
    p.x=ride.pose.x;p.z=ride.pose.z;p.yaw=ride.pose.heading;
    if(arrived){
      p.shore=!ride.home;
      p.ride=undefined;
      p.keys.clear();
      p.x=p.shore ? dock.x:402;
      p.z=p.shore ? pierZ:0;
      p.yaw=p.shore ? 0:Math.PI;
      p.pitch=-.064;
    }
    return;
  }
  if((f || r || turn) && p.target)followSigns(p,"");
  p.yaw+=turn*dt*1.95;
  let dx=f*Math.cos(p.yaw)-r*Math.sin(p.yaw),dz=f*Math.sin(p.yaw)+r*Math.cos(p.yaw);
  let speed=(down("fast") ? 3.1:1.76)*Math.min(1,Math.hypot(f,r));
  const onStairs=p.alder && atSteps(p.alder,p.x,p.z);
  const next=p.route[0];
  if(next){
    dx=next.x-p.x;dz=next.z-p.z;
    const angle=Math.hypot(dx,dz)<.095 ? 0:Math.atan2(dz,dx)-p.yaw;
    const change=Math.atan2(Math.sin(angle),Math.cos(angle));
    const nearEnd=p.route.length===1 && Math.hypot(dx,dz)<2;
    const facing=p.target==="coffee" && nearEnd;
    if(facing){
      // Settle facing the counter or the water even on a lateral approach.
      const view=Math.atan2(-Math.sin(p.yaw),Math.cos(p.yaw));
      p.yaw+=clamp(view,-dt*3,dt*3);
    }else p.yaw+=clamp(change,-2.2*dt,2.2*dt);
    const pitch=p.target==="wheel" ? Math.min(.38,.056+(p.x-wheelGate.x)*.005):facing ? -.42:onStairs && !nearEnd ? p.target==="gate" ? .26:-.49:
      nearEnd && p.target==="bags" ? -.43:nearEnd && p.target==="gate" ? -.256:-.064;
    p.pitch+=(pitch-p.pitch)*Math.min(1,3*dt);
    speed=2.15*(facing ? .67:clamp(1-Math.abs(change)/1.25));
    if(Math.hypot(dx,dz)<.095){
      if(!facing || Math.abs(Math.sin(p.yaw/2))<=.025)p.route.shift();
      if(!p.route.length){
        if(p.target==="ferry"){
          p.sailing=castOff(p.landing);
          p.keys.clear();
          p.pace=0;
        }
        p.target="";
      }
      speed=0;
    }
  }
  if(onStairs)speed=Math.min(speed,1.04);
  const distance=Math.hypot(dx,dz),travel=Math.min(speed*dt,next ? distance:1);
  const panelZ=closestDoor(p.z);
  const near=p.shore ? Math.abs(p.x-cafeDoor.x)<3.3 && Math.abs(p.z-cafeDoor.z)<2.55:p.alder ? Math.abs(p.z-panelZ)<3.45 && Math.abs(p.x-entryX)<2.6:Math.abs(p.x-hall.exit)<3.45 && Math.abs(p.z)<3.6;
  p.panels=clamp(p.panels+dt*(near ? 1.45:-1.12));
  const open=(x:number,z:number)=>free(p,x,z) && (p.shore ?
    Math.abs(x-cafeDoor.x)>.37 || Math.abs(z-cafeDoor.z)>1.3 || Math.abs(z-cafeDoor.z)<p.panels*1.3-.37:p.alder ?
    Math.abs(z-panelZ)>.42 || Math.abs(x-entryX)<p.panels*1.7-.33:
    Math.abs(x-hall.exit)>.42 || Math.abs(z)<p.panels*2-.33);
  const count=Math.ceil(travel/.065),x0=p.x,z0=p.z;
  for(let i=0;i<count;i++){
    const x=p.x+dx*travel/(distance*count),z=p.z+dz*travel/(distance*count);
    if(open(x,p.z))p.x=x;
    if(open(p.x,z))p.z=z;
  }
  const actual=Math.hypot(p.x-x0,p.z-z0);
  p.steps+=actual;
  p.pace+=(Number(actual>.001)-p.pace)*Math.min(1,dt*11);
}
