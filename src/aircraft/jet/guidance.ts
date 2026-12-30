import {distanceToThreshold,pathHeight,slope} from "./ils";
import {turn,coastTurn} from "./homeCourse";
import {bay,atBay} from "../gannet";
import {crossing} from "./crossing";
import {taxiDirector,taxiLeg,type TaxiLeg} from "./taxiGuide";
import {taxiSteering,wheelbase} from "./taxi";
import {camber,dispatchFuel,emptyLoaded,flapAfter,gravity,neutralAlpha,rudderSlip,vRef,vRotate,type Jet} from "./flight";
import {clamp,rad,follow,netThrust,atmosphere} from "./engines";
import {feet,knots,strip} from "../flight";

export const flareHeight=12; // metres above the runway

export type Leg="Departure"|"Climb"|"Harbor turn"|"City"|"Base turn"|"Final"|"Flare"|"Rollout"|"Arrived"|"Go-around"|"Crossing"|"Cruise"|"Descent"|TaxiLeg;

const flarePath=-.002;
export const harborTurn=-2180,hubTurn=-4650,baseTurn=3390,turnRadius=1140; // local circuit in metres
export const circuitHeight=355; // metres above field elevation
export const circuitSpeed=84; // true m/s through the two turns

// The local circuit reaches acceleration height in a steep turn. Wait
// for roll-out before trading lift for speed. The speeds below are game
// estimates in indicated knots at dispatch mass, scaled for wing loading.
function downwind(s:Jet,mass:number,sigma:number,x:number) {
  const scale=Math.sqrt(mass/(emptyLoaded+dispatchFuel));
  const remaining=baseTurn-x;
  if(remaining>3650) {
    if(s.height*feet<1000 || Math.abs(s.bank)>15*rad || s.gear>0 || s.warning)return circuitSpeed;
    // Even on a light aircraft, accelerate past the turn speed first.
    if(s.flaps===5 && s.ias>=Math.max(166,168*scale))s.flaps=1;
    else if(s.flaps===1 && s.flapAngle===1 && s.ias>=182*scale)s.flaps=0;
    return 195*scale/(knots*Math.sqrt(sigma));
  }
  // Leave space for fan spin-down and deceleration. Wait for the
  // intermediate notch before asking for the next one.
  if(s.flaps===0 && s.ias<=191*scale)s.flaps=1;
  else if(s.flaps===1 && s.flapAngle===1 && s.ias<=180*scale)s.flaps=5;
  else if(s.flaps===5 && s.flapAngle===5 && remaining<1290 && s.ias<190)s.flaps=15;
  return circuitSpeed;
}

// The optional flare aid uses only the pitch part of the director.
function pathPitch(s:Jet,q:number,mass:number,path:number,gamma:number) {
  const targetLoad=(Math.cos(gamma)+clamp((path-gamma)*s.speed*.53/gravity,-.46,.445))/Math.cos(s.bank);
  const targetCl=targetLoad*mass*gravity/Math.max(q,1000);
  // Lead the camber change by one second on the straight to compensate
  // for elevator and airframe lag. Manual flare aid uses actual travel.
  const flap=s.leg==="City" || s.leg==="Descent" || s.leg==="Crossing" ? flapAfter(s,1):s.flapAngle;
  const incidence=clamp((targetCl-camber(flap))/5.08,-.04,.239);
  const pull=clamp((incidence-neutralAlpha-s.trim*rad+.61*(incidence-s.alpha)-.34*s.pitchRate)/.219,-1,1);
  return {pull,targetCl,incidence};
}

export function flarePull(s:Jet,q:number,mass:number,gamma:number) {
  return pathPitch(s,q,mass,flarePath,gamma).pull;
}

// A right-hand circuit crosses the harbor, then lines up on 36. The
// director drives the same throttle, yoke, gear and flaps as a human.
export type ControlDemand={
  stick:number;pull:number;brakes:number;steering?:number;rudder?:number;
  pitchTarget?:number;bankTarget?:number;
};
export function director(s:Jet,q:number,mass:number,dt:number):ControlDemand{
  if(taxiLeg(s))return taxiDirector(s,dt);
  const atm=atmosphere(s.height);
  const gamma=Math.asin(clamp(s.climb/Math.max(1,s.speed),-.95,.95));
  // Rotate the missed approach into a runway-relative frame. Both
  // circuits turn right, with extra clearance beyond the longer 09L.
  const west=s.returning && atBay(s),east=!s.returning && atBay(s);
  const x=east ? strip.start+s.z-bay.z:s.x,z=west ? s.x-bay.x:east ? bay.x-s.x:s.z;
  const axis=west ? -Math.PI/2:east ? Math.PI/2:0,heading=s.heading-axis;
  const desired=pathHeight(distanceToThreshold(s),east);
  let bank=0,speed=circuitSpeed,path=0,brakes=0,rudder=0;
  if(s.leg==="Departure" && s.height>.05)s.leg="Climb";
  // Rejoin the outbound leg after the gear is in and the aircraft has
  // enough energy to start retracting the approach flaps.
  if(s.leg==="Go-around" && s.gear===0 && s.height>90 && s.ias>157 && s.flapAngle===15){
    s.flaps=5;
    s.leg="Climb";
  }
  if(s.leg==="Climb"){
    if(west){
      if(s.z>bay.z-bay.length+2100)s.leg="Crossing";
    }else if(x<(east ? hubTurn:harborTurn))s.leg=s.gannet && !east ? "Crossing":"Harbor turn";
  }
  if(s.leg==="Descent" && (s.returning ?
    s.z> -turn && coastTurn(s.x,s.z).angle>Math.PI/2-.078:s.z-bay.z<=7000))s.leg="Final";
  if(s.leg==="Harbor turn" && heading>Math.PI-.09)s.leg="City";
  if(s.leg==="City" && x>baseTurn){
    s.leg="Base turn";
    s.turnBias=Math.abs(z)/2;
  }
  if(s.leg==="Base turn" && heading>2*Math.PI-.139)s.leg="Final";
  if(s.leg==="Final" && s.height<flareHeight)s.leg="Flare";
  if(s.leg==="Flare" && !s.height)s.leg="Rollout";
  if(s.leg==="Rollout" && s.speed<.08)s.leg="Arrived";
  const steer=(course:number)=>{
    // Resolve only the cross-track component of the wind. Use the
    // velocity vector, including sideslip, while the nose straightens.
    let error=course-s.heading;
    if(s.recoveryWind){
      const drift=s.windZ*Math.cos(course)/Math.max(1,s.speed*Math.cos(gamma));
      error+=Math.asin(clamp(drift,-.2,.2))+s.slip;
    }
    return clamp(error*2.58-s.yawRate*1.75,-.584,.584);
  };
  const track=(offset:number,course:number,direction:number)=>steer(axis+course+direction*Math.atan((z-offset)/527));
  switch(s.leg){
    case "Departure":
      s.referenceKnots=circuitSpeed*knots;
      s.throttle=1;
      return {stick:0,pull:clamp((s.ias-vRotate+3)/7)*.896,brakes:0,bankTarget:0,pitchTarget:(s.ias<60 ? -10:15)*rad};
    case "Go-around":
      // Unwind pilot trim progressively to restore elevator authority.
      s.trim+=clamp(-s.trim,-dt,dt);
      if(s.climb>1.5)s.gearDown=false;
      // Build the climb progressively as the fans spool up.
      bank=track(0,0,1);
      path=clamp((circuitHeight-s.height)*.0027,0,clamp(.09+(s.ias-vRef)*.003,.045,.14));
      break;
    case "Climb":
    case "Harbor turn":
      if(s.height>9)s.gearDown=false;
      // Capture altitude during the turn, including a small overshoot.
      path=clamp((circuitHeight-s.height)*.0027,-.022,.154);
      bank=s.leg==="Climb" ? track(0,0,1):Math.atan(s.speed**2/(gravity*turnRadius));
      break;
    case "Crossing":
    case "Cruise":
    case "Descent":
      ({bank,path,speed}=crossing(s,atm.sigma,steer));
      break;
    case "City":
      bank=track(-turnRadius*2,Math.PI,-1);
      path=clamp((circuitHeight-s.height)*.0027,-.055,.074);
      speed=downwind(s,mass,atm.sigma,x);
      break;
    case "Base turn":{
      const target=Math.max(198,circuitHeight-54*(heading-Math.PI));
      path=clamp((target-s.height-44)*.00188,-.076,.032);
      const remaining=Math.max(.14,1-Math.cos(heading));
      const r=clamp((-z+12)/remaining,s.turnBias*.76,s.turnBias*1.19);
      bank=clamp(Math.atan(s.speed**2/(gravity*r)),0,.607);
      if(heading>4.38){s.gearDown=true;s.flaps=25;speed=78;}
      break;
    }
    case "Final":
    case "Flare":
      speed=vRef/knots;
      s.gearDown=true;s.flaps=30;
      path=s.leg==="Flare" ? flarePath:-slope+clamp((desired-s.height)*.0027,-.056,.042);
      bank=track(0,Math.round(heading/(2*Math.PI))*2*Math.PI,1);
      if(s.leg==="Flare" && s.recoveryWind){
        // Feed in downwind rudder from 6 m and counter its roll with
        // the upwind aileron.
        const align=clamp((6-s.height)/3);
        rudder=clamp((s.slip-Math.sin(heading))/rudderSlip,-.45,.45)*align;
        bank-=s.slip*.41;
      }
      break;
    case "Rollout":
    case "Arrived":
      s.spoiler=true;s.reverse=s.ias>56;
      s.brake=s.leg==="Arrived";s.throttle=0;
      brakes=s.ias>50 ? .751:.654;
      if(s.recoveryWind){
        // Follow the runway with the same steering limits as the pilot.
        const look=Math.max(18,s.speed*1.9);
        const error=Math.atan2(z,look)-Math.sin(heading);
        const lock=taxiSteering(1,s.speed);
        return {stick:0,pull:-.155,brakes,steering:clamp(2*wheelbase*error/look,-lock,lock)};
      }
      return {stick:0,pull:-.155,brakes};
  }
  // Read-only cockpit reference. Convert the speed request to indicated knots.
  s.referenceKnots=speed*knots*Math.sqrt(atm.sigma);
  const {pull,targetCl,incidence}=pathPitch(s,q,mass,path,gamma);
  const stick=clamp((bank-s.bank)*2.18-s.rollRate*.65,-1,1);
  // Drag feed-forward plus a speed servo accounts for spool lag and avoids
  // waiting for a large speed loss when adding flaps or climbing away.
  const cd=.022+.017*s.gear+.00078*s.flapAngle+.000054*s.flapAngle**2+.041*targetCl**2;
  const acceleration=clamp((speed-s.speed)*.251,-1.32,s.leg==="City" ? 1.7:s.leg==="Crossing" ? .85:2.32);
  const thrust=mass*(gravity*Math.sin(path)+acceleration)+q*cd;
  const needed=(Math.sqrt(Math.max(.047,thrust/(2*netThrust(98,atm.sigma,s.mach))))*98-21)/77;
  s.throttle=s.leg==="Flare" ? 0:follow(s.throttle,clamp(needed),.366,dt);
  // The commanded attitude is the flight path plus the incidence
  // needed to correct lift. Yoke deflection also depends on trim and rates.
  return {pull,stick,brakes,rudder,bankTarget:bank,pitchTarget:gamma+incidence};
}
