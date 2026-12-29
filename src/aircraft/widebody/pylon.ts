import {WingBend} from "./wingPlan";

export const pylonHeight=(z:number)=>Math.abs(z)>20 ? 6.25:5.34;
export const rotorStation=1.08,nozzleStation=6.56;

// Tilt the entire nacelle about the wing attachment. Use the same
// centreline for the visible parts and the two acoustic sources.
const mounts=new Map<number,WingBend>();
export function pylonFrame(z:number,tip:number){
  let mount=mounts.get(z);
  if(!mount)mounts.set(z,mount=new WingBend(z));
  return mount.set(tip);
}
export function pylonPose({x,y,z}:{x:number;y:number;z:number},tip:number){
  const mount=pylonFrame(z,tip);
  return {...mount.point(x,y),angle:-Math.asin(mount.sin),twist:Math.asin(mount.twistSin)};
}
