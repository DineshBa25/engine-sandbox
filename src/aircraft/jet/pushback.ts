import {knots} from "../flight";
import {jetStand,taxi} from "../taxiways";
import {clamp} from "./engines";
import type {Jet} from "./flight";
import {mainStation,noseStation,onJetPavement,wheelbase} from "./taxi";

// Start with a towbar attached and steering bypassed. The tug, not the
// aircraft brakes, regulates speed until the crew calls for the brake.
type Phase="ready"|"push"|"hold"|"set"|"disconnect"|"clear";
export const standZ=jetStand.stop-noseStation;
export function tugAtStand(){
  return {phase:"ready" as Phase,distance:0,speed:0,wait:0,
    // Tow eye position in the same coordinates as the airfield.
    x:jetStand.x,z:jetStand.stop,heading:Math.PI/2,roll:0,depart:0};
}
export type Tug=ReturnType<typeof tugAtStand>;
export function towing(s:Jet){
  return !!s.tug && s.tug.phase!=="clear";
}

export function towAction(t:Tug){
  switch(t.phase){
    case "ready":return "Push back";
    case "push":return "Hold push";
    case "hold":return "Resume push";
    case "set":return "Set park";
    case "disconnect":return "Tug leaving";
  }
}
export function towCue(t:Tug){
  switch(t.phase){
    case "ready":return "J1 · Tug attached";
    case "push":return "Pushing · "+Math.ceil(total-t.distance)+" m";
    case "hold":return t.speed>.01 ? "Stopping":"Push held";
    case "set":return "Push complete";
    case "disconnect":return "Keep brakes set";
  }
}

export function commandTug(s:Jet){
  const t=s.tug;
  if(!t || s.failed)return false;
  switch(t.phase){
    case "ready":s.brake=false;t.phase="push";break;
    case "push":t.phase="hold";break;
    case "hold":t.phase="push";break;
    case "set":s.brake=true;t.phase="disconnect";break;
    default:return false;
  }
  return true;
}

// Main axle path. A cubic easing of heading with distance starts and
// finishes at zero curvature, keeping the towbar straight at both ends.
const arc=34,quarter=Math.PI/2;
const heading=(u:number)=>quarter*(1+u*u*(3-2*u));
// Project the curve on the apron to solve for the length of straight push.
function projection(){
  let z=0;
  for(let i=0;i<128;i++)z+=Math.sin(heading((i+.5)/128));
  return z*arc/128;
}
const straight=taxi.parallel-standZ-mainStation-projection();
const total=straight+arc+6;
const fraction=(distance:number)=>clamp((distance-straight)/arc);
const lead=13,turnRadius=7,turnEnd=lead+quarter*turnRadius;
function withdraw(t:Tug,dt:number){
  // Keep the tractor on the pin for two seconds after the brake is set,
  // then pull ahead, round the corner and park clear on the apron.
  t.wait+=dt;
  if(t.wait<2)return;
  const remaining=turnEnd+21-t.depart;
  t.speed=Math.min(t.speed+.64*dt,2.2,Math.sqrt(1.28*remaining));
  const d=Math.min(remaining,t.speed*dt);
  t.depart+=d;t.roll+=d;
  const angle=Math.PI-quarter*clamp((t.depart-lead)/(turnEnd-lead));
  const mid=(t.heading+angle)/2;
  t.x-=d*Math.cos(mid);
  t.z-=d*Math.sin(mid);
  t.heading=angle;
  if(d===remaining){t.speed=0;t.phase="clear";}
}

export function advanceTug(s:Jet,t:Tug,dt:number,hold:boolean){
  if(t.phase==="disconnect"){withdraw(t,dt);return;}
  if(hold && t.phase==="push")t.phase="hold";
  if(t.phase!=="push" && t.phase!=="hold")return;
  // Limit speed at the nose axle to walking pace even on the tightest
  // part of the bend. The ramp also brings the tow to a gentle halt.
  const remaining=total-t.distance;
  const target=t.phase==="hold" ? 0:Math.min(.86,Math.sqrt(.72*remaining));
  t.speed+=clamp(target-t.speed,-.36*dt,.36*dt);
  const d=Math.min(remaining,t.speed*dt);
  t.distance+=d;
  const u=fraction(t.distance);
  const angle=heading(u),yaw=angle-s.heading,mid=(s.heading+angle)/2;
  s.x+=d*Math.cos(mid)+mainStation*(Math.cos(s.heading)-Math.cos(angle));
  s.z+=d*Math.sin(mid)+mainStation*(Math.sin(s.heading)-Math.sin(angle));
  s.heading=angle;
  s.yawRate=yaw/dt;
  s.steer=-Math.atan(wheelbase*quarter*6*u*(1-u)/arc);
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
