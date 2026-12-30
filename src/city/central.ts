import { crossingCenter, crossingDepth, pineAvenue, vistaJunction } from "./junctions";
import { halfRoad, type Point } from "./plan";
import type { Encounter } from "./sidewalks";

export const centralAvenue=vistaJunction.x,birchLane=108,vistaRoad=vistaJunction.z;
export const centralBlocks=[[birchLane,vistaRoad],[vistaRoad,pineAvenue]].map(([start,end])=>
  ({start,end,mid:(start+end)/2}));

// Face the street. A visitor reaches the seat from the sidewalk side,
// never through the backrest or from inside a passing car.
export function trailSeat(mid:number,side:number) {
  return {x:centralAvenue+side*12.32,z:mid+side*6.4};
}

export function atTrailSeat(eye:Point):Encounter|undefined {
  const dx=eye.x-centralAvenue,side=Math.sign(dx);
  if(Math.abs(dx)<10.6 || Math.abs(dx)>12.32)return;
  for(const {mid} of centralBlocks){
    const stool=trailSeat(mid,side);
    if(Math.hypot(eye.x-stool.x,eye.z-stool.z)>1.76)continue;
    const name="Central Ave";
    return {...stool,name,line:"Pine Hills greenway",action:"Sit on bench",reply:"",
      place:{stool,name,heading:side===1 ? 0:Math.PI,pitch:.035,
        cup:{x:stool.x-side*.1,z:stool.z+side*.925,y:.782}}};
  }
}

// Express the occupied crosswalk as the outbound arm it crosses. Use
// the same edge for entry and exit, irrespective of walking direction.
// A person passing along the sidewalk does not call for a yield.
export function occupiedCrossing(p:Point) {
  const dx=p.x-centralAvenue,dz=p.z-vistaRoad;
  const across=(d:number)=>Math.abs(Math.abs(d)-crossingCenter)<=crossingDepth/2;
  if(Math.abs(dx)<=halfRoad && across(dz))return vistaJunction.exits.find(e=>e.dz===Math.sign(dz));
  if(Math.abs(dz)<=halfRoad && across(dx))return vistaJunction.exits.find(e=>e.dx===Math.sign(dx));
}
