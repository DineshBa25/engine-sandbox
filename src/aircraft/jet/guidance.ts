import {camber,gravity,vRef,vRotate,type Jet} from "./flight";
import {clamp,rad,follow,netThrust,atmosphere} from "./engines";
import {knots} from "../flight";

export const flareHeight=12; // metres above the runway

export type Leg="Departure"|"Climb"|"Harbor turn"|"City"|"Base turn"|"Final"|"Flare"|"Rollout"|"Arrived";

const flarePath=-.002;

// The optional flare aid uses only the pitch part of the director.
function pathPitch(s:Jet,q:number,mass:number,path:number,gamma:number) {
  const targetLoad=(Math.cos(gamma)+clamp((path-gamma)*s.speed*.53/gravity,-.46,.445))/Math.cos(s.bank);
  const targetCl=targetLoad*mass*gravity/Math.max(q,1000);
  const incidence=clamp((targetCl-camber(s.flapAngle))/5.08,-.04,.239);
  const pull=clamp((incidence-.082-s.trim*rad+.61*(incidence-s.alpha)-.34*s.pitchRate)/.219,-1,1);
  return {pull,targetCl};
}

export function flarePull(s:Jet,q:number,mass:number,gamma:number) {
  return pathPitch(s,q,mass,flarePath,gamma).pull;
}

// A right-hand circuit crosses the harbor, then lines up on 36. The
// director drives the same throttle, yoke, gear and flaps as a human.
export function director(s:Jet,q:number,mass:number,dt:number){
  const atm=atmosphere(s.height);
  const gamma=Math.asin(clamp(s.climb/Math.max(1,s.speed),-.95,.95));
  const desired=(s.x+233)*Math.tan(3*rad);
  let bank=0,speed=84,path=0,brakes=0;
  if(s.leg==="Departure" && s.height>.05)s.leg="Climb";
  if(s.leg==="Climb" && s.x< -2180)s.leg="Harbor turn";
  if(s.leg==="Harbor turn" && s.heading>Math.PI-.09)s.leg="City";
  if(s.leg==="City" && s.x>3390){
    s.leg="Base turn";
    s.turnBias=Math.abs(s.z)/2;
  }
  if(s.leg==="Base turn" && s.heading>2*Math.PI-.139)s.leg="Final";
  if(s.leg==="Final" && s.height<flareHeight)s.leg="Flare";
  if(s.leg==="Flare" && !s.height)s.leg="Rollout";
  if(s.leg==="Rollout" && s.speed<.08)s.leg="Arrived";
  const steer=(heading:number)=>clamp((heading-s.heading)*2.58-s.yawRate*1.75,-.584,.584);
  const track=(z:number,heading:number,direction:number)=>steer(heading+direction*Math.atan((s.z-z)/527));
  const radius=1140;
  switch(s.leg){
    case "Departure":
      s.throttle=1;
      return {stick:0,pull:clamp((s.ias-vRotate+3)/7)*.896,brakes:0};
    case "Climb":
    case "Harbor turn":
      if(s.height>9)s.gearDown=false;
      path=clamp((355-s.height)*.0027,0,.154);
      bank=s.leg==="Climb" ? track(0,0,1):Math.atan(s.speed**2/(gravity*radius));
      break;
    case "City":
      bank=track(-radius*2,Math.PI,-1);
      path=clamp((355-s.height)*.0027,-.055,.074);
      if(s.x>2100)s.flaps=15;
      break;
    case "Base turn":{
      const target=Math.max(198,355-54*(s.heading-Math.PI));
      path=clamp((target-s.height-44)*.00188,-.076,.032);
      const remaining=Math.max(.14,1-Math.cos(s.heading));
      const r=clamp((-s.z+12)/remaining,s.turnBias*.76,s.turnBias*1.19);
      bank=clamp(Math.atan(s.speed**2/(gravity*r)),0,.607);
      if(s.heading>4.38){s.gearDown=true;s.flaps=25;speed=78;}
      break;
    }
    case "Final":
    case "Flare":
      speed=vRef/knots;
      s.gearDown=true;s.flaps=30;
      path=s.leg==="Flare" ? flarePath:-3*rad+clamp((desired-s.height)*.0027,-.056,.042);
      bank=track(0,Math.round(s.heading/(2*Math.PI))*2*Math.PI,1);
      break;
    case "Rollout":
    case "Arrived":
      s.spoiler=true;s.reverse=s.ias>56;
      s.brake=s.leg==="Arrived";s.throttle=0;
      brakes=s.ias>50 ? .751:.654;
      return {stick:0,pull:-.155,brakes};
  }
  const {pull,targetCl}=pathPitch(s,q,mass,path,gamma);
  const stick=clamp((bank-s.bank)*2.18-s.rollRate*.65,-1,1);
  // Drag feed-forward plus a speed servo accounts for spool lag and avoids
  // waiting for a large speed loss when adding flaps or climbing away.
  const cd=.022+.017*s.gear+.00078*s.flapAngle+.000054*s.flapAngle**2+.041*targetCl**2;
  const thrust=mass*(gravity*Math.sin(path)+clamp((speed-s.speed)*.251,-1.32,2.32))+q*cd;
  const needed=(Math.sqrt(Math.max(.047,thrust/(2*netThrust(98,atm.sigma,s.mach))))*98-21)/77;
  s.throttle=s.leg==="Flare" ? 0:follow(s.throttle,clamp(needed),.366,dt);
  return {pull,stick,brakes};
}
