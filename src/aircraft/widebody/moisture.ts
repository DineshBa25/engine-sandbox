import {axialSpeed} from "./fan";

const unit=(v:number)=>Math.max(0,Math.min(1,v));
const saturation=(c:number)=>Math.exp(17.625*c/(243.04+c));

// Approximate the moisture content of the lower air layer from rain.
// Isentropic expansion lowers both temperature and vapour pressure.
export function relativeHumidity(kelvin:number,pressureRatio:number,rain:number){
  const ambient=.53+.33*rain;
  return ambient*pressureRatio*saturation(kelvin-273.15)/
    saturation(kelvin*pressureRatio**(2/7)-273.15);
}

// The lowest static temperature is near the throat, upstream of the
// rotor (More Components: Inlets, Mixers, and Nozzles, fig. 13.3).
// Conserve stagnation enthalpy from free stream to the fan face.
export function inletCloud(n1:number,speed:number,height:number,rain:number){
  if(rain<=.4 || height>=980)return 0;
  const axial=axialSpeed(n1);
  if(axial<=speed)return 0;
  const t=288.15-.0065*height;
  const cooling=(axial*axial-speed*speed)/(2*1005);
  const rh=relativeHumidity(t,(1-cooling/t)**3.5,rain);
  return unit((rh-1)/.62)*unit((rain-.4)/.35);
}
