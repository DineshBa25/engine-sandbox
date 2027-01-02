import {bay} from "./gannet";

export function stopwayCue(speed:number){
  return speed>.1 ? "Stopway · Brake":"Stopway · Stopped";
}

// Bearing to the nearest point on the finite centreline, measured from
// the aircraft nose even in rear-facing views. Heading clockwise from north.
export function runwayBearing(east:number,south:number,heading:number){
  if(Math.abs(east)+Math.abs(south)<1)return "Grass · Runway edge";
  const sn=Math.sin(heading),cs=Math.cos(heading);
  const ahead=east*sn-south*cs,right=east*cs+south*sn;
  if(Math.abs(right)<Math.abs(ahead)*.414)return ahead>0 ? "Grass · Runway ahead":"Grass · Runway behind";
  return right>0 ? "Grass · Runway right":"Grass · Runway left";
}

export function bayGrassCue(u:number,v:number,heading:number){
  return runwayBearing(Math.min(bay.length,Math.max(0,u))-u,(v<bay.separation/2 ? 0:bay.separation)-v,heading);
}

export function stoppedForTow(speed:number,throttle:number,park:boolean,reverse:boolean){
  return !speed && !park && !reverse && throttle<.05;
}
