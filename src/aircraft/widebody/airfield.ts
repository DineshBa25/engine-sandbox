import {strip} from "../flight";
import {grassAt} from "../gannet";
import {paved} from "../taxiways";

// The A380 gear geometry uses metres east and south even on a northbound
// runway. Project each wheel separately onto the shared pavement plan.
export function softSurface(alder:boolean,u:number,v:number){
  return alder ? !paved(v,-u,0):grassAt(u,v);
}

export function alderEdge(u:number,v:number){
  return Math.max(Math.abs(u)-strip.halfWidth,v-strip.start,strip.end-v);
}
