import {deflection,section,WingBend} from "./wingPlan";
import {fanIdle} from "./core";
import {inboard} from "./fan";

// The taller inner fairing reaches the raised fixed nose between
// droop nose 2 and the first slat. Keep all four fan axes in place.
export const pylonHeight=(z:number)=>Math.abs(z)>20 ? 6.25:5.54;
// AC A380 2-12-0, Fig. 009. The primary nozzle is well forward of
// the end of the plug. Both stay put while the fan cowl translates.
export const rotorStation=1.08,nozzleStation=6.105,plugEnd=5.36+2.19;
export const sleeveTravel=.73,cascadeStation=3.01+sleeveTravel*.5;

// Tilt the entire nacelle about the wing attachment. Use the same
// centreline for the visible parts, spray and acoustic sources.
const mounts=new Map<number,{frame:WingBend,x:number,y:number}>();
export function pylonFrame(z:number,tip:number,pitch=0){
  let mount=mounts.get(z);
  if(!mount){
    const [,x,,y]=section(Math.abs(z));
    mounts.set(z,mount={frame:new WingBend(z),x,y});
  }
  const frame=mount.frame.set(tip);
  return pitch ? frame.tilt(mount.x,mount.y,pitch):frame;
}
export function pylonPose({x,y,z}:{x:number;y:number;z:number},tip:number,pitch=0){
  const mount=pylonFrame(z,tip,pitch);
  return {...mount.point(x,y),angle:-Math.asin(mount.sin),twist:Math.asin(mount.twistSin)};
}

// One damped pitch mode per suspended engine. The rates and stiffness
// are visual estimates. The unloaded pose includes the static weight.
export class EngineSupport{
  pitch=0;
  private rate=0;
  private readonly station:number;
  private readonly frequency:number;
  private readonly reverse:boolean;
  constructor({z}:{z:number},index:number){
    this.station=deflection(z);
    this.reverse=inboard(index);
    this.frequency=2*Math.PI*(this.reverse ? 3.6:3.05);
  }
  private target(n1:number,reversers:number){
    // In the aft-positive frame, forward thrust below the wing pitches
    // the inlet up. Only the inner pair redirects its bypass stream.
    if(n1<=fanIdle)return 0;
    const force=(n1*n1-fanIdle*fanIdle)/(93*93-fanIdle*fanIdle);
    return force*(this.reverse ? .018*reversers-.0074:-.0082);
  }
  steady(n1:number){
    this.pitch=this.target(n1,0);
    this.rate=0;
  }
  advance(dt:number,n1:number,reversers:number,wingDelta:number,pavement:number){
    // A rising attachment leaves the engine mass briefly below its
    // equilibrium. Spread the short ground shock over the two spars.
    const velocity=this.rate+(wingDelta*this.station-.28*pavement)/4.3;
    const goal=this.target(n1,reversers),offset=this.pitch-goal;
    // Exact response to a constant command over this physics step.
    // The circuit can advance in 50 ms steps at accelerated playback.
    const w=this.frequency,k=4.5,fade=Math.exp(-k*dt);
    const c=Math.cos(w*dt),s=Math.sin(w*dt)/w;
    this.pitch=goal+fade*(offset*c+(velocity+k*offset)*s);
    this.rate=fade*(velocity*c-(k*velocity+(w*w+k*k)*offset)*s);
    if(Math.abs(this.pitch-goal)+Math.abs(this.rate)<1e-8){this.pitch=goal;this.rate=0;}
  }
}
