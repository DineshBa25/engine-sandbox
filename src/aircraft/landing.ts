import {degrees,feet,mixtureCutoff,onStopway,overRunway,runwayTrack,strip,type Flight} from "./flight";
import {stopwayCue} from "./runwayRecovery";

const hardLandingRate=360;

export function touchdownReport(s:Flight) {
  const hard=s.touchdown>hardLandingRate;
  const label=s.landedOffRunway ? (hard ? "Hard · Off runway":"Off runway") : (hard ? "Hard landing":"Touchdown");
  return label+" · "+Math.round(s.touchdown)+" fpm";
}

// A normal short final begins outside the threshold and crosses at about
// 50 ft. Only offer the final flare over the runway, heading toward 36.
export function practiceCall(s:Flight) {
  if(!s.landingPractice || !s.height || s.throttle>=75)return;
  const height=s.height*feet;
  // At 65 kt a ten-degree track error carries the Skyhawk sideways
  // about as fast as a five-degree error at the 738's approach speed.
  const error=Math.abs(runwayTrack(s,s.speed))*degrees;
  const wrongWay=error>=90;
  const wide=height<=50 && (Math.abs(s.z)>=strip.halfWidth || error>=10);
  if(wrongWay || wide || s.x<=strip.end || (height<=10 && !overRunway(s)))
    return "missed";
  return height<=10 ? "flare":"approach";
}

export function landingWarning(s:Flight) {
  if(!s.height && (s.touchdown>hardLandingRate || s.landedOffRunway) && s.elapsed-s.landingTime<6)
    return touchdownReport(s);
  if(!s.height && onStopway(s.x,s.z))return stopwayCue(s.speed);
  if(practiceCall(s)==="missed" && s.ignition && s.fuel>0 && s.mixture>mixtureCutoff)
    return "Go around";
}
