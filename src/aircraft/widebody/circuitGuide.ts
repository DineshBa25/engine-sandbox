import {bay} from "../gannet";
import type {Circuit} from "./circuit";
import {arc,base,courseU,downwind,east,routePose,west} from "./circuitPath";
import {flareHeight,pitchAuthority} from "./flare";
import {approachSignal,glideAim,glideGradient} from "./ils";
import type {ManualFlight} from "./manual";
import {powerFor} from "./runway";
import {groundTrack,knot} from "./wind";
import {liftScale,liftSlope} from "./wingLoad";

const g=9.80665;
const clip=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
export const glideStation=base+east-bay.length+glideAim;
export const gearRun=8800;

// Airbus Safety First #24, p.15. Aim to be configured at approach
// speed by 1,000 ft. Distances to the glide aim and speed margins
// below VFE are estimates for the short Gannet circuit.
export function arrivalFlaps(s:Circuit,left:number,knots:number){
  const lift=s.highLift;
  if(left<17000 && knots<218 && !lift.lever)lift.select(1,knots);
  else if(left<14300 && knots<214 && lift.lever===1)lift.select(2,knots);
  else if(left<11000 && knots<192 && lift.lever===2)lift.select(3,knots);
  else if(left<7800 && knots<178 && lift.lever===3)lift.select(4,knots);
}

// Limit the return to either end of the north strip with a working
// airframe. Evaluate at the tap too, since an open menu does not pause.
export function canGoAround(s:Circuit){
  if(s.guide && !s.guide.onFinal)return false;
  const f=s.manual;
  if(f ? f.failed || f.lowSpeed || !f.gearDown:s.phase!=="final")return false;
  const knots=s.airspeed/knot/s.fuel.speedScale;
  // Reserve more room to arrest a high sink rate or retract deployed
  // spoilers. At normal approach speed the 75 ft minimum still applies.
  const recovery=75*.3048+8*Math.max(0,-s.climbRate-4.5)+30*s.controls.spoilers;
  const eastbound=s.u<=0,approach=courseU(s.u,eastbound)-bay.length;
  return s.height>=recovery && s.height<=1000*.3048 && s.climbRate>=-6.5 && s.climbRate<=1 &&
    approach>=0 && approach<=5500 && Math.abs(s.v)<=70 &&
    Math.sin(groundTrack(s).track)*(eastbound ? 1:-1)>.98 && Math.abs(s.bank)<.2 && s.pitch>=-.05 && s.pitch<=.2 &&
    s.gear===1 && s.highLift.lever>=3 && s.highLift.flap>=25 && knots>=128 && knots<=160 &&
    s.fuel.remaining>4000 && s.cores.every((core,i)=>core.lit && s.started[i]);
}

// Join the existing straight-in leg from a hand-flown approach. Use
// the received front course, not the departure direction. The limits
// are game margins, narrower near the ground where less time remains
// to arrest drift. The parallel strip has no taxi route to B3.
export function landingOffer(s:Circuit,signal=approachSignal(s)){
  const f=s.pilot;
  if(!f || !signal || (signal.runway!=="09L" && signal.runway!=="27R") || signal.d<0)return;
  const {runway,d,inbound,glide}=signal;
  const low=s.height<500*.3048;
  const reason=s.height<200*.3048 || s.height>1000*.3048 ? "200–1,000 ft":
    !f.gearDown || s.gear!==1 ? "Gear down":
    f.flap<3 || s.highLift.flap<25 ? "Flaps 3 or FULL":
    f.handle(s) || s.controls.spoilers>.02 ? "Retract spoilers":
    !f.armed ? "Arm speed brake":
    glide===undefined || Math.abs(glide)>(low ? .4:.65) ? "Check glide":
    Math.abs(s.v)>Math.min(70,d*.018) || inbound<Math.cos((low ? 3:5)*Math.PI/180) ? "Align runway":
    !canGoAround(s) || s.climbRate< -5.1 || s.climbRate>0 || Math.abs(s.bank)>(low ? .07:.14) ||
    f.park || f.reverse || f.touchdown!==undefined ? "Stabilize":"";
  return {runway,station:glideStation-glideAim-d,reason} as const;
}

// A feedback pilot for the existing free-flight model. Only the route
// reference moves along routePose. The aircraft still has to fly there.
// Airbus Safety First, Preventing Tailstrike During Go-Around Near the
// Ground. Delay reconfiguration until established in the climb. Gains,
// acceleration heights and the Gannet circuit are simulator estimates.
export class CircuitGuide{
  leg:"climb"|"ridge"|"coast"|"turn"|"final"|"flare"|"land"="climb";
  private elapsed=0;
  private positive=0;
  get initial(){return this.missed && this.elapsed<15;}
  get onFinal(){return this.leg==="final" || this.leg==="flare";}
  constructor(s:Circuit,f:ManualFlight,readonly missed:boolean){
    if(!missed){
      this.leg=this.routeLeg(s.distance);
      return;
    }
    s.distance=west-courseU(s.u,s.eastbound);
    f.handoff(s);
    f.vacate.cancel();
    f.setBrake(s,0);
    f.armed=true;
    f.throttle=1;
  }

  private routeLeg(d:number){
    return d<0 ? "climb":d<arc ? "ridge":d<downwind ? "coast":d<base ? "turn":"final";
  }
  advance(s:Circuit,f:ManualFlight,dt:number){
    this.elapsed+=dt;
    if(!s.height){
      this.leg="land";
      f.throttle=0;
      f.inputs.pitch=0;
      f.reverse=s.speed>21;
      f.reversePower=clip((s.speed/knot-60)/20,0,1);
      const sign=s.eastbound ? -1:1;
      const error=Math.atan2(-sign*Math.cos(s.yaw),sign*Math.sin(s.yaw));
      f.inputs.yaw=clip(8*error+.06*sign*s.v,-.55,.55);
      return;
    }

    // Project onto the local tangent, then steer toward a point about
    // six seconds ahead using actual ground track including wind drift.
    const p=routePose(s.distance,s.eastbound);
    s.distance-=(s.u-p.u)*Math.sin(p.yaw)+(s.v-p.v)*Math.cos(p.yaw);
    const d=s.distance;
    const {speed,track}=groundTrack(s);
    const look=Math.max(440,speed*6);
    const target=routePose(d+look,s.eastbound);
    const bearing=Math.atan2(target.u-s.u,s.v-target.v);
    const lateral=2*speed**2*Math.sin(bearing-track)/look;
    // Leave steep banks to the circuit turns. Recover course errors
    // progressively, even at the edges of the handoff envelope.
    const shortFinal=d>=base && s.height<=1000*.3048;
    const limit=s.height<90 ? .16:shortFinal ? .20:.49;
    f.guideBank(clip(-Math.atan(lateral/g),-limit,limit));
    const left=glideStation-d;
    this.leg=this.routeLeg(d);
    if(this.onFinal && s.height<=flareHeight){
      this.leg="flare";
      f.throttle=0;
      f.inputs.pitch=0;
      return;
    }

    const scale=s.fuel.speedScale;
    const equivalent=s.speed/scale;
    const knots=s.speed/knot;
    if(d<0){
      this.positive=s.climbRate>1 ? this.positive+dt:0;
      if(this.positive>1 && s.height>24){
        f.gearDown=false;
        if(f.flap===4)f.setFlap(s,3);
      }
    }
    if(left>24500){
      if(s.height>300 && !s.gear && equivalent>82 && f.flap===3)f.setFlap(s,2);
      if(equivalent>89 && f.flap===2)f.setFlap(s,1);
      if(equivalent>96 && f.flap===1)f.setFlap(s,0);
    }else{
      arrivalFlaps(s,left,knots);
      if(left<gearRun)f.gearDown=true;
      if(this.onFinal){
        if(!f.vacate.exit){
          const exit=f.vacate.choices(s)?.[0];
          if(exit!==undefined)f.vacate.select(s,exit);
        }
        f.armAlignment();
      }
    }

    const density=Math.exp(-s.height/9700);
    const q=liftScale(s,s.speed,density);
    const cruise=1140;
    const climb=clip(8+.7*(equivalent-73),2,10);
    const level=(cruise-s.height)*.14;
    const descend=-speed*glideGradient+(left*glideGradient-s.height)*.22;
    // Intercept from below by shallowing the descent. Above the beam,
    // limit the correction to about 1,000 fpm on short final.
    const vertical=shortFinal ? clip(descend,-5.05,0):clip(Math.min(climb,level,descend),-7,10);
    const normal=clip((vertical-s.climbRate)*.55,-1.55,1.9);
    f.inputs.pitch=clip((normal/(q*liftSlope*Math.cos(s.bank))-f.trimBias(s))/pitchAuthority,-.6,.65);

    const demand=left<gearRun ? 71*scale:left<16300 ? 82*scale:left<24500 ? 89*scale:
      d<0 && s.height<300 ? 80*scale:Math.min(104,100*scale);
    const accel=clip((demand-s.speed)*.22,-.75,.6);
    f.throttle=this.missed && this.elapsed<5 ? 1:powerFor(s,density,q,accel);
  }
}
