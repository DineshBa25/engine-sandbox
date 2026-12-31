import { center, edge, groundAt, trailHalfWidth, trailStart } from "./route";
import type {Pose} from "../plan";
import { medianOffset, travelWidth } from "../plan";

export const highwayLane=3.66;
export const taperEnd=edge+92;
export const lineOffset=.13;
export const grooveStart=2120,grooveEnd=trailStart-110;
export const groovePitch=.3048,grooveWidth=.305,grooveOffset=.41;
// Flare around the painted island on the last level apron. Forest Road 8
// continues through the opening beyond the turnaround.
export const passTurn={start:trailStart-92,z:trailStart-36,radius:6.4};
// Parallel bay clear of both the turning circle and the taper to gravel.
export const passBay={z:trailStart-9,offset:8.12,halfWidth:1.58,halfLength:4.4};
const postX=center(passBay.z)-13.36,postZ=passBay.z+3;
export const guidePanel={postX,x:postX+.083,z:postZ,height:groundAt(postX,postZ),width:2.518};

// A narrow phone can crop both ends of the map. Ease the walk lens
// open in front of the board, returning it as the reader looks away.
export function guideLens(p:Pose,aspect:number){
  const distance=p.x-guidePanel.x;
  if(aspect>=1.39 || distance<=0 || distance>=3.75 || Math.abs(p.height-guidePanel.height)>.22)return 72;
  const smooth=(v:number)=>{
    const t=Math.max(0,Math.min(1,v));
    return t*t*(3-2*t);
  };
  const facing=smooth((Math.cos(p.heading)-.7)/.278);
  const near=smooth((3.75-distance)/1.05)*smooth((1.94-Math.abs(p.z-guidePanel.z))/1.68);
  const fit=2*Math.atan(.58*guidePanel.width/(aspect*distance))*180/Math.PI;
  return 72+(Math.min(132,Math.max(72,fit))-72)*near*facing;
}
export const passMedian=passTurn.radius-highwayLane/2;
export const speedChange=1371;

// The terrain survey runs along Z. Project each cross-section onto the
// normal of the centreline so the lanes don't pinch in a bend.
export const highwaySlope=(z:number)=>(center(z+4)-center(z-4))/8;
export const normalScale=(z:number)=>1/Math.hypot(1,highwaySlope(z));
const median=medianOffset-travelWidth/2;
export function highwayEdges(z:number) {
  const t=Math.min(1,Math.max(0,(z-edge)/(taperEnd-edge)));
  const a=t*t*(3-2*t);
  const turn=Math.min(1,Math.max(0,(z-passTurn.start)/(passTurn.z-passTurn.start)));
  const inner=median+(lineOffset-median)*a+(passMedian-lineOffset)*turn*turn*(3-2*turn);
  const outer=inner+travelWidth+(highwayLane-travelWidth)*a;
  if(z<=passTurn.z)return {inner,outer};
  // Beyond the nose of the island these are the through-lane guides.
  // The gap between the two paths stays open for returning vehicles.
  const end=Math.min(1,(z-passTurn.z)/(trailStart-passTurn.z));
  const mix=end*end*(3-2*end);
  return {inner:inner*(1-mix),outer:outer+(trailHalfWidth-outer)*mix};
}

export function highwayOffset(z:number) {
  const {inner,outer}=highwayEdges(z);
  return (inner+outer)*.5/normalScale(z);
}

// Returns the fraction of a tire's contact width crossing the milled
// shoulder. Leave the houses, turnouts and the gravel transition quiet.
export function grooveContact(x:number,z:number,halfTread:number) {
  if(z<grooveStart || z>=grooveEnd)return 0;
  const side=Math.abs(x-center(z))*normalScale(z);
  const d=Math.abs(side-(lineOffset+highwayLane+grooveOffset));
  return Math.min(1,Math.max(0,(grooveWidth/2+halfTread-d)/(2*halfTread)));
}
