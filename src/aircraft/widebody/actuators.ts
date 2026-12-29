import {droop} from "./highLift";
import {DampedMode} from "./dampedMode";
import {aileronThrow,gustLoads,OuterWing,outerRatio,reliefTarget,wingLoad} from "./wingLoad";
import {engines} from "./dimensions";
import {EngineSupport} from "./pylon";
import {flightLiftLoss,flightStroke,SpoilerBank} from "./spoilerDrive";
import {Elevators,trimRate} from "./elevators";
import {SurfaceServo} from "./surfaceServo";
import {ReverseDrive,sleeveRate} from "./reverseDrive";
import {rudderDegrees,rudderRate} from "./rudder";
import type {Circuit} from "./circuit";

const clamp=(v:number,a=-1,b=1)=>Math.max(a,Math.min(b,v));
const slew=(v:number,to:number,rate:number)=>v+clamp(to-v,-rate,rate);
export const rollRate=2.87;
// FAA A58NM p.5. The panel reads positive nose up. In our aft-positive
// body frame this lowers the leading edge about the rear spar.
export const trimDown=-2,trimUp=10;
export {elevatorDegrees} from "./elevators";
export {rudderDegrees};

// Control demands are normalized. Flex is tip displacement in metres,
// relative to the unloaded aircraft, rather than a clock-driven animation.
export class Actuators{
  roll=0;
  middleRoll=0;
  // Airbus Safety First 14, flight-test tuning below 300 kt. Keep
  // 350 ms of the inboard response at 10 ms spacing, including the
  // current endpoint. Do not delay common droop or ground lift dump.
  private history=new Float64Array(36);
  private cursor=0;
  private phase=0;
  readonly elevators=new Elevators();
  get pitch(){return this.elevators.command;}
  set pitch(value:number){this.elevators.command=value;}
  stabilizer=0;
  trimTravel=0;
  // The upper and lower blades share a pedal order. Keep the joint
  // sealed and measure their common motion, including reversals.
  readonly rudder=new SurfaceServo(-30,30);
  get yaw(){return this.rudder.angle/30;}
  set yaw(value:number){this.rudder.angle=rudderDegrees(value);this.rudder.rate=0;}
  moveRudder(order:number,dt:number){
    this.rudder.move(rudderDegrees(clamp(order)),rudderRate,dt);
  }
  private port=new SpoilerBank();
  private starboard=new SpoilerBank();
  dump=0;
  brakeLever=0;
  private leftDrive=new ReverseDrive(sleeveRate);
  private rightDrive=new ReverseDrive(sleeveRate*.97);
  sleeve(i:number){return i===1 ? this.leftDrive:i===2 ? this.rightDrive:undefined;}
  // The shared throttle stays inhibited until both sleeves are stowed.
  get reversers(){return (this.leftDrive.position+this.rightDrive.position)*.5;}
  set reversers(value:number){
    for(const drive of [this.leftDrive,this.rightDrive]){
      drive.position=value;
      drive.rate=drive.strike=0;
    }
  }
  readonly mounts=engines.map((engine,i)=>new EngineSupport(engine,i));
  // Retain the spring and damping constants of both modes. The damped
  // angular frequency is sqrt(stiffness - (damping / 2)^2).
  private bending=new DampedMode(3.25,Math.sqrt(30-3.25**2));
  private rocking=new DampedMode(3.55,Math.sqrt(44-3.55**2));
  private lastTip=0;
  private lastSplit=0;
  get flex(){return this.bending.position;}
  set flex(y:number){this.bending.position=this.lastTip=y;}
  relief=0;
  private sensedLoad=1;
  get loadFactor(){return this.sensedLoad;}
  private leftTip=new OuterWing(1);
  private rightTip=new OuterWing(-1);

  trimTo(setting:number,dt:number){
    // The actuator moves much more slowly than the elevator servos.
    // Travel rate is estimated, even when playback is accelerated.
    const next=slew(this.stabilizer,clamp(setting,trimDown,trimUp),dt*trimRate);
    this.trimTravel+=Math.abs(next-this.stabilizer);
    this.stabilizer=next;
  }

  // The inner pair sees only symmetric demands. Use its physical
  // response for the common lift, drag and buffet terms.
  get spoilers(){return (this.port.positions[0]+this.port.positions[1])*.5;}
  // The flight setting removes less lift than steep ground deployment.
  // This estimated loss also drives pitch compensation.
  private brakingInFlight=false;
  get flightLift(){return this.brakingInFlight ? 1-flightLiftLoss*this.spoilers:1;}
  get liftRemaining(){return this.brakingInFlight ? this.flightLift:1-.68*this.spoilers-.12*this.dump;}
  get spoilerRevision(){return this.port.revision+this.starboard.revision;}
  raised(z:number){return (z<0 ? this.starboard:this.port).open;}
  panelMean(z:number){
    const positions=(z<0 ? this.starboard:this.port).positions;
    let sum=0;
    for(const position of positions)sum+=position;
    return sum/positions.length;
  }
  spoiler(z:number,index=8){return (z<0 ? this.starboard:this.port).positions[index-1];}
  spoilerTravel(z:number,index:number){return (z<0 ? this.starboard:this.port).travel[index-1];}
  moveSpoilers(brake:number,dt:number){
    this.port.advance(-this.roll,brake,this.relief,dt,this.brakingInFlight);
    this.starboard.advance(this.roll,brake,this.relief,dt,this.brakingInFlight);
  }
  aileron(side:number,index:number,flaps:number){
    const roll=index===1 ? this.middleRoll:index===2 ? outerRatio*this.roll:this.roll;
    // Common upward travel takes only the authority left after roll.
    const liftOff=this.relief*(.105+.019*index)*(1-Math.abs(roll));
    const normal=-roll*side*aileronThrow-droop(flaps)+liftOff;
    return normal+this.dump*(.43-normal);
  }
  tip(z:number){
    return this.flex+(z<0 ? -this.rocking.position:this.rocking.position);
  }
  tipRate(z:number){
    return this.bending.rate+(z<0 ? -this.rocking.rate:this.rocking.rate);
  }
  twist(z:number){
    return (z<0 ? this.rightTip:this.leftTip).torsion.position;
  }
  outerBend(z:number){
    return (z<0 ? this.rightTip:this.leftTip).bend.position;
  }

  private rollCommand(target:number,dt:number){
    const start=this.roll;
    this.roll=slew(start,target,dt*rollRate);
    const elapsed=this.phase+dt*100;
    const steps=Math.floor(elapsed+1e-9);
    for(let i=1;i<=steps;i++){
      this.cursor=(this.cursor+1)%this.history.length;
      this.history[this.cursor]=slew(start,target,(i-this.phase)*rollRate/100);
    }
    this.phase=Math.max(0,elapsed-steps);
    const first=(this.cursor+1)%this.history.length;
    const a=this.history[first],b=this.history[(first+1)%this.history.length];
    this.middleRoll=a+(b-a)*this.phase;
  }

  advance(s:Circuit,dt:number,oldPitch:number,oldBank:number,oldClimb:number,rain=0){
    if(dt<1e-7)return;
    const f=s.manual,c=f?.inputs,flying=s.height>0;
    const bankRate=(s.bank-oldBank)/dt,pitchRate=(s.pitch-oldPitch)/dt;
    // The guided circuit uses the actual rate of turn entry and recovery.
    // A held bank needs little aileron once established.
    const check=s.check.axis ? s.check:undefined;
    const roll=f ? f.rollOrder(s):check?.roll??-bankRate*4.8;
    // Guided trim follows configuration and sustained angle of attack.
    // Leave fast rotation and flare inputs on the four elevators.
    if(!f){
      const alpha=flying ? s.pitch-Math.atan2(s.climbRate,s.airspeed):0;
      const trim=s.phase==="land" || s.phase==="exit" ? 0:3.5*s.flaps+clamp(alpha*19,-1,2);
      this.trimTo(Math.round(trim*4)/4,dt);
    }
    // Manual flight has already integrated the stroke alongside pitch.
    if(!c)this.elevators.advance(check?.pitch??(pitchRate*13+s.pitch*1.31-(flying ? this.stabilizer*.022:0)),dt);
    if(!c)this.moveRudder(check?.yaw??(flying ? .26*roll:-s.steering),dt);
    this.rollCommand(clamp(roll),dt);
    this.leftDrive.advance(dt,s.reverseSelected,!flying,s.n1[1]);
    this.rightDrive.advance(dt,s.reverseSelected,!flying,s.n1[2]);
    // ATA 27 p.44. The aft body trucks can touch before the wing gear.
    // Begin the partial command on either kind of main truck. All six
    // ailerons share it, independently of the delayed centre roll order.
    // Full travel requires all four. Rates and fractions are estimates.
    const selected=f ? f.groundSpoilers(s):s.phase==="land" || s.phase==="flare";
    const {wingContacts,bodyContacts}=s.gearState;
    const armed=selected && s.gear===1 && s.speed>12;
    const full=armed && wingContacts===2 && bodyContacts===2;
    const partial=armed && !full && wingContacts+bodyContacts>0;
    this.brakingInFlight=flying && !full && !partial && !this.dump;
    this.brakeLever=slew(this.brakeLever,f?.handle(s)??0,dt*4.6);
    const brakes=full ? 1:partial ? .28:flying ? this.brakeLever*flightStroke:0;
    this.dump=slew(this.dump,full ? 1:partial ? .29:0,dt*(partial ? .78:1.47));

    const load=wingLoad(s,oldClimb,dt);
    const gust=gustLoads(s,rain);
    // Filter one-step changes in vertical velocity at a guided phase
    // boundary. A sustained manoeuvre or gust still loads the outer wing.
    if(flying)this.sensedLoad+=(load+gust.common-this.sensedLoad)*(1-Math.exp(-dt/.17));
    else this.sensedLoad=1;
    this.relief=slew(this.relief,reliefTarget(s,this.sensedLoad),dt*2.45);
    this.moveSpoilers(brakes,dt);
    // Use the actual actuator positions, including the spoiler dead band.
    // Scale lateral loads with dynamic pressure, fading out at taxi speed.
    const pressure=clamp((s.airspeed**2-22**2)*Math.exp(-s.height/9700)/6800,0,1.28);
    const common=Math.min(this.spoiler(1),this.spoiler(-1));
    const port=this.spoiler(1)-common,starboard=this.spoiler(-1)-common;
    // In free flight the acceleration already includes the spoiler loss.
    // Start with the same section lift as the flight model to avoid
    // subtracting it again when the surfaces extend.
    const available=f && flying ? clamp(f.unspoiledLoad,-.5,2.5):load;
    const relieved=available+gust.common-.085*this.relief;
    // Acceleration is measured in g. Recover the actual aerodynamic
    // force before applying spar compliance. The fuel moment still
    // acts downwards when the spoilers are extended on the runway.
    const tip=s.fuel.sag+1.85*s.fuel.ratio*relieved*this.liftRemaining-pressure*.22*(port+starboard);
    // Base excitation enters as a velocity change. Let the same damped
    // wing respond to the pavement, weight transfer and the first gust.
    const pavement=s.gearState.pavement;
    const v=this.bending.rate,splitRate=this.rocking.rate;
    // Surface positions are sampled at the end of each step. Use the
    // midpoint load during travel, but apply axle impulses just once.
    this.bending.advance((this.lastTip+tip)*.5,dt,pavement.common);
    this.lastTip=tip;

    // A separate damped response allows the two sides to rebound through
    // neutral on release. A steady bank in smooth air stays symmetric.
    const split=pressure*(.29*(.6*this.roll+.4*this.middleRoll)+.22*(starboard-port))+1.85*s.fuel.ratio*gust.split;
    this.rocking.advance((this.lastSplit+split)*.5,dt,pavement.split);
    this.lastSplit=split;
    const commonChange=this.bending.rate-v,splitChange=this.rocking.rate-splitRate;
    this.leftTip.advance(this,s.flaps,pressure,dt,commonChange+splitChange);
    this.rightTip.advance(this,s.flaps,pressure,dt,commonChange-splitChange);
    for(let i=0;i<this.mounts.length;i++){
      const side=Math.sign(engines[i].z);
      this.mounts[i].advance(dt,s.n1[i],this.sleeve(i)?.position??0,
        commonChange+side*splitChange,pavement.common+side*pavement.split);
    }
  }
}
