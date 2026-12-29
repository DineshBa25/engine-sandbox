import {DampedMode} from "./dampedMode";
import {spoilerPanels} from "./wingPlan";
import {fullRollSpoiler} from "./spoilerDrive";
import type {Circuit} from "./circuit";
import type {Actuators} from "./actuators";

// Same reference wing area, flight mass and CL slope as manual flight.
// Dynamic pressure times wing area per unit mass, in m/s² per unit CL.
export const liftSlope=4.9;
export const trimLimit=.206;
// Flaps add camber. Slats mainly raise the stall limit.
export const baseLift=(s:Circuit)=>.39+.59*s.flaps+.06*s.slats;
export const maxLift=(s:Circuit)=>1.42+.46*s.flaps+.36*s.slats;
export const mass=395000;
export const liftScale=(speed:number,densityRatio:number)=>.5*1.225*densityRatio*speed*speed*845/mass;
const unit=(v:number)=>Math.max(0,Math.min(1,v));

export function liftCoefficient(s:Circuit,incidence:number){
  return Math.max(-.6,Math.min(maxLift(s),baseLift(s)+liftSlope*incidence));
}

// Incidence required to follow the current path. The pull-up after
// rotation also needs the normal acceleration of the curved path.
export function trimIncidence(s:Circuit,q:number,path:number,normal=0){
  const level=(9.80665*Math.cos(path)+normal)/Math.max(.2,q*Math.cos(s.bank));
  return Math.max(-.09,Math.min(trimLimit,(level-baseLift(s))/liftSlope));
}

// First moment of projected spoiler area about the centreline. Normalise
// by the one-sided full roll pose, not the much larger ground dump.
const rollPanels=spoilerPanels.filter(p=>fullRollSpoiler(p.index)>0);
const fullSpoilers=rollPanels.reduce((sum,p)=>sum+p.area*p.z*Math.sin(p.limit*fullRollSpoiler(p.index)),0);
export const aileronThrow=.42,outerRatio=.4;
const weights=[.48,.35,.17];
const fullBlades=2*((weights[0]+weights[1])*Math.sin(aileronThrow)+weights[2]*Math.sin(outerRatio*aileronThrow));

// Positive is right wing down. Use the positions at the start of this
// integration step, including the delayed middle panels. A common droop,
// symmetric speed brake or lift dump cannot turn the aircraft by itself.
export function rollMoment(c:Actuators,flaps:number){
  let blades=0,brakes=0;
  for(let i=0;i<weights.length;i++){
    blades+=weights[i]*(Math.sin(c.aileron(-1,i,flaps))-Math.sin(c.aileron(1,i,flaps)));
  }
  for(const {area,z,index,limit} of rollPanels){
    const left=c.spoiler(1,index),right=c.spoiler(-1,index);
    if(left!==right)brakes+=area*z*(Math.sin(limit*right)-Math.sin(limit*left));
  }
  // Twist changes local incidence in opposition to a sustained roll
  // input. The relative aerodynamic effectiveness is estimated.
  return .82*blades/fullBlades+.20*brakes/fullSpoilers+c.twist(-1)-c.twist(1);
}

// On the runway, incidence is pitch. The bogies carry the balance
// until the aircraft rotates. Both pilots use the physical flap and
// slat angles, independent of the lever detent. Apply spoiler loss
// downstream, along with the differential load on the two wings.
export function wingLoad(s:Circuit,oldClimb:number,dt:number){
  if(!s.height)return unit(liftScale(s.airspeed,1)*liftCoefficient(s,s.pitch)/9.80665);
  const acceleration=(s.climbRate-oldClimb)/(dt*9.80665);
  return (1+Math.max(-.65,Math.min(.8,acceleration)))/Math.cos(s.bank);
}

// A smooth, signed one-minus-cosine gust. Each cell has a repeatable
// peak. Traversing the same air faster shortens the encounter naturally.
function pulse(distance:number,length:number,seed:number){
  const position=distance/length,cell=Math.floor(position);
  const h=Math.imul(cell+seed,1597334677);
  const peak=Math.imul(h^(h>>>15),1013904223)/2147483648;
  return peak*(.5-.5*Math.cos(2*Math.PI*(position-cell)));
}

// Sample two broad fronts and a shorter, oblique gust across the span.
// This predicts transient wing loading, not the aircraft's flight path.
// Lengths, intensities and the response coefficient are estimates.
export function gustLoads(s:Circuit,rain:number){
  const speed=s.airspeed;
  const exposure=unit((s.height-6)/48)*unit((speed-25)/40);
  if(!exposure)return {common:0,split:0};
  const gain=exposure*.74*liftScale(speed,Math.exp(-s.height/9700))*liftSlope/(speed*9.80665);
  const broad=pulse(.932*s.u-.363*s.v,266,551)+.54*pulse(.71*s.u+.704*s.v,164,891);
  const centre=(.81+2.81*rain)*broad;
  const station=.795*s.u-.607*s.v;
  const span=24*(.795*Math.cos(s.yaw)+.607*Math.sin(s.yaw));
  const port=1.77*rain*pulse(station-span,117,312);
  const starboard=1.77*rain*pulse(station+span,117,312);
  return {common:gain*(centre+(port+starboard)*.5),split:gain*(port-starboard)*.5};
}

// The A380 load alleviation function uses all ailerons and spoilers
// 6–8. Model the positive-load response with estimated scheduling.
export function reliefTarget(s:Circuit,load:number){
  if(!s.height || s.highLift.lever===4 || s.manual?.lowSpeed)return 0;
  const equivalent=s.airspeed*Math.exp(-s.height/19400);
  return unit((equivalent-79)/12)*unit((load-1.07)/.21);
}

// A downward deflection adds lift aft of the elastic axis, turning
// the leading edge down. NASA TM-2009-214649, p. 21. Let the lighter
// outer panel also bend relative to its moving support at the last
// pylon. These weights, compliance, decay and frequencies are estimates.
export class OuterWing{
  readonly torsion=new DampedMode(7,12);
  readonly bend=new DampedMode(4.3,15.6);
  constructor(private side:number){}
  advance(controls:Actuators,flaps:number,pressure:number,dt:number,deltaV:number){
    const torque=pressure && (.44*Math.sin(controls.aileron(this.side,0,flaps))+
      .35*Math.sin(controls.aileron(this.side,1,flaps))+.21*Math.sin(controls.aileron(this.side,2,flaps)));
    this.torsion.advance(torque ? -.052*pressure*torque:0,dt);
    // The root accelerates first. Preserve some of the tip's previous
    // velocity, then let the local air load bend it about the spar.
    // Ground dump removes this additional lift as the ailerons rise.
    const lift=-pressure*(.38*torque+.094*controls.spoiler(this.side,8));
    this.bend.advance(lift*(1-controls.dump),dt,-.67*deltaV);
  }
}
