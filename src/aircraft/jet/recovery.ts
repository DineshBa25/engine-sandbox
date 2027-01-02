import {strip} from "../flight";
import {atBay,bay} from "../gannet";
import {stoppedForTow} from "../runwayRecovery";
import {arrivalExit,taxi} from "../taxiways";
import type {Jet} from "./flight";
import {towing} from "./pushback";

export function canReturnToRunway(s:Jet,shortcut=false){
  if(s.start==="hangar" || s.height || s.gear!==1 || towing(s))return false;
  if(s.failed)return !shortcut && (s.failed==="Water contact" || (s.failed==="Terrain or obstacle" && s.grass>0));
  return !s.auto && (s.grass>0 || s.stopway) && (!shortcut || stoppedForTow(s.speed,s.throttle,s.brake,s.reverse));
}

// A pilot-requested tow, never a consequence of crossing a pavement edge.
// Align arrivals upstream of the gate taxi path. Give departures the length
// of their runway, including westbound flights home from Gannet.
export function returnToRunway(s:Jet,shortcut=false){
  if(!canReturnToRunway(s,shortcut))return false;
  const arrived=s.landingTime>=0;
  if(atBay(s)){
    const west=s.returning && !arrived;
    const u=arrived ? Math.max(90,Math.min(bay.z-s.z,bay.exit-bay.radius-90))
      : west ? bay.length-90:90;
    s.x=bay.x;s.z=bay.z-u;
    s.heading=west ? -Math.PI/2:Math.PI/2;
  }else{
    const start=strip.start-30;
    s.x=arrived ? Math.min(start,Math.max(s.x,arrivalExit.x+taxi.radius+90)):start;
    s.z=s.heading=0;
  }
  s.speed=s.ias=s.mach=s.climb=s.compression=s.windZ=s.slip=0;
  s.pitch=s.bank=s.alpha=s.steer=s.yawRate=s.rollRate=s.pitchRate=0;
  s.rudder=s.elevator=s.aileron=0;
  s.load=1;
  s.mainSpin.speed=s.mainSpin.slip=s.noseSpin.speed=s.noseSpin.slip=0;
  s.throttle=0;s.brake=true;s.pedal=1;
  s.reverse=s.spoiler=false;s.speedBrakeMode="manual";
  s.auto=s.recoveryWind=s.missed=s.flareActive=s.stalled=s.overspeed=s.warning=false;
  s.gearDown=true;s.failed="";s.grass=0;s.stopway=false;s.leg=arrived ? "Arrived":"Departure";
  s.turnBias=0;s.fd.leg=undefined;s.fd.next=0;s.fd.flyover=false;
  return true;
}
