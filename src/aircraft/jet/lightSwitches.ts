import type {Jet} from "./flight";
import {towing} from "./pushback";

// The simulated crew handles the switches by default. Keep the landing
// lights through rollout and use the wider beams on the taxiway.
export function lightSwitches(s:Jet){
  const air=s.height>0;
  const moving=air || s.ias>36 || (!s.brake && s.throttle>.8);
  const tug=towing(s);
  const push=s.tug?.phase==="push" || s.tug?.phase==="hold" || s.tug?.phase==="set";
  const running=s.engines.some(e=>e.enabled || e.n2>12);
  const taxi=!air && running && (!s.brake || s.speed>.1 || s.start==="runway" && s.landingTime<0 && Math.abs(s.z)<16);
  const land=!tug && s.height<3048 && (moving || (s.leg==="Rollout" && s.speed>8));
  const turn=!tug && (taxi || air && s.gearDown && s.height<304.8);
  return {
    landL:land,landR:land,turnL:turn,turnR:turn,taxi:taxi && !tug,
    beacon:running || push,position:true,strobe:!tug && (moving || s.leg==="Line up"),
    logo:true,wing:true
  };
}
