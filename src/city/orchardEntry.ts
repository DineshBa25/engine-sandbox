import {orchardJunction,stopBar} from "./junctions";
import {halfRoad} from "./plan";
import type {Encounter} from "./sidewalks";

// Station and half-width in metres. Keep the full width through the
// pedestrian ramps, then narrow to the two gravel tracks. Both meshes
// use the exact same vertices along the edge of the sealed approach.
export const orchardApron=[
  [halfRoad,halfRoad],[halfRoad+1,halfRoad],[11.4,halfRoad],
  [stopBar,6.5],[14,5.19],[15.5,4.36],[17,3.92],[18.5,3.75],[20,3.7]
].map(([u,r])=>({x:orchardJunction.x+u,r}));
export const gravelStart=orchardApron[orchardApron.length-1].x;

// The west landing continues through the fence. Station zero on the
// trail is the edge of the level concrete beside the bench.
export const trailhead={x:orchardJunction.x+14.48,z:orchardJunction.z+17,
  run:3.24,width:2.26,fence:755.74,opening:3.08};
export const fenceReturns=[
  [-1180.78,-1160.92,6],
  [-1139.08,trailhead.z-trailhead.opening/2,2],
  [trailhead.z+trailhead.opening/2,-1119.22,4]
];

export const orchardSeats=[-1,1].map(side=>({
  x:orchardJunction.x+13.24,z:orchardJunction.z+side*13.65,side
}));

export function atOrchardSeat(p:{x:number;z:number}):Encounter|undefined{
  const seat=orchardSeats.find(s=>p.x<=s.x && p.x>s.x-1.68 && Math.abs(p.z-s.z)<1.15);
  if(!seat)return;
  const {x,z}=seat,name="Orchard Walk";
  return {x,z,name,line:"Southport Road",action:"Sit on bench",reply:"",
    place:{name,stool:{x,z},picnic:true,heading:0,pitch:.035,cup:{x:x-.1,z:z+.925,y:.782}}};
}
