import { laneOffset, lanes, tangent, turnLength, type Lane } from "../junctions";
import type { Motorist } from "../mobility";
import type { Point } from "../plan";

export const dwell=10.5, slide=1.05, curb=6.46, doorX=3.06;
export type Bus=Motorist & {bus:{elapsed:number;unit:number}};
export const neighborId=(bus:Bus)=>98400+bus.bus.unit*10;
export const validPassenger=(id:number)=>Number.isInteger(id) && id%10===0 && id>=98400 && id<98400+stops.length*10;

// The 7 uses both river crossings. Follow connected lanes, not a second
// spline over the road: every turn and stop line belongs to the traffic sim.
const corners=[[-350,-420],[-350,-804],[-1000,-804],[-1000,-420]];
export const loop=corners.flatMap(([x,z],i)=>{
  const [tx,tz]=corners[(i+1)%corners.length];
  const dx=Math.sign(tx-x),dz=Math.sign(tz-z);
  const path:Lane[]=[];
  while(x!==tx || z!==tz) {
    const lane=lanes.find(l=>l.from.x===x && l.from.z===z && l.dx===dx && l.dz===dz);
    if(!lane) throw Error("Missing Market Loop connection at "+x+", "+z);
    path.push(lane);
    x=lane.to.x;
    z=lane.to.z;
  }
  return path;
});
export const onward=(lane:Lane)=>loop[(loop.indexOf(lane)+1)%loop.length];
const length=(l:Lane)=>l.length-2*tangent+turnLength(l,onward(l));

function stop(name:string,x:number,z:number,distance:number) {
  const lane=loop.find(l=>l.from.x===x && l.from.z===z)!;
  const {dx,dz}=lane;
  const point=(u:number,v:number)=>({x:x+dx*(distance+u)-dz*v,z:z+dz*(distance+u)+dx*v});
  return {name,lane,distance,point,heading:Math.atan2(dz,dx),...point(doorX,9.44)};
}
export const stops=[
  stop("Maple Square",-350,-612,39),
  stop("Grand Avenue",-490,-804,74),
  stop("North Bank",-780,-804,59),
  stop("Library Street",-1000,-612,47),
  stop("Market Station",-490,-420,70),
];
export type BusStop=typeof stops[number];
export const busParking={name:"Market Station",x:-412,z:-426.6,heading:0};
export const stopOn=(lane:Lane)=>stops.find(s=>s.lane===lane);
export const liveLoop:{buses:Bus[]}={buses:[]};
export const doors=(elapsed:number)=>{
  const t=Math.max(0,Math.min(1,Math.min(elapsed,dwell-elapsed)/slide));
  return t*t*(3-2*t);
};
export function dispatchLoop(first:number):Bus[] {
  return stops.map((s,i)=>({
    id:first+i,bus:{elapsed:0,unit:i},lane:s.lane,next:onward(s.lane),
    distance:s.distance,cruise:10.6,speed:0,wait:0,odometer:0,braking:true,
    x:0,z:0,heading:s.heading,admitted:false,blockedByPlayer:false,responder:false,
  }));
}

// A stop is served once per pass, even if another vehicle keeps the bus
// stationary after the doors close. The lane transition resets this clock.
export function stopGap(car:Motorist,dt:number) {
  const stop=stopOn(car.lane);
  const run=car.bus!;
  if(!stop || run.elapsed>=dwell) return Infinity;
  const gap=stop.distance-car.distance;
  if(gap<.001 && car.speed<.001) run.elapsed=Math.min(dwell,run.elapsed+dt);
  return Math.max(0,gap);
}

export function atCurb(car:Motorist) {
  car.curbTurn=car.curbSignal=0;
  const stop=stopOn(car.lane);
  if(!stop) return;
  const d=car.distance-stop.distance;
  if(Math.abs(d)>=18) return;
  const a=(curb-laneOffset)/2, k=Math.PI/18;
  const offset=a*(1+Math.cos(k*d));
  const slope=-a*k*Math.sin(k*d);
  car.x-=car.lane.dz*offset;
  car.z+=car.lane.dx*offset;
  car.heading+=Math.atan(slope);
  car.curbTurn=-a*k*k*Math.cos(k*d)/(1+slope*slope)**1.5;
  car.curbSignal=car.bus!.elapsed>=dwell-.85 ? -1:1;
}

// Report real route distance, including the bends. A bus on the other
// bank or already pulling away must not win by straight-line proximity.
export function arrival(car:Bus,target?:BusStop) {
  let lane=car.lane,metres=-car.distance;
  for(let i=0;i<=loop.length;i++) {
    const s=stopOn(lane);
    if(s && (!target || s===target) && (i || car.bus.elapsed<dwell)) {
      return {stop:s,metres:Math.max(0,metres+s.distance),here:i===0 && car.bus.elapsed>0};
    }
    metres+=length(lane);
    lane=onward(lane);
  }
  throw Error("Unreachable bus stop");
}

export function nearestBus(buses:Bus[],p:Point,stop?:BusStop) {
  let best:Bus|undefined,min=Infinity;
  for(const b of buses) {
    const d=stop ? arrival(b,stop).metres:Math.hypot(p.x-b.x,p.z-b.z);
    if(d<min) {best=b;min=d;}
  }
  return best;
}
