import type {Circuit} from "./circuit";
import type {Actuators} from "./actuators";

// Same reference wing area, flight mass and CL slope as manual flight.
// Dynamic pressure times wing area per unit mass, in m/s² per unit CL.
export const liftSlope=4.9;
// Flaps add camber. Slats mainly raise the stall limit.
export const baseLift=(s:Circuit)=>.39+.59*s.flaps+.06*s.slats;
export const maxLift=(s:Circuit)=>1.42+.46*s.flaps+.36*s.slats;
export const liftScale=(speed:number,densityRatio:number)=>.5*1.225*densityRatio*speed*speed*845/395000;
const unit=(v:number)=>Math.max(0,Math.min(1,v));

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
// the leading edge down. NASA TM-2009-214649, p. 21. Approximate the
// first torsional mode outboard of the pylon on each wing. The moment
// weights, compliance, decay and frequency are estimates.
export class OuterTwist{
  angle=0;
  private rate=0;
  constructor(private side:number){}
  advance(controls:Actuators,flaps:number,pressure:number,dt:number){
    const torque=pressure && (.44*Math.sin(controls.aileron(this.side,0,flaps))+
      .35*Math.sin(controls.aileron(this.side,1,flaps))+.21*Math.sin(controls.aileron(this.side,2,flaps)));
    const target=torque ? -.052*pressure*torque:0;
    const x=this.angle-target;
    if(Math.abs(x)+Math.abs(this.rate)<1e-6){
      this.angle=target;this.rate=0;
      return;
    }
    // Exact damped response over this physics step for a fixed target.
    // Preserve angular velocity when the centre panel catches up.
    const decay=Math.exp(-7*dt),cos=Math.cos(12*dt),sin=Math.sin(12*dt)/12;
    this.angle=target+decay*(x*cos+(this.rate+7*x)*sin);
    this.rate=decay*(this.rate*cos-(7*this.rate+193*x)*sin);
  }
}
