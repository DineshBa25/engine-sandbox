import type { Point, Pose } from "../plan";
import { bodies, type RoadModel } from "./specs";

// The player pose is at the rig origin. In particular, most of the crew
// cab pickup is behind it. Positive local X runs toward the tailgate.
export function contactShape(model:RoadModel) {
  if(model==="sierra")return {samples:[-1,1,2.65],radius:1.2,waterRadius:1.1};
  if(model==="integra")return {samples:[-1.45,0,1.45],radius:1.2,waterRadius:1.1};
  const {length,width}=bodies[model];
  const end=(length-width)/2;
  return {samples:[-end,0,end],radius:width/2,waterRadius:width/2};
}

const shapes=new Map<RoadModel,ReturnType<typeof contactShape>>();
export type RoadUser=Point & {footprint?:{c:number;s:number;front:number;rear:number;radius:number}};

export function driverBody(p:Pick<Pose,"x"|"z"|"heading">,model?:RoadModel):RoadUser {
  if(!model)return p;
  let shape=shapes.get(model);
  if(!shape) shapes.set(model,shape=contactShape(model));
  const {samples,radius}=shape;
  return {x:p.x,z:p.z,footprint:{c:Math.cos(p.heading),s:Math.sin(p.heading),front:samples[0],rear:samples[2],radius}};
}
