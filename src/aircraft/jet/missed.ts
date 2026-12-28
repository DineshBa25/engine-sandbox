import {bay} from "../gannet";
import {strip} from "../flight";
import {baseTurn,harborTurn,hubTurn,turnRadius} from "./guidance";
import type {Jet} from "./flight";

// Guidance uses the same right-hand circuit at both fields. The 09L
// departure leg continues beyond the longer runway before turning.
function pattern(east:boolean){
  const top=east ? hubTurn:harborTurn;
  const point=(name:string,x:number,z:number)=>east ?
    {name,x:bay.x-z,z:bay.z+x-strip.start}:{name,x,z};
  return [
    point("CLIMB",top,0),point("DWIND",top,-2*turnRadius),
    point("BASE",baseTurn,-2*turnRadius),point("FINAL",baseTurn,0),
    point(east ? "RW09L":"RW36",strip.start,0)
  ];
}
const alder=pattern(false),gannet=pattern(true);

// Keep the runway in the plan twice, once under the climb and again on
// final. Use the director's leg here, since a nearest-segment projection
// cannot distinguish those two passes over the same approach lights.
export function missedLeg(s:Jet){
  if(!s.missed || s.failed || s.landingTime>=0)return;
  const leg=s.fd.leg??s.leg;
  const index=leg==="Go-around" || leg==="Climb" ? 0:leg==="Harbor turn" ? 1:
    leg==="City" ? 2:leg==="Base turn" ? 3:4;
  const fixes=s.gannet ? gannet:alder;
  const to=fixes[index];
  return {index,fixes,to,distance:Math.hypot(s.x-to.x,s.z-to.z)};
}
