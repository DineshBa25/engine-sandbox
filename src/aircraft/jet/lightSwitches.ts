import type {Jet} from "./flight";
import {strip} from "../flight";
import {towing} from "./pushback";

// The two rows use the same order on the model and for keyboard focus.
export const circuits=[
  ["landL","LAND L","Left landing light"],["landR","LAND R","Right landing light"],
  ["turnL","TURN L","Left turnoff light"],["turnR","TURN R","Right turnoff light"],
  ["taxi","TAXI","Taxi light"],
  ["logo","LOGO","Logo lights"],["position","POS","Position lights"],
  ["strobe","STROBE","White strobes"],["beacon","BEACON","Red beacons"],["wing","WING","Wing inspection lights"]
] as const;
export type Circuit=typeof circuits[number][0];
export type Selection=Partial<Record<Circuit,boolean>>;

export function inhibited(s:Jet,key:Circuit){
  if(key==="taxi" && (!s.gearDown || s.gear!==1))return "Nose gear up";
  if(towing(s) && (key==="taxi" || key==="strobe" || key==="landL" || key==="landR" || key==="turnL" || key==="turnR"))
    return "Tug attached";
}

// The simulated crew handles the switches by default. Keep the landing
// lights through rollout and use the wider beams on the taxiway.
export function lightSwitches(s:Jet){
  const air=s.height>0;
  const moving=air || s.ias>36 || (!s.brake && s.throttle>.8);
  const push=s.tug?.phase==="push" || s.tug?.phase==="hold" || s.tug?.phase==="set";
  const running=s.engines.some(e=>e.enabled || e.n2>12);
  const taxi=!air && running && (!s.brake || s.speed>.1 || s.start==="runway" && s.landingTime<0 && Math.abs(s.z)<strip.halfWidth);
  const land=s.height<3048 && (moving || (s.leg==="Rollout" && s.speed>8));
  const turn=taxi || air && s.gearDown && s.height<304.8;
  const switches={
    landL:land,landR:land,turnL:turn,turnR:turn,taxi,
    beacon:running || push,position:true,strobe:moving || s.leg==="Line up",
    logo:true,wing:true,...s.lights
  };
  // Apply the same locks to the automatic crew and to manual selections.
  for(const [key] of circuits)if(inhibited(s,key))switches[key]=false;
  return switches;
}
