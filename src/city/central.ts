import { pineAvenue } from "./junctions";
import type { Point } from "./plan";
import type { Encounter } from "./sidewalks";

export const centralAvenue=-1220,birchLane=108,vistaRoad=250;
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
