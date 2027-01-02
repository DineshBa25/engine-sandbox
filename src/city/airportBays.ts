import { airportAxis, airportBay, airportCurb, halfRoad, motors, paws } from "./plan";

// Direction is the sign of the lane's X component. Taxi and visitor
// spaces share an opening but have separate pull-in and door clearances.
export const stopSpacing=14;
// Keep the approach clear until the rear axle has left the through
// lane. A Sierra's front corner sweeps wider than the navigation line.
export const entryLength=19;
export const airportStops=[motors,paws];
export const gateRank=-83;
export const stallHalf=4.25;
export const passengerWalk=airportCurb+.65;
export const bayZ=(side:number)=>airportAxis+side*airportBay;
// Keep the existing three parked cars near Terminal in the same order
// in the fleet. Move them just clear of the adjoining lamp columns.
export const terminalCars=[-65,1,107];
export const parkedX=(x:number)=>terminalCars.reduce((a,b)=>Math.abs(x-a)<Math.abs(x-b) ? a:b);

function opening(side:number,x:number,before:number,after=before){
  return {side,left:x-(side<0 ? after:before),right:x+(side<0 ? before:after)};
}
export const openings=[
  ...airportStops.flatMap(({x})=>[-1,1].map(side=>opening(side,x,entryLength,stopSpacing+9))),
  opening(-1,gateRank,9),opening(1,gateRank,9),
  ...terminalCars.map(x=>opening(-1,x,6.5)),
].sort((a,b)=>a.left-b.left);

export function recessed(x:number,side:number){
  return openings.some(r=>side===r.side && x>=r.left && x<=r.right);
}

// Cut the actual sidewalk surface and its height survey together. The
// remaining footpath continues behind the bays at the original height.
export function splitWalk(left:number,right:number,side:number,slab:(a:number,b:number,inset:number)=>void){
  for(const r of openings){
    if(side!==r.side || r.right<=left || r.left>=right)continue;
    if(r.left>left)slab(left,r.left,0);
    slab(Math.max(left,r.left),Math.min(right,r.right),airportCurb-halfRoad);
    left=Math.min(right,r.right);
  }
  if(right>left)slab(left,right,0);
}
