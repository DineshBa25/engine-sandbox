import {atBay,bay,serviceBay} from "../gannet";
import {knots} from "../flight";
import {jetStand,taxi,tugBay} from "../taxiways";
import {clamp} from "./engines";
import type {Jet} from "./flight";
import {approachTug,frontAxle,rearAxle} from "./tugApproach";
import {atGate,mainStation,noseStation,onJetPavement,standPosition,wheelbase} from "./taxi";

// Start with a towbar attached and steering bypassed. The tug, not the
// aircraft brakes, regulates speed until the crew calls for the brake.
type Phase="wait"|"approach"|"check"|"couple"|"secure"|"ready"|"push"|"hold"|"set"|"disconnect"|"clear";
export const standZ=jetStand.stop-noseStation;
export function tugAtStand(b2=false){
  return {b2,phase:"ready" as Phase,distance:0,speed:0,wait:0,
    progress:0,steer:0,initial:b2 ? Math.PI:quarter,straight:0,lead:0,
    // Tow eye position in the same coordinates as the airfield.
    x:b2 ? bay.x+bay.stop:jetStand.x,z:b2 ? bay.z-bay.gate:jetStand.stop,heading:b2 ? Math.PI:quarter,roll:0,depart:0};
}
export type Tug=ReturnType<typeof tugAtStand>;
export function towing(s:Jet){
  return !!s.tug && s.tug.phase!=="clear";
}

export function canCallTug(s:Jet){
  return !s.auto && !s.failed && !towing(s) && (!!standPosition(s)?.parked || atGate(s)) && !s.speed &&
    !s.throttle && !s.reverse && !s.spoiler && s.engines.every(e=>!e.enabled);
}

export function callTug(s:Jet){
  if(!canCallTug(s))return false;
  const t=tugAtStand(atBay(s));
  const park=t.b2 ? serviceBay:tugBay;
  t.phase="wait";
  t.x=park.x;t.z=park.z;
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
  const stand=t.b2 ? "B2":"J1";
  switch(t.phase){
    case "wait":case "approach":case "check":case "couple":case "secure":return stand+" · Keep Park set";
    case "ready":return stand+" · Tug attached";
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
      // Express the push in a local apron frame. B2 mirrors the turn
      // and faces south, with the parallel taxiway 103 m behind the bar.
      t.initial=localHeading(s.heading,t.b2);
      t.straight=((t.b2 ? s.x-bay.x-bay.parallel:taxi.parallel-s.z)-projection(t.initial))/Math.sin(t.initial)-mainStation;
      // A route loaded on the J1 apron survives tug release.
      s.returning=t.b2;
      if(t.b2)s.gannet=false;
      s.missed=false;s.landingTime=-20;s.touchdown=0;s.leg="Departure";
      s.cart.out=false;
      s.brake=false;t.phase="push";
      break;
    case "push":t.phase="hold";break;
    case "hold":t.phase="push";break;
    case "set":
      s.brake=true;t.phase="disconnect";t.depart=0;t.wait=0;
      t.lead=(t.b2 ? t.z-serviceBay.z:tugBay.x-t.x)-rearAxle-turnRadius;
      break;
    default:return false;
  }
  return true;
}

// Main axle path. A cubic easing of heading with distance starts and
// finishes at zero curvature, keeping the towbar straight at both ends.
const arc=34,quarter=Math.PI/2;
function localHeading(a:number,b2:boolean){
  const angle=b2 ? 3*quarter-a:a;
  return Math.atan2(Math.sin(angle),Math.cos(angle));
}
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
  const depth=t.b2 ? serviceBay.x-bay.x-bay.parallel:taxi.parallel-tugBay.z;
  const remaining=turnEnd+depth-turnRadius+rearAxle-t.depart;
  t.speed=Math.min(t.speed+.64*dt,2.52,Math.sqrt(1.28*remaining));
  const d=Math.min(remaining,t.speed*dt);
  t.depart+=d;t.roll+=d;
  const angle=clamp((t.depart-t.lead)/turnRadius,0,quarter);
  t.steer=t.depart>t.lead && t.depart<turnEnd ? -Math.atan((frontAxle-rearAxle)/turnRadius):0;
  const along=turnRadius*(Math.sin(angle)-1)+Math.min(0,t.depart-t.lead)+rearAxle*Math.cos(Math.PI-angle);
  const toward=turnRadius*(1-Math.cos(angle))+Math.max(0,t.depart-turnEnd)-rearAxle*Math.sin(angle);
  if(t.b2){
    t.heading=quarter+angle;t.steer=-t.steer;
    t.x=bay.x+bay.parallel+toward;
    t.z=serviceBay.z-along;
  }else{
    t.heading=Math.PI-angle;
    t.x=tugBay.x+along;
    t.z=taxi.parallel-toward;
  }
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
  // A push request stows the galley cart before the tug starts moving.
  if(s.cart.progress>0)return;
  // Limit speed at the nose axle to walking pace even on the tightest
  // part of the bend. The ramp also brings the tow to a gentle halt.
  const remaining=t.straight+arc+6-t.distance;
  const target=t.phase==="hold" ? 0:Math.min(.86,Math.sqrt(.72*remaining));
  t.speed+=clamp(target-t.speed,-.36*dt,.36*dt);
  const d=Math.min(remaining,t.speed*dt);
  t.distance+=d;
  const u=clamp((t.distance-t.straight)/arc);
  const local=heading(t.initial,u);
  const angle=t.b2 ? 3*quarter-local:local;
  const yaw=Math.atan2(Math.sin(angle-s.heading),Math.cos(angle-s.heading)),mid=angle-yaw/2;
  s.x+=d*Math.cos(mid)+mainStation*(Math.cos(s.heading)-Math.cos(angle));
  s.z+=d*Math.sin(mid)+mainStation*(Math.sin(s.heading)-Math.sin(angle));
  s.heading=angle;
  s.yawRate=yaw/dt;
  s.steer=(t.b2 ? 1:-1)*Math.atan(wheelbase*(Math.PI-t.initial)*6*u*(1-u)/arc);
  const noseDistance=Math.hypot(d,wheelbase*yaw);
  s.groundRoll-=d;s.groundYaw+=yaw;s.noseRoll-=noseDistance;
  t.roll-=noseDistance;
  t.x=s.x+noseStation*Math.cos(angle);
  t.z=s.z+noseStation*Math.sin(angle);
  t.heading=angle+s.steer;
  if(d===remaining){t.phase="set";t.speed=0;}
  s.speed=t.speed;
  s.mainSpin.speed=s.speed;
  s.noseSpin.speed=s.speed ? noseDistance/dt:0;
  s.ias=s.speed*knots;
  if(!onJetPavement(s,true))s.failed="Taxiway excursion";
}
