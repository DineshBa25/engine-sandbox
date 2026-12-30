import {feet,runwayTrack,strip} from "../flight";
import {atBay,bay,bayGlidePoint} from "../gannet";
import {frontCourse,slope} from "../ils";
import {rad} from "./engines";
import type {Jet} from "./flight";

// Distances in runway coordinates, measured from the landing threshold.
// The radio model and director use the same wheel-height reference.
export {slope};
// At Port Alder, projecting the pilot eye rather than the wheels
// adds about 108 m on a settled final. Leave room for the flare.
export const aimPoint=(east:boolean)=>east ? bayGlidePoint:217;
export const pathHeight=(distance:number,east:boolean)=>(distance+aimPoint(east))*Math.tan(slope);
export const distanceToThreshold=(s:Jet)=>atBay(s) ? s.z-bay.z:s.x-strip.start;
const nm=1852;
const portLength=strip.start-strip.end;

// A front-course receiver tuned to the destination. One unit is full
// scale (two dots). Positive deflections mean fly right or fly up.
export function receiveApproach(s:Jet){
  const signal=landingSignal(s);
  return signal && signal.d>=0 ? signal:undefined;
}

// Keep the localizer available to the primary display over the runway.
// The approach needles and glide path end at the threshold as before.
export function landingSignal(s:Jet){
  if(s.height<=0 || s.failed || s.landingTime>=0 || s.leg==="Go-around")return;
  const east=atBay(s);
  if(s.returning ? east:s.gannet && !east)return;
  const d=distanceToThreshold(s);
  const length=east ? bay.length:portLength;
  const offset=east ? bay.x-s.x:s.z;
  const speed=Math.sqrt(Math.max(0,s.speed*s.speed-s.climb*s.climb));
  if(speed<1)return;
  const inbound=Math.cos(runwayTrack(s,speed)-(east ? Math.PI/2:0));
  return frontCourse(east ? "09L":"36",length,aimPoint(east),d,offset,s.height,inbound);
}

// Takeover can leave the director on Descent, City or Base turn. Arm
// the existing landing cues once established, before short final. Keep
// them armed through any subsequent drift so missed approaches still warn.
export function establishedManually(s:Jet){
  if(s.auto || s.leg==="Final" || s.leg==="Flare" || s.climb>=0 || s.height*feet<100 ||
    !s.gearDown || s.gear<1 || s.flapAngle<25 || s.ias<120 || s.ias>165)return false;
  const signal=receiveApproach(s);
  return !!signal && signal.d<=4*nm && signal.inbound>=Math.cos(6*rad) &&
    Math.abs(signal.loc)<=.5 && signal.glide!==undefined && Math.abs(signal.glide)<=1;
}
