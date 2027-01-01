import {MathUtils} from "three";
import {trailhead} from "../orchardEntry";
import {flowerRoad} from "./lavenderLayout";

// Horizontal tangents at the gate, viewing window and level hilltop.
// The last pair of bends passes on the road side of the tree and seat.
export const trailBends=[
  [760,781,10.45],[792,815,flowerRoad+22-trailhead.z-10.45],
  [851,859,-1.19],[864,868,1.19]
];
export function trailZ(x:number){
  let z=trailhead.z;
  for(const [a,b,d] of trailBends)z+=d*MathUtils.smoothstep(x,a,b);
  return z;
}
export function trailScale(x:number){
  return Math.hypot(1,(trailZ(x+.125)-trailZ(x-.125))*4);
}
export const apiary={x:786.5,z:trailZ(786.5)+1.94};
export const hives=[[-6,0],[-4.7,0],[-3.4,0],[2.6,1.55],[3.9,1.55],[5.2,1.55],[6.5,1.55]]
  .map(([dx,dz])=>({x:apiary.x+dx,z:apiary.z-13+dz}));
export const trailLamps=[759,768,777,784,790,796,801,806,811,818,828,838,848,856]
  .map((x,i)=>({x,z:trailZ(x)+(i%2 ? 1:-1)*1.41*trailScale(x)}));
export const trailStart=trailhead.x+trailhead.run;
export const inMeadow=(x:number,z:number)=>x>trailhead.x && x<815 && Math.abs(z-trailZ(x))<5*trailScale(x);
