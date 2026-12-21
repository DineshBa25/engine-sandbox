import type {Pose} from "../plan";
import {orchard,quay,studio,tidewater} from "./sites";

export const hotels=[
  {name:"Meridian Palace",x:-1562,z:-756,style:0,floor:73,suite:"Amber Suite",garage:orchard,
    tip:"Try the terrace at sunset."},
  {name:"Aria House",x:-1179.5,z:-660,style:3,floor:142.35,suite:"Cloud Suite",garage:quay,
    tip:"Try the putting green in the Cloud Suite garden."},
  {name:"Cassia Grand",x:-442,z:-852,style:2,floor:51.1,suite:"Rose Suite",garage:studio,
    tip:"Take a look at the private spa."},
  {name:"The Mariner",x:-104.5,z:-756,style:1,floor:80.3,suite:"Tidal Suite",garage:tidewater,
    tip:"Try the miniature regatta on the terrace."},
];
export type Hotel=typeof hotels[number];

export const arrivals=hotels.map(h=>({
  name:h.name,x:h.x,z:h.z-39,heading:-Math.PI/2,
  description:h.suite+" / "+Math.round(h.floor)+" m",tip:h.tip,
}));

export function hotelAt(x:number,z:number) {
  return hotels.find(h=>Math.abs(x-h.x)<5.2 && Math.abs(z-h.z)<42);
}

export function hotelLift(h:Hotel,side:number) {
  return side ? {x:h.x-15,z:h.z+side*21.72,height:0,heading:-side*Math.PI/2}:
    {x:h.x-9,z:h.z-8,height:h.floor,heading:Math.PI/2};
}

// Only keep walkers on the upper storey after taking the lift. The
// building's actual wall and balcony colliders bound this broad phase.
export function hotelFloor(x:number,z:number,y:number) {
  return hotels.find(h=>Math.abs(h.floor-y)<.35 && Math.abs(x-h.x+9)<27 && z>h.z-33 && z<h.z-2)?.floor;
}
export function hotelGuide(p:Pose) {
  for(const h of hotels) {
    const upper=Math.abs(p.height-h.floor)<.35;
    if(!upper && (Math.abs(p.height)>.35 || Math.abs(p.x-h.x+10)>14))continue;
    const lift=hotelLift(h,upper ? 0:Math.sign(p.z-h.z)||-1);
    const d=Math.hypot(p.x-lift.x,p.z-lift.z);
    if(d<(upper ? 37:15))return (upper ? h.suite+" / Lobby lift":"Penthouse lift")+" / "+Math.round(d)+" m";
  }
}
