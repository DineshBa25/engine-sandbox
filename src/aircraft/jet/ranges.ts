import type {Jet} from "./flight";

export const ranges=[5,10,20,40,80,160,320,640] as const;
export type RangeNM=typeof ranges[number];
export type Pilot=0|1;

// Crew presets for this short route. Once a selector is moved the pilot's
// choice survives the switch from guidance to hand flying and the approach.
export function mapRange(s:Jet,seat:Pilot){
  return s.mapRanges[seat] ?? (seat===0 && (s.gannet || s.returning) ? 40:5);
}

export function stepRange(s:Jet,seat:Pilot,delta:-1|1){
  const i=ranges.indexOf(mapRange(s,seat))+delta;
  if(i>=0 && i<ranges.length)s.mapRanges[seat]=ranges[i];
}

export const selectorAngle=(range:RangeNM)=>(ranges.indexOf(range)-3.5)*.57;
