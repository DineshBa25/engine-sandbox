import {loadPreferences,savePreferences} from "../controls/analog";

export const qualityModes = ["Auto","Performance","High"] as const;
export type CityQuality = typeof qualityModes[number];
const key="sim.city-graphics.v1";
const listeners=new Set<()=>void>();

export function loadQuality():CityQuality {
  return loadPreferences<CityQuality>(key,"Auto",raw=>
    qualityModes.find(item=>item===raw.mode) ?? "Auto");
}

let selected=loadQuality();
export const cityQuality=()=>selected;
export function setCityQuality(mode:CityQuality) {
  if(mode===selected)return;
  selected=mode;
  savePreferences(key,{mode});
  listeners.forEach(update=>update());
}
export function watchQuality(update:()=>void) {
  listeners.add(update);
  return ()=>{listeners.delete(update);};
}
