import type { Point, Pose } from "../plan";

export const flagship={x:-389,z:-436};
export const room={left:-6.05,right:15.04,front:.29,back:-9,ceiling:3.65,floor:.15};
export const opening={left:10.7,right:12.9};
export const local=(x:number,z:number)=>({x:flagship.x+x,z:flagship.z+z});
export const door=local((opening.left+opening.right)/2,room.front);
export const counter=local(10,-4.48);
export const ledge={y:1.031,z:flagship.z-.079,depth:.674};
export const stools=[2.6,4.28,5.96,7.64,9.32].map(x=>local(x,-.93));
export const tables=[local(-3.44,-2.4),local(-3.44,-6.25),local(1.06,-6.25),local(1.06,-2.4)];

export function isFlagship(p:Point) {
  return p.x===flagship.x && p.z===flagship.z;
}
export function insideCafe(p:Point) {
  return p.x>flagship.x+room.left && p.x<flagship.x+room.right &&
    p.z<flagship.z+room.front && p.z>flagship.z+room.back;
}

export type Place={
  picnic?:boolean;
  basket?:Point & {y:number};
  minHorizontalFov?:number;
  eyeHeight?:number;
  race?:boolean;
  desk?:import("../highlands/desk").EstateDesk;
  pool?:import("../highlands/billiards/match").Match;
  golf?:import("../hotels/putting/round").Round;
  watch?:import("../highlands/timepieces").WatchCollection;
  remote?:import("../highlands/cinema/screening").Remote;
  name:string;stool:Point;heading:number;pitch:number;cup:Point & {y:number};
  service?:()=>{line:string;action:string;use:()=>string};
};
export type Seat=Place & {returnTo:Pose};
export function seatAt(p:Point) {
  if(!insideCafe(p) || p.z>stools[0].z) return;
  return stools.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<1.44 && Math.abs(s.x-p.x)<.84);
}

export function sit(p:Pose,place?:Place):Seat|undefined {
  if(!place){
    const stool=seatAt(p);
    if(!stool)return;
    place={stool,name:"Market Street",heading:-Math.PI/2,pitch:-.055,cup:{...ledge,x:stool.x-.208}};
  }
  const returnTo={...p};
  Object.assign(p,place.stool,{heading:place.heading,pitch:place.pitch});
  return {returnTo,...place};
}
