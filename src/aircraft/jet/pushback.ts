import {knots} from "../flight";
import {jetStand,taxi,tugBay} from "../taxiways";
import {clamp} from "./engines";
import type {Jet} from "./flight";
import {approachTug,frontAxle,rearAxle} from "./tugApproach";
import {mainStation,noseStation,onJetPavement,standPosition,wheelbase} from "./taxi";

// Start with a towbar attached and steering bypassed. The tug, not the
// aircraft brakes, regulates speed until the crew calls for the brake.
type Phase="wait"|"approach"|"check"|"couple"|"secure"|"ready"|"push"|"hold"|"set"|"disconnect"|"clear";
export const standZ=jetStand.stop-noseStation;
export function tugAtStand(){
  return {phase:"ready" as Phase,distance:0,speed:0,wait:0,
    progress:0,steer:0,initial:quarter,straight:0,lead:0,
    // Tow eye position in the same coordinates as the airfield.
    x:jetStand.x,z:jetStand.stop,heading:Math.PI/2,roll:0,depart:0};
}
export type Tug=ReturnType<typeof tugAtStand>;
export function towing(s:Jet){
  return !!s.tug && s.tug.phase!=="clear";
}

export function canCallTug(s:Jet){
  return !s.auto && !s.failed && !towing(s) && !!standPosition(s)?.parked && !s.speed &&
    !s.throttle && !s.reverse && !s.spoiler && s.engines.every(e=>!e.enabled);
}

export function callTug(s:Jet){
  if(!canCallTug(s))return false;
  const t=tugAtStand();
  t.phase="wait";
  t.x=tugBay.x;t.z=tugBay.z;
  t.roll=s.tug?.roll??0;
  s.tug=t;
  return true;
}

export function tugInbound(t:Tug){
  return t.phase==="wait" || t.phase==="approach" || t.phase==="check" || t.phase==="couple" || t.phase==="secure";
}

export function tugBusy(t:Tug){
  return t.phase==="disconnect" || tugInbound(t);
}

export function towAction(t:Tug){
  switch(t.phase){
    case "wait":return "Fans slowing";
    case "approach":return "Tug inbound";
    case "check":return "Brake check";
    case "couple":return "Connecting";
    case "secure":return "Securing pin";
    case "ready":return "Push back";
    case "push":return "Hold push";
    case "hold":return "Resume push";
    case "set":return "Set park";
    case "disconnect":return "Tug leaving";
  }
}
export function towCue(t:Tug){
  switch(t.phase){
    case "wait":case "approach":case "check":case "couple":case "secure":return "J1 · Keep Park set";
    case "ready":return "J1 · Tug attached";
    case "push":return "Pushing · "+Math.ceil(t.straight+arc+6-t.distance)+" m";
    case "hold":return t.speed>.01 ? "Stopping":"Push held";
    case "set":return "Push complete";
    case "disconnect":return "Keep brakes set";
  }
}

export function commandTug(s:Jet){
  const t=s.tug;
  if(!t || s.failed)return false;
  switch(t.phase){
    case "ready":
      // Derive a fresh tow from the parked pose. Retire only the previous
      // landing state. Keep fuel, engine temperatures, clock and wheel travel.
      t.initial=Math.atan2(Math.sin(s.heading),Math.cos(s.heading));
      t.straight=(taxi.parallel-s.z-mainStation*Math.sin(t.initial)-projection(t.initial))/Math.sin(t.initial);
      s.landingTime=-20;s.touchdown=0;s.leg="Departure";
      s.brake=false;t.phase="push";
      break;
    case "push":t.phase="hold";break;
    case "hold":t.phase="push";break;
    case "set":
      s.brake=true;t.phase="disconnect";t.depart=0;t.wait=0;
      t.lead=tugBay.x-t.x-rearAxle-turnRadius;
      break;
    default:return false;
  }
  return true;
}

// Main axle path. A cubic easing of heading with distance starts and
// finishes at zero curvature, keeping the towbar straight at both ends.
const arc=34,quarter=Math.PI/2;
const heading=(initial:number,u:number)=>initial+(Math.PI-initial)*u*u*(3-2*u);
// Project the curve on the apron to solve for the length of straight push.
function projection(initial:number){
  let z=0;
  for(let i=0;i<128;i++)z+=Math.sin(heading(initial,(i+.5)/128));
  return z*arc/128;
}
const turnRadius=7,turnLength=quarter*turnRadius;
function withdraw(t:Tug,dt:number){
  // Pull ahead from the actual release point, round the corner and
  // stop in the same equipment bay after each trip.
  t.wait+=dt;
  if(t.wait<2)return;
  // Follow the rear axle and project the tow eye behind it.
  const turnEnd=t.lead+turnLength;
  const remaining=turnEnd+taxi.parallel-turnRadius-tugBay.z+rearAxle-t.depart;
  t.speed=Math.min(t.speed+.64*dt,2.52,Math.sqrt(1.28*remaining));
  const d=Math.min(remaining,t.speed*dt);
  t.depart+=d;t.roll+=d;
  const angle=clamp((t.depart-t.lead)/turnRadius,0,quarter);
  t.steer=t.depart>t.lead && t.depart<turnEnd ? -Math.atan((frontAxle-rearAxle)/turnRadius):0;
  t.heading=Math.PI-angle;
  t.x=tugBay.x-turnRadius+Math.min(0,t.depart-t.lead)+turnRadius*Math.sin(angle)+rearAxle*Math.cos(t.heading);
  t.z=taxi.parallel-turnRadius*(1-Math.cos(angle))-Math.max(0,t.depart-turnEnd)+rearAxle*Math.sin(t.heading);
  if(d===remaining){t.speed=0;t.phase="clear";}
}

export function advanceTug(s:Jet,t:Tug,dt:number,hold:boolean){
  if(t.phase==="disconnect"){withdraw(t,dt);return;}
  if(tugInbound(t)){
    s.steer*=Math.exp(-dt/.24);
    approachTug(s,t,dt);
    return;
  }
  if(hold && t.phase==="push")t.phase="hold";
  if(t.phase!=="push" && t.phase!=="hold")return;
  // Limit speed at the nose axle to walking pace even on the tightest
  // part of the bend. The ramp also brings the tow to a gentle halt.
  const remaining=t.straight+arc+6-t.distance;
  const target=t.phase==="hold" ? 0:Math.min(.86,Math.sqrt(.72*remaining));
  t.speed+=clamp(target-t.speed,-.36*dt,.36*dt);
  const d=Math.min(remaining,t.speed*dt);
  t.distance+=d;
  const u=clamp((t.distance-t.straight)/arc);
  const angle=heading(t.initial,u);
  const yaw=Math.atan2(Math.sin(angle-s.heading),Math.cos(angle-s.heading)),mid=angle-yaw/2;
  s.x+=d*Math.cos(mid)+mainStation*(Math.cos(s.heading)-Math.cos(angle));
  s.z+=d*Math.sin(mid)+mainStation*(Math.sin(s.heading)-Math.sin(angle));
  s.heading=angle;
  s.yawRate=yaw/dt;
  s.steer=-Math.atan(wheelbase*(Math.PI-t.initial)*6*u*(1-u)/arc);
  const noseDistance=Math.hypot(d,wheelbase*yaw);
  s.groundRoll-=d;s.groundYaw+=yaw;s.noseRoll-=noseDistance;
  t.roll-=noseDistance;
  t.x=s.x+noseStation*Math.cos(angle);
  t.z=s.z+noseStation*Math.sin(angle);
  t.heading=angle+s.steer;
  if(d===remaining){t.phase="set";t.speed=0;}
  s.speed=t.speed;
  s.ias=s.speed*knots;
  if(!onJetPavement(s,true))s.failed="Taxiway excursion";
}
