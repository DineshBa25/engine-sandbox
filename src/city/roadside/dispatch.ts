import type { ParkingSpace } from "../fleet";
import { menu, type Drink } from "../coffee";
import { bodies, modelFor, parkedId } from "../fleet/specs";
import { committedToApproach, lanes, type Lane } from "../junctions";
import type { Motorist } from "../mobility";
import type { Point } from "../plan";
import { roadName } from "../streetNames";
import { bayOffset, routesFrom } from "../taxi/routes";
import { faults, type Fault } from "./faults";

// Clear stretches of curb with room for a work zone and a visitors' bay.
// Find the actual parked vehicle; never depend on district generation order.
const stops:[number,number,1|-1,Fault][]=[
  [-451,-420,-1,"cooling"],[-1711,-708,-1,"battery"],
  [-275,-1150,1,"battery"],[-2013.25,-612,-1,"cooling"],
  [-529,-1020,1,"cooling"],[-1369,-804,1,"battery"],
  [-591,-516,-1,"cooling"],[-1509,-516,1,"battery"],
];
export function sitesFor(parking:ParkingSpace[]) {
  return stops.flatMap(([x,street,dir,fault])=>{
    const z=street+dir*bayOffset;
    const index=parking.findIndex(p=>p.x===x && Math.abs(p.z-z)<.01 && Math.cos(p.heading)*dir>.99);
    const lane=lanes.find(l=>l.from.z===street && l.dx===dir &&
      (x-l.from.x)*dir>55 && (l.to.x-x)*dir>30);
    if(index<0 || !lane) return [];
    const id=parkedId(index);
    const shape=bodies[modelFor(id,false,false)];
    return [{x,z,dir,lane,id,shape,fault,stop:(x-lane.from.x)*dir-8.2}];
  });
}
export type Site=ReturnType<typeof sitesFor>[number];
export const offset=(p:Site,u:number,v:number)=>({x:p.x+p.dir*u,z:p.z+p.dir*v});
export const walkTime=9;
export const serviceTime=51;
export const clearAt=walkTime+serviceTime;
export const seatedAt=clearAt+8;
export type Call={
  site:Site; unit:Motorist; path:Lane[]; elapsed:number; work:number; helped:boolean; drink?:Drink;
};
const drinks=Object.keys(menu) as Drink[];

export const board:{current?:
  Point & {heading:number; name:string; status:string; street:string; issue:string}
}={};
export function destination(call:Call) {
  const {site,work}=call;
  return {...offset(site,9,0),heading:site.dir===1 ? Math.PI:0,name:"Roadside assistance",
    street:roadName(site.lane),issue:faults[site.fault].report,status:work<0 ? "En route":work<walkTime ? "Arriving":
      work<clearAt ? "Repairing":"Cleared"};
}

export function roadside(parking:ParkingSpace[],cars:Motorist[]) {
  const sites=sitesFor(parking);
  const seated=new Set<number>();
  let call:Call|undefined;
  let next=0;
  let delay=0;
  let detourAttempt:Lane|undefined;
  // The first patrol starts on Market Street. Assign its model before
  // the first frame so it never changes shape while answering a call.
  const local=sites[0] && cars.find(c=>c.lane===sites[0].lane && sites[0].stop-c.distance>24);
  if(local) local.responder=true;
  const patrol=cars.filter(c=>c.responder);

  function release() {
    if(call) call.unit.duty=undefined;
    detourAttempt=undefined;
    call=undefined;
  }
  function assign(closed:ReadonlySet<Lane>) {
    const site=sites[next];
    next=(next+1)%sites.length;
    if(closed.has(site.lane)) return;
    const available=patrol.filter(c=>!c.admitted && !committedToApproach(c.lane,c.distance) && c.wait<8 && !c.blockedByPlayer &&
      (c.lane!==site.lane || site.stop-c.distance>Math.max(16,c.speed*c.speed/6)));
    const score=(c:Motorist)=>c.lane===site.lane ? 0:
      c.lane.length-c.distance+Math.hypot(c.lane.to.x-site.x,c.lane.to.z-site.z);
    available.sort((a,b)=>score(a)-score(b));
    for(const unit of available.slice(0,3)) {
      const path=unit.lane===site.lane ? [site.lane]:routesFrom(unit.lane,closed)(site.lane);
      if(!path) continue;
      seated.delete(site.id);
      unit.duty="responding";
      call={site,unit,path,elapsed:0,work:-1,helped:false};
      return;
    }
  }
  function step(dt:number,closed:ReadonlySet<Lane>) {
    if(!sites.length) return;
    if(!call && (delay-=dt)<=0) {
      assign(closed);
      delay=4;
    }
    if(!call) return;
    const {unit,site,path}=call;
    call.elapsed+=dt;
    const index=path.indexOf(unit.lane);
    if(index<0 || (unit.lane===site.lane && unit.distance>site.stop+.1) ||
        (call.work<0 && (call.elapsed>240 || unit.wait>70))) {
      // A relocated patrol or a persistent roadblock must not lock a lane.
      release();
      return;
    }
    // On the incident block the patrol needs the curb, never the median.
    if(unit.lane===site.lane && unit.lane.leftBay && !committedToApproach(unit.lane,unit.distance))
      unit.next=unit.lane.to.exits.find(e=>e.dx===unit.lane.dx && e.dz===unit.lane.dz)!;
    if(unit.lane!==site.lane) {
      if(!unit.admitted && !committedToApproach(unit.lane,unit.distance)) {
        // Avoid a newly parked player without changing a committed turn.
        if(!closed.has(path[index+1])) detourAttempt=undefined;
        else if(!closed.has(site.lane) && detourAttempt!==path[index+1]) {
          detourAttempt=path[index+1];
          const detour=routesFrom(unit.lane,closed)(site.lane);
          if(detour) call.path=detour;
        }
        unit.next=call.path===path ? path[index+1]:call.path[1];
      }
    } else if(unit.distance>=site.stop-.01 && unit.speed<.12) {
      unit.duty="service";
      call.work=Math.max(0,call.work)+dt;
      if(call.work>=seatedAt) seated.add(site.id);
      if(call.work>=clearAt+walkTime) {
        release();
        delay=6;
      }
    }
  }
  function help(id:number) {
    if(!call || call.site.id!==id) return "We're all clear. Thanks for stopping!";
    const fault=faults[call.site.fault];
    if(call.work>=clearAt) return fault.cleared;
    if(call.helped) return "That did it! We'll pack up and get this lane open.";
    if(call.work<walkTime) return fault.wait;
    call.helped=true;
    if(call.work>=clearAt-5) return fault.progress;
    call.work=clearAt-5;
    return fault.helped;
  }
  function share(id:number,drink:Drink) {
    if(!call || call.site.id!==id || call.drink) return;
    call.drink=drink;
    return menu[drink].name+"? Thank you. "+faults[call.site.fault].thanks;
  }
  function snapshot() {
    const seats=sites.reduce((bits,s,i)=>bits|(Number(seated.has(s.id))<<i),0);
    if(!call) return Float32Array.of(next,delay,seats);
    return Float32Array.of(next,delay,seats,sites.indexOf(call.site),call.unit.id,
      call.elapsed,call.work,Number(call.helped),call.drink ? drinks.indexOf(call.drink):-1,
      ...call.path.map(l=>lanes.indexOf(l)));
  }
  function restore(data:Float32Array) {
    if(!(data instanceof Float32Array) || data.length<3 || data.length>lanes.length+9 ||
      !Number.isInteger(data[2]) || data[2]<0 || data[2]>=2**sites.length ||
      !data.every(Number.isFinite) || !sites[data[0]] || data[1]<0 || data[1]>6) return false;
    let incoming:Call|undefined;
    if(data.length!==3) {
      const [,,,i,id,elapsed,work,helped,drink]=data;
      const unit=cars[id],site=sites[i];
      const path=Array.from(data.subarray(9),j=>lanes[j]);
      if(!site || !unit?.responder || elapsed<0 || work< -1 || work>clearAt+walkTime ||
        (drink!==-1 && !drinks[drink]) ||
        (helped!==0 && helped!==1) || path[path.length-1]!==site.lane || !path.includes(unit.lane) ||
        path.some((l,j)=>!l || (j>0 && path[j-1].to!==l.from)) ||
        (work>=0 && (unit.lane!==site.lane || Math.abs(unit.distance-site.stop)>.02))) return false;
      incoming={site,unit,path,elapsed,work,helped:!!helped,drink:drinks[drink]};
    }
    release();
    [next,delay]=data;
    seated.clear();
    sites.forEach((site,i)=>{if(data[2] & (1<<i)) seated.add(site.id);});
    call=incoming;
    if(call) call.unit.duty=call.work>=0 ? "service":"responding";
    return true;
  }
  return {step,help,share,snapshot,restore,seated,get call(){return call;}};
}
export type Roadside=ReturnType<typeof roadside>;
