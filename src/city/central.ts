import { birchJunction, crossingCenter, crossingDepth, markedJunctions, pineAvenue, vistaJunction } from "./junctions";
import { halfRoad, type Point } from "./plan";
import { walkWidth } from "./paving";
import type { Encounter } from "./sidewalks";
import { trafficExits } from "./highlands/highwayTraffic";

export const centralAvenue=vistaJunction.x,birchLane=birchJunction.z,vistaRoad=vistaJunction.z;
const north=birchJunction.exits.find(e=>e.dx===-1)!.to.x;
export const birchFront={north,south:centralAvenue,mid:(north+centralAvenue)/2,z:birchLane-halfRoad};
export const viewingPoint={x:centralAvenue-50,z:birchLane-11.49};
export const viewingRoof={x:viewingPoint.x,z:birchLane-12,length:10.94,width:3.52,top:3.182};
export const viewingSeats=[-3,3].map(d=>({...viewingPoint,x:viewingPoint.x+d}));

export function atRunwayBench(eye:Point):Encounter|undefined {
  const dz=eye.z-viewingPoint.z;
  if(dz>0 || dz< -1.8)return;
  const stool=viewingSeats.find(p=>Math.abs(eye.x-p.x)<1.2);
  if(!stool)return;
  const name="Runway Overlook";
  return {...stool,name,line:"Birch Lane · Runway 36",action:"Sit on bench",reply:"",
    place:{stool,name,picnic:true,heading:Math.PI/2,pitch:.13,
      cup:{x:stool.x+.94,z:stool.z-.02,y:.568}}};
}

export const centralBlocks=[[birchLane,vistaRoad],[vistaRoad,pineAvenue]].map(([start,end])=>
  ({start,end,mid:(start+end)/2}));

// Level pockets facing the through sidewalk, one on either side of each
// gateway. The bench and water station exchange sides across the road.
export const pocket={start:halfRoad+walkWidth,depth:3.84,width:4.48,offset:6.4};
export function trailPocket(mid:number,side:number,along:number){
  return {x:centralAvenue+side*(pocket.start+pocket.depth/2),z:mid+along*pocket.offset};
}

// Face the street. A visitor reaches the seat from the sidewalk side,
// never through the backrest or from inside a passing car.
export function trailSeat(mid:number,side:number) {
  return {x:centralAvenue+side*12.32,z:mid+side*pocket.offset};
}

export function atTrailSeat(eye:Point):Encounter|undefined {
  const dx=eye.x-centralAvenue,side=Math.sign(dx);
  if(Math.abs(dx)<10.6 || Math.abs(dx)>12.32)return;
  for(const {mid} of centralBlocks){
    const stool=trailSeat(mid,side);
    if(Math.hypot(eye.x-stool.x,eye.z-stool.z)>1.76)continue;
    const name="Central Ave";
    return {...stool,name,line:"Pine Hills greenway",action:"Sit on bench",reply:"",
      place:{stool,name,picnic:true,heading:side===1 ? 0:Math.PI,pitch:.035,
        cup:{x:stool.x-side*.1,z:stool.z+side*.925,y:.782}}};
  }
}

// Express the occupied crosswalk as the outbound arm it crosses. Use
// the same edge for entry and exit, irrespective of walking direction.
// A person passing along the sidewalk does not call for a yield.
export function occupiedCrossing(p:Point) {
  for(const node of markedJunctions){
    const x=p.x-node.x,z=p.z-node.z;
    for(const arm of trafficExits(node)){
      const along=x*arm.dx+z*arm.dz,across=x*arm.dz-z*arm.dx;
      if(Math.abs(along-crossingCenter)<=crossingDepth/2 && Math.abs(across)<=halfRoad)return arm;
    }
  }
}
