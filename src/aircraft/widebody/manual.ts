import {acceleration} from "./runway";
import {bay,onAirportIsland} from "../gannet";
import {strip} from "../flight";
import {inWater} from "../../city/plan";
import {bayGrassCue,runwayBearing,stopwayCue} from "../runwayRecovery";
import {noseGear} from "./dimensions";
import {pivot} from "./taxiPath";
import {onStand} from "./alderTaxi";
import {liftCoefficient,liftScale,maxLift,rollMoment,trimIncidence,trimLimit} from "./wingLoad";
import {flightLiftLoss,flightStroke} from "./spoilerDrive";
import {trimDown,trimUp} from "./actuators";
import {type WindMotion,knot as kt} from "./wind";
import {FlightHistory} from "./rewind";
import {BrakeToVacate} from "./brakeToVacate";
import {canAssist,flareHeight,flarePull,flareZone,pitchAuthority} from "./flare";
import type {Circuit} from "./circuit";

const g=9.80665;
const bankLimit=(height:number)=>Math.min(.91,.058+height/33);
const clip=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const move=(from:number,to:number,max:number)=>from+clip(to-from,-max,max);

export class ManualFlight{
  readonly inputs={pitch:0,roll:0,yaw:0,rudderHeld:false,brakes:0,throttle:0,flareAssist:false};
  throttle:number;
  gearDown:boolean;
  private readonly lift:Circuit["highLift"];
  get flap(){return this.lift.lever;}
  setFlap(s:Circuit,position:number){
    if(!this.failed)this.lift.select(clip(Math.round(position),0,4),s.airspeed/kt);
  }
  trim:number;
  private readonly balancedTrim:number;
  trimBias(s:Circuit){return .006*(s.controls.stabilizer-this.balancedTrim);}
  park:boolean;
  reverse:boolean;
  reversePower:number;
  // Retain automatic lift dump for practice and guided handoff.
  armed=true;
  readonly vacate=new BrakeToVacate();
  speedBrake=0;
  private limited=false;
  private autoStowUntil=0;
  canExtend(s:Circuit){
    return !this.failed && (s.height ? !this.limited && !this.stall && this.throttle<.85:s.speed>12 && this.throttle<.13 && !this.reverse);
  }
  handle(s:Circuit){
    return Math.max(this.speedBrake,s.height && this.canExtend(s) ? this.inputs.brakes:0);
  }
  setBrake(s:Circuit,value:number){
    if(value && !this.canExtend(s))return;
    this.speedBrake=clip(value,0,1);
    this.autoStowUntil=0;
  }
  groundSpoilers(s:Circuit){
    const landing=this.touchdown!==undefined || s.climbRate<0 || (this.throttle<.07 && this.inputs.brakes>.5);
    return this.reverse || (this.throttle<.13 && (this.speedBrake>0 || (this.armed && landing)));
  }
  readonly motion:WindMotion;
  private finalWind=0;
  aligning=false;
  flareActive=false;
  // Resolve the crosswind to the pilot’s right on either approach.
  // A north wind comes from the left on 09L and the right on 27R.
  lineUpFinal(s:Circuit){
    this.finalWind=s.alder ? this.motion.east:this.motion.south;
    s.yaw-=(s.alder || s.eastbound ? -1:1)*Math.asin(this.finalWind*kt/(s.speed*Math.cos(this.path)));
  }
  // The return circuit flies its own intercept. Arm alignment without
  // rotating the aircraft or resetting any of the aerodynamic rates.
  armAlignment(){this.finalWind=this.motion.south;}
  private approachRudder(s:Circuit){
    const c=this.inputs;
    if(!this.finalWind)return c.yaw;
    // Only assist the selected practice approach. Manual lateral input,
    // a wind change or a go-around returns control for the rest of flight.
    if(this.finalWind!==(s.alder ? this.motion.east:this.motion.south) || !s.height || !this.gearDown ||
      this.throttle>.65 || c.rudderHeld || Math.abs(c.roll)>.01 || Math.abs(c.yaw)>.01){
      this.finalWind=0;
      this.aligning=false;
      return c.yaw;
    }
    // Airbus Safety First, A Focus on the Landing Flare, p.6. Use
    // 40 ft as the practice trigger. The control gains are estimates.
    if(s.height<=flareHeight && s.climbRate<0)this.aligning=true;
    if(!this.aligning)return 0;
    const sign=s.eastbound ? -1:1;
    const error=s.alder ? Math.atan2(-Math.sin(s.yaw),Math.cos(s.yaw)):
      Math.atan2(sign*Math.cos(s.yaw),sign*Math.sin(s.yaw));
    return clip(-39*(error-.35*this.pedalRate),-.9,.9);
  }
  private path:number;
  private pitchRate=0;
  private rollRate=0;
  private pedalRate=0;
  private commandedBank:number;
  private correcting=false;
  guideBank(bank:number){this.commandedBank=bank;}
  handoff(s:Circuit){
    // Capture wings level when transferring from a nearly straight
    // final. Keep the actual roll rate, bank and actuator positions.
    this.commandedBank=s.guide?.onFinal && Math.abs(s.bank)<.004 ? 0:s.bank;
    this.correcting=false;
    const c=this.inputs;
    c.pitch=c.roll=c.yaw=c.throttle=c.brakes=0;
    c.rudderHeld=false;
    this.clearHistory();
  }
  // Normal force in g before losses from speed brakes and lift dump.
  unspoiledLoad=1;
  private stall=false;
  get lowSpeed(){return this.stall;}
  touchdown:number|undefined=undefined;
  failed="";
  #history?:FlightHistory;
  record(s:Circuit){
    (this.#history??=new FlightHistory(s,this)).record(s.elapsed);
  }
  clearHistory(){this.#history=undefined;}
  get canRewind(){return this.#history?.available??false;}
  rewind(s:Circuit){
    if(s.manual!==this || !this.#history?.available)return;
    this.#history.restore();
    // Keep the same starting point if the pilot makes another attempt
    // immediately, even when the first action is a lever change.
    this.#history.record(s.elapsed);
    // Discard emissions from the abandoned path. Otherwise a flyby
    // could hear the crash or see a plume before the next touchdown.
    s.soundHistory.clear();
    s.gearState.wake.clear();
    s.gearState.turf.clear();
    s.wingWake.clear();
  }
  canReturn(s:Circuit){
    const {grass,stopway}=s.gearState.pavement;
    return s.manual===this && !s.height && (this.failed==="Water contact" || (!this.failed && (grass>0 || stopway)));
  }
  // Optional tow. Keep the same pilot, engine spools, trim, flaps, brake
  // temperatures and flight clock. Face the longer stretch of runway.
  returnToRunway(s:Circuit){
    if(!this.canReturn(s))return;
    this.vacate.cancel();
    this.clearHistory();
    if(s.alder){
      s.u=0;
      s.v=clip(s.v,strip.end+65,strip.start-65);
      s.yaw=s.v<(strip.start+strip.end)/2 ? Math.PI:0;
    }else{
      s.u=clip(s.u,90,bay.length-90);
      s.v=s.v<bay.separation/2 ? 0:bay.separation;
      s.yaw=s.u>=bay.length/2 ? Math.PI/2:-Math.PI/2;
    }
    s.speed=s.steering=s.pitch=s.bank=0;
    this.pitchRate=this.rollRate=this.pedalRate=this.commandedBank=0;
    this.motion.slip=this.motion.lateral=0;
    this.finalWind=0;this.aligning=false;
    this.path=0;
    this.failed="";
    this.reverse=false;this.speedBrake=0;
    this.throttle=this.reversePower=s.thrust=s.lever=0;
    this.park=true;
    s.gearState.park(s);
  }
  constructor(s:Circuit){
    this.motion=s.motion;
    this.commandedBank=s.bank;
    // The reduced flight model already balances the current path at
    // neutral stick. Carry any existing trim through a guided handoff.
    this.balancedTrim=s.controls.stabilizer;
    this.trim=Math.round(this.balancedTrim*4)/4;
    this.reverse=s.reverseSelected;
    this.reversePower=s.reversePower;
    this.throttle=this.reverse ? 0:s.lever;
    this.gearDown=s.gear===1 || ((s.phase==="turn" || s.phase==="final") && s.gear>0);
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
      case "KeyZ":
        if(shift){
          if(!this.handle(s))this.armed=!this.armed;
        }else if(!s.height && this.canExtend(s) && this.groundSpoilers(s)){
          this.speedBrake=0;this.armed=false;
        }else this.setBrake(s,this.speedBrake ? 0:1);
        if(!this.armed)this.vacate.cancel();
        break;
      case "KeyF":this.setFlap(s,this.flap+(shift ? -1:1));break;
      case "BracketLeft":case "BracketRight":
        this.trim=clip(this.trim+(code==="BracketLeft" ? -.25:.25),trimDown,trimUp);
        break;
    }
  }
  warning(s:Circuit){
    if(this.failed)return this.failed;
    if(!s.fuel.remaining)return "Fuel empty";
    if(!s.height)return;
    if(this.stall)return "Low speed · Lower nose";
    if(s.height<150 && s.climbRate<-.65 && s.gear<1)return "Gear not down";
    if(s.height<100 && s.climbRate<-5)return "Sink rate";
    if(s.gear>.1 && s.speed>250*kt)return "Gear speed";
  }
  cue(s:Circuit){
    if(this.flareActive)return "Flare assist";
    if(flareZone(s) && !this.inputs.pitch)return this.throttle>.05 ? "Idle · Flare":"Flare";
    if(this.aligning && s.height)return "Aligning · "+s.landingRunway;
    if(s.height)return s.elapsed<this.autoStowUntil ? "Speed brake · Auto stow":this.vacate.cue(s);
    if(s.gearState.pavement.stopway && !s.gearState.pavement.grass)return stopwayCue(s.speed);
    if(this.park){
      if(s.alder && onStand(s))return "W1 · Park brake set";
      if(s.outbound18 && Math.cos(s.yaw)<-.99)return "18 · Release park";
      return "Release park";
    }
    if(this.vacate.exit)return this.vacate.cue(s);
    if(this.reverse && s.controls.reversers<1)return "REV · Deploying";
    if(this.reverse)return this.reversePower ? "Reverse":"Reverse idle";
    if(s.controls.reversers)return "REV · Stowing";
    const rotate=s.fuel.rotation;
    if(s.gearState.pavement.grass && s.airspeed<rotate*kt)return s.alder ?
      runwayBearing(-s.u,clip(s.v,strip.end,strip.start)-s.v,-s.yaw):bayGrassCue(s.u,s.v,-s.yaw);
    if(this.touchdown!==undefined)return "Landing · "+this.touchdown+" fpm";
    if(s.speed>25 && this.throttle>.55)return s.airspeed>=rotate*kt ? "Rotate":"Rotate at "+rotate+" kt";
  }
  // In free flight neutral stick holds a moderate bank. Ease back from
  // steeper turns and reduce the hold envelope approaching the ground.
  // Lead the correction by the expected run-out of the moving surfaces.
  rollOrder(s:Circuit){
    const input=this.inputs.roll;
    if(!s.height || Math.abs(input)>.01)this.correcting=false;
    if(!s.height)return input;
    const projected=s.bank+this.rollRate*.36;
    let demand=input;
    if(Math.abs(input)<=.01){
      const error=(projected-this.commandedBank)*7.5;
      // The guide needs continuous corrections down to wings level.
      // Even 0.08 degrees of bank after an 850 ft handoff can carry
      // the jet past the runway edge. Keep the dead band in turns.
      this.correcting=!!s.guide || !this.commandedBank || Math.abs(error)>(this.correcting ? .006:.014);
      demand=this.correcting ? clip(error,-.8,.8):0;
    }
    const room=bankLimit(s.height)+Math.sign(demand)*projected;
    return demand*clip(room/.12,0,1);
  }
  // Damped pitch response around the balanced flight path. Integrate
  // the rate as well as the attitude, preserving inertia through a
  // reversal and through rotation or main gear contact.
  private pitchToward(s:Circuit,target:number,dt:number,ground:boolean){
    const limit=ground ? .057:.095,tau=ground ? .118:.088;
    // With the mains loaded, the centre of mass is ahead of the
    // supporting trucks. Let the nose settle onto its strut before
    // damping the descent. An airborne attitude hold would slow it
    // prematurely and remove the impulse at nose wheel contact.
    const supported=ground && s.gearState.legs[0].axles[0].contact;
    const settling=ground && !supported && target===0 && s.pitch>0;
    const steady=settling ? -limit:clip((target-s.pitch)*(supported ? 6:3.1),-limit,limit);
    const delta=(steady-this.pitchRate)*-Math.expm1(-dt/tau);
    const next=s.pitch+steady*dt-tau*delta;
    this.pitchRate+=delta;
    s.pitch=clip(next,ground ? 0:-.30,.284);
    if(next!==s.pitch)this.pitchRate=0;
  }
  // A reduced lift/drag model around the 395 t approach condition.
  // The control law holds flight path with neutral pitch and compensates
  // for bank until the wing reaches its lift limit. All angles in radians.
  advance(s:Circuit,dt:number){
    if(this.failed)return;
    const c=this.inputs,ground=s.height===0;
    s.controls.trimTo(this.trim,dt);
    const trimPitch=this.trimBias(s);
    const speed=s.airspeed;
    const density=Math.exp(-s.height/9700);
    const q=liftScale(s,speed,density);
    this.flareActive=canAssist(s);
    const elevators=s.controls.elevators;
    const start=elevators.effort;
    elevators.advance(this.flareActive ? flarePull(s,q,trimPitch):c.pitch,dt);
    const effort=.5*(start+elevators.effort);
    const previousRudder=s.controls.yaw;
    s.controls.moveRudder(this.approachRudder(s),dt);
    const motion=this.motion;
    if(this.reverse)this.reversePower=clip(this.reversePower+c.throttle*.312*dt,0,1);
    else if(!s.controls.reversers)this.throttle=clip(this.throttle+c.throttle*.312*dt,0,1);
    s.thrust=this.throttle*72;
    s.lever=move(s.lever,this.reverse ? 0:this.throttle,dt*1.55);
    s.gear=move(s.gear,this.gearDown ? 1:0,dt/13);
    this.lift.advance(dt,speed*1.94384,!ground,s.pitch-this.path);
    const limitCL=maxLift(s);
    // Leave lift in reserve for braking and trim lag. Inhibit the
    // latched and momentary inputs together, with hysteresis so the
    // panels cannot hunt near the limit. Margins are tuning estimates.
    const available=q*liftCoefficient(s,trimLimit)*Math.cos(s.bank)*(1-flightLiftLoss*flightStroke);
    this.limited=!ground && available<g*(this.limited ? 1.09:1.035);
    if(this.speedBrake && !this.canExtend(s)){
      this.speedBrake=0;
      if(!ground)this.autoStowUntil=s.elapsed+3;
    }
    if(ground){
      motion.rolling(s,dt);
      // The upwind trucks can be loaded first. Let the struts settle
      // the roll over several frames instead of snapping the wings level.
      const settle=9;
      const slope=this.rollRate+settle*s.bank;
      const decay=Math.exp(-settle*dt);
      s.bank=(s.bank+slope*dt)*decay;
      this.rollRate=(this.rollRate-settle*slope*dt)*decay;
      if(Math.abs(s.bank)+Math.abs(this.rollRate)<.0001)s.bank=this.rollRate=0;
      this.pedalRate=0;
      this.commandedBank=0;
      const turn=c.rudderHeld || c.yaw ? c.yaw:c.roll;
      const limit=Math.min(1.02,Math.atan(74/Math.max(1,s.speed*s.speed)));
      s.steering=move(s.steering,-turn*limit,dt*.62);
      s.yaw+=dt*s.speed*Math.tan(s.steering)/(pivot-noseGear);
      const pull=clip(effort*.159+trimPitch,0,.159)*clip((speed/s.fuel.speedScale-63)/11,0,1);
      this.pitchToward(s,pull,dt,true);
    }else{
      s.steering=move(s.steering,0,dt*.62);
      // Reduce roll authority near the ground. An outboard nacelle is
      // only 1.9 metres clear of the runway at a 25.7 metre lateral arm.
      const limit=bankLimit(s.height);
      // Integrate damped roll from differential lift. The speed schedule
      // approximates dynamic pressure at low speed and limits the response
      // at cruise. A stick reversal cannot reverse angular velocity.
      const authority=clip(density*speed*speed/5000,0,1.06);
      // Integrate the pilot's requested rate independently of the delayed
      // airframe response, so equal opposite inputs cancel on release.
      const hold=Math.min(33*Math.PI/180,Math.max(0,s.height-8)*.014);
      if(this.aligning){
        // Bank slightly into wind while the rudder straightens the
        // nose. Use the same lagged ailerons and spoilers as the pilot.
        this.commandedBank=(s.alder || s.eastbound ? .004:-.004)*this.finalWind;
      }else if(Math.abs(c.roll)>.01){
        const request=this.commandedBank-c.roll*.224*authority*dt;
        // Bound accumulated demand if prolonged braking limits the
        // available spoiler differential or the aircraft is slow.
        this.commandedBank=clip(clip(request,s.bank-.22,s.bank+.22),-limit,limit);
      }else this.commandedBank=clip(this.commandedBank,-hold,hold);
      const steady=-.27*authority*rollMoment(s.controls,s.flaps);
      const tau=.115/Math.max(.65,Math.sqrt(authority));
      const delta=(steady-this.rollRate)*-Math.expm1(-dt/tau);
      const next=s.bank+steady*dt-tau*delta;
      this.rollRate+=delta;
      if(Math.abs(next)>limit && next*this.rollRate>0)this.rollRate=0;
      s.bank=move(s.bank,clip(next,-limit,limit),dt*.34);
      // The vertical tail responds to the actual deflection over this
      // step. Damp the extra yaw rate separately from the coordinated
      // turn. Steering on the runway is still set by the nose wheels.
      const rudder=.5*(previousRudder+s.controls.yaw);
      const pedalTarget=-.026*authority*rudder;
      const pedalTau=.21;
      const change=(pedalTarget-this.pedalRate)*-Math.expm1(-dt/pedalTau);
      const pedalTurn=dt*pedalTarget-pedalTau*change;
      s.yaw+=dt*g*Math.tan(s.bank)/Math.max(speed,40)+pedalTurn;
      motion.airborne(dt,pedalTurn);
      this.pedalRate+=change;
      // ATA 27 p.42. Compensate the lift loss as the actual panels
      // travel, excluding ground lift dump during the flare.
      const alpha=trimIncidence(s,q*s.controls.flightLift,this.path);
      const target=this.path+alpha+pitchAuthority*effort+trimPitch;
      this.pitchToward(s,clip(target,-.30,.284),dt,false);
    }
    const lift=liftCoefficient(s,s.pitch-this.path);
    this.unspoiledLoad=q*lift/g;
    const load=q*lift*s.controls.liftRemaining;
    const accel=acceleration(s,speed,density,q,lift)-g*Math.sin(this.path)-s.brakes.decel;
    s.speed=this.park ? 0:Math.max(0,s.speed+accel*dt);
    this.stall=!ground && q*limitCL*Math.cos(s.bank)<g*1.12;
    const flying=!ground || (s.pitch>.035 && load>g && !this.reverse && !this.park);
    if(flying){
      if(ground){
        motion.release(s);
        this.touchdown=undefined;
      }
      const normal=load*Math.cos(s.bank)-g*Math.cos(this.path);
      this.path=clip(this.path+dt*normal/Math.max(40,s.speed),-.52,.31);
    }
    const along=s.speed*Math.cos(this.path);
    if(flying){
      s.u+=dt*(motion.east*kt-along*Math.sin(s.yaw+motion.slip));
      s.v+=dt*(motion.south*kt-along*Math.cos(s.yaw+motion.slip));
    }else{
      s.u+=dt*(motion.lateral*Math.cos(s.yaw)-along*Math.sin(s.yaw));
      s.v-=dt*(motion.lateral*Math.sin(s.yaw)+along*Math.cos(s.yaw));
    }
    s.height=Math.max(0,s.height+dt*s.speed*Math.sin(this.path));
    s.climbRate=s.height>0 ? s.speed*Math.sin(this.path):0;
    if(!s.height){
      if(flying){
        this.touchdown=Math.round(-s.speed*Math.sin(this.path)*196.85);
        this.flareActive=false;
        motion.contact(s,along);
        this.finalWind=0;this.aligning=false;
        if(s.gear!==1)this.failed="Gear-up landing";
        else if(this.touchdown>800)this.failed="Hard landing";
        else if(Math.abs(s.bank)>.074)this.failed="Engine strike";
        else if(s.pitch>.196)this.failed="Tail strike";
        this.path=0;
      }
      // Preserve grass rollout and the optional tow on either airfield.
      if(!this.failed && (s.alder ? inWater(s.v,-s.u):!onAirportIsland(s.u,s.v)))this.failed="Water contact";
    }
  }
}
