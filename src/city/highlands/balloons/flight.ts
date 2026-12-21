import * as T from "three";
import {groundAt,lodge} from "../route";

export const lawn={x:-13,z:39};
export const altitude=groundAt(lodge.x,lodge.z);
export const launchPoint={x:lodge.x+lawn.x,z:lodge.z+lawn.z-2.23,height:altitude};
export const duration=122;
const field=.208;
const course=new T.CatmullRomCurve3([
  [lawn.x,field,lawn.z],[-13,11,39],[-18,23,39],[-41,36,35],[-73,43,10],[-86,53,-39],
  [-57,68,-99],[18,79,-132],[116,84,-143],[215,72,-98],[249,63,-29],
  [222,69,54],[158,71,88],[82,59,86],[21,40,65],[-10,21,42],
  [-13,10,39],[lawn.x,field,lawn.z],
].map(p=>new T.Vector3(...p)));
course.arcLengthDivisions=1024;
const length=course.getLength();
// Ease away from the pad at walking pace; cruise at constant arc speed
// over the lake. Mirror the easing to set down on exactly the same spot.
const slow=21;
function distance(t:number){
  const start=2.11,v=(length-slow*start)/(duration-slow);
  return t<slow ? start*t+.5*(v-start)*t*t/slow:.5*(start+v)*slow+(t-slow)*v;
}
export function flightAt(seconds:number){
  const t=T.MathUtils.clamp(seconds,0,duration);
  const p=course.getPointAt(t<duration*.5 ? distance(t)/length:1-distance(duration-t)/length);
  const x=lodge.x+p.x,z=lodge.z+p.z,height=altitude+p.y;
  const heading=Math.atan2(p.z,p.x-11);
  const pitch=Math.atan2(3.72-p.y,Math.hypot(p.z,p.x-11));
  return {x,z,height,heading,pitch};
}

// Each basket drifts within a different air lane on the western ridge.
// Small loops keep them moving when a camera lingers on the balcony.
const lanes=[
  [-144,36,-57,24,36],[-216,54,17,27,44],[-188,44,107,23,39],
  [-279,57,-147,41,46],[-322,58,109,38,54],[-331,66,-24,28,38],
];
export const fleetSize=lanes.length;
export function drifting(i:number,t:number){
  const [x,h,z,a,b]=lanes[i],u=t/(25+i*1.4)+i*2.21;
  return {x:x+.46*a*Math.cos(u),y:h+3.86*Math.sin(1.71*u+i),z:z+b*Math.sin(u),
    yaw:i+u*.33};
}
