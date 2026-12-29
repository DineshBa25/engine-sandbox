import {inboard} from "./fan";
import {bay,bayPaved} from "../gannet";
import {trucks,noseGear} from "./dimensions";
import {pivot} from "./taxiPath";
import {liftScale,liftSlope} from "./wingLoad";
import {trimDown,trimUp} from "./actuators";
import type {Circuit} from "./circuit";

const g=9.80665,kt=1852/3600;
const clip=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const move=(from:number,to:number,max:number)=>from+clip(to-from,-max,max);
export function onPavement(s:Circuit){
  const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw);
  for(const t of trucks){
    for(const axle of t.axles){
      const offset=t.x+axle-pivot;
      const x=bay.x+s.v+cos*offset+sin*t.z;
      const z=bay.z-s.u+cos*t.z-sin*offset;
      if(!bayPaved(x,z,.55,s.speed<13))return false;
    }
  }
  return true;
}

export class ManualFlight{
  readonly inputs={pitch:0,roll:0,yaw:0,rudderHeld:false,brakes:0,throttle:0,flareAssist:false};
  throttle:number;
  gearDown:boolean;
  private readonly lift:Circuit["highLift"];
  get flap(){return this.lift.lever;}
  trim:number;
  private readonly balancedTrim:number;
  park:boolean;
  reverse:boolean;
  reversePower:number;
  wind=0;
  private path:number;
  private stall=false;
  get lowSpeed(){return this.stall;}
  touchdown?:number;
  failed="";
  constructor(s:Circuit){
    // The reduced flight model already balances the current path at
    // neutral stick. Carry any existing trim through a guided handoff.
    this.balancedTrim=s.controls.stabilizer;
    this.trim=Math.round(this.balancedTrim*4)/4;
    this.reverse=s.reverseSelected;
    this.reversePower=s.reversePower;
    this.throttle=this.reverse ? 0:s.lever;
    this.gearDown=s.gear===1 || (s.phase==="final" && s.gear>0);
    this.park=s.parkBrake;
    this.path=Math.asin(clip(s.climbRate/Math.max(1,s.speed),-.4,.4));
    this.lift=s.highLift;
  }
  select(s:Circuit,code:string,shift=false){
    if(this.failed)return;
    switch(code){
      case "KeyB":if(!s.height && s.speed<1)this.park=!this.park;break;
      case "KeyV":
        if(!s.height && (this.throttle<=.04 || this.reverse)){
          this.reverse=!this.reverse;
          this.reversePower=this.reverse ? 1:0;
          this.throttle=0;
        }
        break;
      case "KeyG":if(s.height>0)this.gearDown=!this.gearDown;break;
      case "KeyF":this.lift.select(clip(this.flap+(shift ? -1:1),0,4),s.airspeed*1.94384);break;
      case "BracketLeft":case "BracketRight":
        this.trim=clip(this.trim+(code==="BracketLeft" ? -.25:.25),trimDown,trimUp);
        break;
    }
  }
  warning(s:Circuit){
    if(this.failed)return this.failed;
    if(!s.height)return;
    if(this.stall)return "Low speed · Lower nose";
    if(s.height<150 && s.climbRate<-.65 && s.gear<1)return "Gear not down";
    if(s.height<100 && s.climbRate<-5)return "Sink rate";
    if(s.gear>.1 && s.speed>250*kt)return "Gear speed";
  }
  cue(s:Circuit){
    if(s.height)return;
    if(this.park)return "Release park";
    if(this.reverse && s.controls.reversers<1)return "REV · Deploying";
    if(this.reverse)return this.reversePower ? "Reverse":"Reverse idle";
    if(s.controls.reversers)return "REV · Stowing";
    if(this.touchdown!==undefined)return "Landing · "+this.touchdown+" fpm";
    if(s.speed>25 && this.throttle>.55)return s.airspeed>145*kt ? "Rotate":"Rotate at 145 kt";
  }
  // A reduced lift/drag model around the 395 t approach condition.
  // The control law holds flight path with neutral pitch and compensates
  // for bank until the wing reaches its lift limit. All angles in radians.
  advance(s:Circuit,dt:number,wet:number){
    if(this.failed)return;
    const c=this.inputs,ground=s.height===0;
    s.controls.trimTo(this.trim,dt);
    const trimPitch=.006*(s.controls.stabilizer-this.balancedTrim);
    const wind=this.wind*kt,headwind=wind*Math.sin(s.yaw);
    const speed=s.airspeed;
    if(this.reverse)this.reversePower=clip(this.reversePower+c.throttle*.312*dt,0,1);
    else if(!s.controls.reversers)this.throttle=clip(this.throttle+c.throttle*.312*dt,0,1);
    s.thrust=this.throttle*72;
    s.lever=move(s.lever,this.reverse ? 0:this.throttle,dt*1.55);
    s.gear=move(s.gear,this.gearDown ? 1:0,dt/13);
    this.lift.advance(dt,speed*1.94384,!ground,s.pitch-this.path);
    const density=Math.exp(-s.height/9700),forward=3*density*Math.max(.42,1-speed*.002);
    // Redirect only the inboard bypass streams. Residual N1 on an
    // outboard engine continues to produce positive thrust.
    const cascade=s.controls.reversers;
    const reverse=2.5*clip((s.speed/48)**2,.12,1);
    let thrust=.115*(1-cascade);
    for(let i=0;i<4;i++){
      const power=Math.pow(clip((s.n1[i]-21)/72,0,1),1.65)*.25;
      thrust+=power*(inboard(i) ? forward-(forward+reverse)*cascade:forward);
    }
    const q=liftScale(speed,density);
    // Slats mainly raise the stall limit. The larger camber change
    // and most of the drag come from the trailing-edge flaps.
    const base=.39+.59*s.flaps+.06*s.slats,maxLift=1.42+.46*s.flaps+.36*s.slats;
    if(ground){
      const turn=c.rudderHeld || c.yaw ? c.yaw:c.roll;
      const limit=Math.min(1.02,Math.atan(74/Math.max(1,s.speed*s.speed)));
      s.steering=move(s.steering,-turn*limit,dt*.62);
      s.yaw+=dt*s.speed*Math.tan(s.steering)/(pivot-noseGear);
      const pull=clip(c.pitch*.159+trimPitch,0,.159)*clip((speed-63)/11,0,1);
      s.pitch=move(s.pitch,pull,dt*.057);
      s.bank=move(s.bank,0,dt*.23);
    }else{
      s.steering=move(s.steering,0,dt*.62);
      // Reduce roll authority near the ground. An outboard nacelle is
      // only 1.9 metres clear of the runway at a 25.7 metre lateral arm.
      const limit=Math.min(.91,.058+s.height/33);
      const bankRate=Math.abs(c.roll)>.01 ? -c.roll*.28:-s.bank*.48;
      s.bank=move(s.bank,clip(s.bank+dt*bankRate,-limit,limit),dt*.34);
      s.yaw+=dt*(g*Math.tan(s.bank)/Math.max(speed,40)-c.yaw*.026);
      const level=g*Math.cos(this.path)/Math.max(.2,q*Math.cos(s.bank));
      const alpha=clip((level-base)/liftSlope,-.09,.206);
      const target=this.path+alpha+.132*c.pitch+trimPitch;
      s.pitch=move(s.pitch,clip(target,-.30,.284),dt*.095);
    }
    const lift=clip(base+liftSlope*(s.pitch-this.path),-.6,maxLift);
    const load=q*lift*(1-.68*s.controls.spoilers-.12*s.controls.dump);
    const drag=q*(.021+.036*lift*lift+.051*s.flaps+.009*s.slats+.027*s.gear+.103*s.controls.spoilers);
    const wheel=ground ? (.148+c.brakes*(3.58-wet*1.08))*clip(1-load/g,.14,1):0;
    const accel=thrust-drag-wheel-g*Math.sin(this.path);
    s.speed=this.park ? 0:Math.max(0,s.speed+accel*dt);
    this.stall=!ground && q*maxLift*Math.cos(s.bank)<g*1.12;
    const flying=!ground || (s.pitch>.035 && load>g && !this.reverse && !this.park);
    if(flying){
      if(ground){
        s.speed=Math.max(0,s.speed+headwind);
        this.touchdown=undefined;
      }
      const normal=load*Math.cos(s.bank)-g*Math.cos(this.path);
      this.path=clip(this.path+dt*normal/Math.max(40,s.speed),-.52,.31);
    }
    const along=s.speed*Math.cos(this.path);
    s.u+=dt*((flying ? wind:0)-along*Math.sin(s.yaw));
    s.v-=dt*along*Math.cos(s.yaw);
    s.height=Math.max(0,s.height+dt*s.speed*Math.sin(this.path));
    s.climbRate=s.height>0 ? s.speed*Math.sin(this.path):0;
    if(!s.height){
      if(flying){
        this.touchdown=Math.round(-s.speed*Math.sin(this.path)*196.85);
        s.speed=Math.max(0,along-headwind);
        if(s.gear!==1)this.failed="Gear-up landing";
        else if(this.touchdown>800)this.failed="Hard landing";
        else if(Math.abs(s.bank)>.074)this.failed="Engine strike";
        else if(s.pitch>.196)this.failed="Tail strike";
        this.path=0;
      }
      if(!this.failed && !onPavement(s))this.failed="Off pavement";
    }
  }
}
