import {crossFuel} from "./crossing";
import {atBay} from "../gannet";
import {bayTaxi,canReachGate,departBay,onDepartureLane} from "./bayTaxi";
import {arrivalExit,exits,jetStand,taxi} from "../taxiways";
import {clamp,follow} from "./engines";
import type {Jet} from "./flight";
import {mainStation,taxiSteering,wheelbase} from "./taxi";

export type TaxiLeg="Taxi E4"|"Taxi A"|"Hold short"|"Line up"|"Taxi C"|"Taxi J1"|"Stand J1"|"Taxi E2"|"Taxi B2"|"Stand B2";
export function taxiLeg(s:Jet){
  return s.leg==="Taxi E4" || s.leg==="Taxi A" || s.leg==="Hold short" || s.leg==="Line up" ||
    s.leg==="Taxi C" || s.leg==="Taxi J1" || s.leg==="Stand J1" || s.leg==="Taxi E2" || s.leg==="Taxi B2" || s.leg==="Stand B2";
}

// Chainage measured at the main axle, zero at the start of the first
// right turn. Two quarter circles join the runway to the parallel line.
// The last turn is to the left. Distance increases all the way to J1.
const r=taxi.radius,arc=Math.PI*r/2;
const start=arrivalExit.x+r,entry=jetStand.x-r;
const second=arc-taxi.parallel-2*r;
const parallel=second+arc,third=parallel+entry-start,straight=third+arc;
const end=straight+taxi.parallel-r-jetStand.stop-wheelbase;
function inboundStation(x:number,z:number){
  if(z>taxi.parallel/2){
    if(x>=start)return start-x;
    if(z>=-r)return r*Math.atan2(start-x,z+r);
    return arc-r-z;
  }
  if(x<start){
    const dz=z-taxi.parallel-r;
    if(dz>=0)return second-dz;
    return second+r*Math.atan2(-dz,start-x);
  }
  if(x<=entry)return parallel+x-start;
  const dz=z-taxi.parallel+r;
  if(dz>0)return third+r*Math.atan2(x-entry,dz);
  return straight-dz;
}

function inboundAim(d:number){
  if(d<0)return [start-d,0];
  if(d<arc)return [start-r*Math.sin(d/r),r*(Math.cos(d/r)-1)];
  if(d<second)return [arrivalExit.x,arc-r-d];
  if(d<parallel){
    const a=(d-second)/r;
    return [start-r*Math.cos(a),taxi.parallel+r*(1-Math.sin(a))];
  }
  if(d<third)return [start+d-parallel,taxi.parallel];
  if(d<straight){
    const a=(d-third)/r;
    return [entry+r*Math.sin(a),taxi.parallel+r*(Math.cos(a)-1)];
  }
  return [jetStand.x,taxi.parallel-r+straight-d];
}

function ready(s:Jet){
  return s.height===0 && s.brake && s.speed<.08 && !s.failed && s.gear===1 &&
    s.fuel>0 && !s.throttle && !s.reverse && s.engines.every(e=>e.lit && e.enabled && e.n1>=19);
}

export function canTaxiIn(s:Jet){
  if(atBay(s))return s.landingTime>=0 && canReachGate(s) && ready(s);
  // Only offer a fresh route from a stopped, aligned runway 36 arrival.
  return s.landingTime>=0 && s.x>start+5 && Math.abs(s.z)<3 && Math.cos(s.heading)>.998 && ready(s);
}
export function beginTaxiIn(s:Jet){
  if(!canTaxiIn(s))return false;
  s.auto=true;s.leg=atBay(s) ? "Taxi E2":"Taxi C";s.spoiler=false;s.brake=false;
  s.speedBrakeMode="manual";
  return true;
}

// The wider strip puts the holding position inside the first turn.
// Project the radome along the tangent of the main axle arc, leaving
// 2.3 m to the first bar. The nose gear follows a larger circle.
const a=exits[0].x,cx=a-r;
const bend=14,turn=Math.PI*bend/2,ax=a-bend,az=taxi.parallel+bend;
const overhang=18.7+mainStation;
const hold=bend*(Math.atan2(bend,overhang)+Math.asin((taxi.hold-2.3-az)/Math.hypot(bend,overhang)));
function outboundAim(d:number){
  if(d<0)return [ax+d,taxi.parallel];
  if(d<turn)return [ax+bend*Math.sin(d/bend),az-bend*Math.cos(d/bend)];
  return [a,az+d-turn];
}
function lineupAim(d:number){
  if(d<0)return [a,d-r];
  if(d<arc)return [cx+r*Math.cos(d/r),r*(Math.sin(d/r)-1)];
  return [cx+arc-d,0];
}

export function canTaxiOut(s:Jet){
  if(s.auto || s.tug?.phase!=="clear" || s.landingTime>=0 || s.spoiler || !ready(s))return false;
  if(atBay(s))return onDepartureLane(s) && s.fuel>=crossFuel;
  if(s.gannet && s.fuel<crossFuel)return false;
  return s.fuel>600 && s.x<cx-10 && Math.abs(s.z-taxi.parallel)<1 && Math.cos(s.heading)<-.998;
}
export function beginTaxiOut(s:Jet){
  if(!canTaxiOut(s))return false;
  s.auto=true;s.leg=atBay(s) ? "Taxi E4":"Taxi A";s.flaps=5;s.trim=0;s.brake=false;
  return true;
}
export function canLineup(s:Jet){
  return s.auto && s.leg==="Hold short" && ready(s) && s.flapAngle===5 && (atBay(s) || s.gannet ? s.fuel>=crossFuel:s.fuel>600);
}
export function beginLineup(s:Jet,gannet=s.gannet){
  if(!canLineup(s) || (gannet && (atBay(s) || s.fuel<crossFuel)))return false;
  s.gannet=gannet;s.returning=atBay(s);
  s.leg="Line up";s.brake=false;s.missed=false;
  return true;
}

export function taxiDirector(s:Jet,dt:number){
  if(s.leg==="Hold short")return {stick:0,pull:0,brakes:1,steering:0};
  const cos=Math.cos(s.heading),sin=Math.sin(s.heading);
  const x=s.x+mainStation*cos,z=s.z+mainStation*sin;
  let d:number,aim:typeof inboundAim,toTurn:number,remaining:number;
  if(s.leg==="Taxi E4" || (s.leg==="Line up" && atBay(s))){
    ({d,aim,toTurn,remaining}=departBay(s));
  }else if(s.leg==="Taxi A" || (s.leg==="Line up" && z<az)){
    d=x<ax ? x-ax:z<az ? bend*Math.atan2(x-ax,az-z):turn+z-az;
    aim=outboundAim;toTurn=-d;remaining=s.leg==="Taxi A" ? hold-d:Infinity;
  }else if(s.leg==="Line up"){
    d=z< -r ? z+r:x>cx ? r*Math.atan2(z+r,x-cx):arc+cx-x;
    aim=lineupAim;toTurn=-d;remaining=Infinity;
    if(d>=arc+24){
      // The circuit tracks a continuous heading from 0 through 360 degrees.
      s.heading=Math.atan2(sin,cos);
      s.leg="Departure";
    }
  }else if(atBay(s)){
    ({d,aim,toTurn,remaining}=bayTaxi(s));
  }else{
    d=inboundStation(x,z);
    aim=inboundAim;
    if(d>=parallel && s.leg==="Taxi C"){
      s.leg="Taxi J1";s.flaps=0;
    }
    if(d>=third-25)s.leg="Stand J1";
    toTurn=d<0 ? -d:d>=parallel && d<third ? third-d:0;
    remaining=end-d;
  }
  // Pure pursuit around the main gear. The same steering actuator,
  // speed limit and available tire forces apply as in manual flight.
  const [tx,tz]=aim(d+5+s.speed*.6);
  const dx=tx-x,dz=tz-z;
  const curvature=2*(dx*sin-dz*cos)/Math.max(1,dx*dx+dz*dz);
  const lock=taxiSteering(1,s.speed);
  const steering=clamp(Math.atan(wheelbase*curvature),-lock,lock);

  // Approach curves at walking speed and leave room for the engine
  // to spool down before using the brakes. Distances are in metres.
  const speed=Math.min(7.7,Math.sqrt(4+.84*Math.max(0,toTurn-10)),
    Math.sqrt(.7*Math.max(0,remaining)));
  s.throttle=follow(s.throttle,clamp((speed-s.speed-.55)*.049,0,.084),.36,dt);
  const brakes=clamp(.012+(s.speed-speed)*.41,0,.46);
  if(remaining<.18 && s.speed<.55){
    s.throttle=0;s.brake=true;
    if(!s.speed){
      if(s.leg==="Taxi A" || s.leg==="Taxi E4")s.leg="Hold short";
      else {s.auto=false;s.leg="Arrived";}
    }
  }
  return {stick:0,pull:0,brakes,steering};
}
