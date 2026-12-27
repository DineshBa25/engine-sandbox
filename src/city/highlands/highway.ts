import { center, edge, trailStart } from "./route";
import { medianOffset, travelWidth } from "../plan";

export const highwayLane=3.66;
export const taperEnd=edge+92;
export const lineOffset=.13;
export const grooveStart=2120,grooveEnd=trailStart-110;
export const groovePitch=.3048,grooveWidth=.305,grooveOffset=.41;

// The terrain survey runs along Z. Project each cross-section onto the
// normal of the centreline so the lanes don't pinch in a bend.
export const highwaySlope=(z:number)=>(center(z+4)-center(z-4))/8;
export const normalScale=(z:number)=>1/Math.hypot(1,highwaySlope(z));
const median=medianOffset-travelWidth/2;
export function highwayEdges(z:number) {
  const t=Math.min(1,Math.max(0,(z-edge)/(taperEnd-edge)));
  const a=t*t*(3-2*t);
  const inner=median+(lineOffset-median)*a;
  return {inner,outer:inner+travelWidth+(highwayLane-travelWidth)*a};
}

// Returns the fraction of a tire's contact width crossing the milled
// shoulder. Leave the houses, turnouts and the gravel transition quiet.
export function grooveContact(x:number,z:number,halfTread:number) {
  if(z<grooveStart || z>=grooveEnd)return 0;
  const side=Math.abs(x-center(z))*normalScale(z);
  const d=Math.abs(side-(lineOffset+highwayLane+grooveOffset));
  return Math.min(1,Math.max(0,(grooveWidth/2+halfTread-d)/(2*halfTread)));
}
