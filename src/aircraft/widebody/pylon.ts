import {deflection,gradient} from "./wingPlan";

export const pylonHeight=(z:number)=>Math.abs(z)>20 ? 6.25:5.34;
export const rotorStation=1.08,nozzleStation=6.56;

// Tilt the entire nacelle about the wing attachment. Use the same
// centreline for the visible parts and the two acoustic sources.
export function pylonPose({y,z}:{y:number;z:number},tip:number){
  const angle=-Math.atan(gradient(z)*tip),arm=pylonHeight(z)-y;
  return {angle,y:y+deflection(z)*tip+arm*(1-Math.cos(angle)),z:z-arm*Math.sin(angle)};
}
