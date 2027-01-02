import { committedToApproach, lanes, stopBar, turnSign, usesBay } from "../junctions";
import { destinations, seeded } from "../plan";
import {outside} from "../travelLanes";
import type { Motorist } from "../mobility";
import type { Drop } from "./orders";

export type BicycleState={number:number;sprint?:boolean;chosen?:boolean;drop?:Drop};
export type Rider=Motorist & {bike:BicycleState};
export const wheelRadius=.34;
export const wheelbase=1.072;
export const bicycle={length:wheelbase+2*wheelRadius,width:.69,height:1.886};
export const cycleParking={name:"Cycle the city",x:-584,z:-413.5,heading:Math.PI};
const cycleStart=lanes.find(l=>l.from.x===-630 && l.from.z===-420 && l.dx===1)!;
export const pedalAngle=(distance:number)=>-distance/(wheelRadius*2.17);

// On these streets a bicycle takes the lane. Use the motor traffic's actual
// stop lines, queues and reserved turns, rather than a parallel animation.
export function couriers(traffic:Motorist[]) {
  const random=seeded(85384);
  const riders:Rider[]=[];
  for(const lane of [cycleStart,...lanes]) {
    if(lane!==cycleStart && random()>(lane.busy ? .196:.069)) continue;
    if(lane===cycleStart && riders.length) continue;
    const distance=lane===cycleStart ? 61:23+random()*(lane.length-46);
    if(traffic.some(c=>c.lane===lane && Math.abs(c.distance-distance)<17)) continue;
    const x=lane.from.x+lane.dx*distance,z=lane.from.z+lane.dz*distance;
    if(destinations.some(d=>Math.hypot(d.x-x,d.z-z)<16)) continue;
    const exits=lane.to.exits.filter(l=>l.to!==lane.from);
    const next=lane===cycleStart ? exits.find(l=>l.dz===-1)!:exits[Math.floor(random()*exits.length)];
    const cruise=4.7+1.85*random(),number=riders.length;
    riders.push({id:traffic.length+number,bike:{number},lane,next,distance,speed:cruise,cruise,
      heading:0,x:0,z:0,odometer:0,braking:false,wait:0,admitted:false,blockedByPlayer:false,responder:false});
  }
  return riders;
}

export function choice(rider:Rider,sign:number) {
  if(rider.admitted || rider.distance>rider.lane.length-stopBar) return;
  const edge=rider.lane.to.exits.find(edge=>edge.to!==rider.lane.from && turnSign(rider.lane,edge)===sign);
  if(!edge)return;
  if(committedToApproach(rider.lane,rider.distance)){
    if(rider.lane.outer){
      if(outside(rider)!==outside(rider,edge))return;
    }else if(usesBay(rider.lane,rider.next)!==(sign<0))return;
  }
  return edge;
}

export function steer(rider:Rider,sign:number) {
  const edge=choice(rider,sign);
  if(!edge) return;
  rider.next=edge;
  rider.bike.chosen=true;
}
