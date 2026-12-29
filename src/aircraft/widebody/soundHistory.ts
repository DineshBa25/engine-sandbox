import type {Circuit} from "./circuit";
import {trucks} from "./dimensions";

// Store the state driving each voice, not Web Audio samples. Flyby can
// change listening sites or run at 10x without changing the audio clock.
export class EngineSample{
  time=0;
  n1=0;
  n2=0;
  n3=0;
  pump=0;
  egt=15;
  starter=false;
  starterSpeed=0;
  air=0;
  lit=false;
  fire=0;
  flow=0;
  reverse=0;
  sleeveRate=0;
  sleeveStrike=0;
  airspeed=0;
  height=0;

  capture(s:Circuit,i:number){
    const core=s.cores[i];
    this.time=s.elapsed;
    this.n1=s.n1[i];
    this.n2=core.n2;
    this.n3=core.n3;
    this.pump=s.hydraulics.load(i);
    this.egt=core.egt;
    this.starter=core.starter;
    this.starterSpeed=core.starterSpeed;
    this.air=core.air;
    this.lit=core.lit;
    this.fire=core.fire;
    this.flow=s.fuel.flow[i];
    const drive=s.controls.sleeve(i);
    this.reverse=drive?.position??0;
    this.sleeveRate=drive?.rate??0;
    this.sleeveStrike=drive?.strike??0;
    this.airspeed=s.airspeed;
    this.height=s.height;
    return this;
  }

  interpolate(a:EngineSample,b:EngineSample,time:number){
    const f=b.time>a.time ? (time-a.time)/(b.time-a.time):0;
    this.time=time;
    this.n1=a.n1+(b.n1-a.n1)*f;
    this.n2=a.n2+(b.n2-a.n2)*f;
    this.n3=a.n3+(b.n3-a.n3)*f;
    this.pump=a.pump+(b.pump-a.pump)*f;
    this.egt=a.egt+(b.egt-a.egt)*f;
    this.starter=a.starter;
    this.starterSpeed=a.starterSpeed+(b.starterSpeed-a.starterSpeed)*f;
    this.air=a.air+(b.air-a.air)*f;
    this.lit=a.lit;
    // Interpolating towards the first flame would play a burst before ignition.
    this.fire=a.lit===b.lit ? a.fire+(b.fire-a.fire)*f:a.fire;
    this.flow=a.lit===b.lit ? a.flow+(b.flow-a.flow)*f:a.flow;
    this.reverse=a.reverse+(b.reverse-a.reverse)*f;
    this.sleeveRate=a.sleeveRate+(b.sleeveRate-a.sleeveRate)*f;
    // Do not fade up to an impact before the sleeve reaches its stop.
    this.sleeveStrike=b.sleeveStrike>a.sleeveStrike && f<1 ? a.sleeveStrike:
      a.sleeveStrike+(b.sleeveStrike-a.sleeveStrike)*f;
    this.airspeed=a.airspeed+(b.airspeed-a.airspeed)*f;
    this.height=a.height+(b.height-a.height)*f;
    return this;
  }
}

// Track all five legs. The main wheels share a rolling noise bed. The
// nose sits about 32 m closer to an observer ahead of the aircraft.
export class WheelSample{
  readonly impacts=new Float32Array(trucks.length);
  readonly edges=new Float32Array(trucks.length);
  time=0;
  rolling=0;
  wet=0;
  speed=0;
  airspeed=0;
  gear=0;
  distance=0;
  main=0;
  nose=0;
  mainJoint=0;
  noseJoint=0;
  mainGrass=0;
  noseGrass=0;
  mainBump=0;
  noseBump=0;
  mainSlip=0;
  noseSlip=0;
  noseDown=false;
  mainLoad=0;
  braking=0;
  noseLoad=0;
  mainRoll=0;
  noseRoll=0;

  capture(s:Circuit){
    const g=s.gearState,front=g.legs[0].axles[0];
    for(let i=0;i<g.legs.length;i++){
      this.impacts[i]=g.legs[i].impactEnergy;
      this.edges[i]=g.legs[i].edgeEnergy;
    }
    this.time=s.elapsed;
    this.rolling=g.mainRolling;
    this.wet=g.wet;
    this.speed=s.speed;
    this.airspeed=s.airspeed;
    this.gear=s.gear;
    this.distance=s.wheelDistance;
    this.main=g.mains;
    this.braking=s.brakes.decel;
    this.nose=g.nose;
    this.mainJoint=g.pavement.main;
    this.noseJoint=g.pavement.nose;
    this.noseGrass=Number(front.grass);
    this.mainBump=g.pavement.mainBump;
    this.noseBump=g.pavement.noseBump;
    // Side load makes the tread scrub even after the wheels have spun
    // up. Keep it separate from the longitudinal anti-skid measurement.
    const side=3.2*(s.manual?.motion.lateral??0);
    this.noseSlip=front.grass || !front.contact ? 0:side ? Math.hypot(front.slip,side):front.slip;
    this.noseDown=front.contact;
    // Share the actual tire compression and spin with the rolling
    // sound. A wheel can spin in free air or skid before it starts rolling.
    this.noseLoad=front.deflection/g.legs[0].squash;
    this.noseRoll=front.contact ? Math.abs(front.speed):0;
    let load=0,roll=0,soft=0,sliding=0;
    if(g.mainRolling)for(let i=1;i<g.legs.length;i++){
      const leg=g.legs[i];
      for(const axle of leg.axles){
        const force=axle.deflection/leg.squash;
        load+=force;
        roll+=force*Math.abs(axle.speed);
        // A single truck can straddle the edge. Only the rubber still
        // on asphalt squeals. Soft ground carries its own rolling noise.
        if(axle.grass)soft+=force;
        else if(axle.contact)sliding+=axle.slip*axle.slip+side*side;
      }
    }
    this.mainGrass=load ? soft/load:0;
    this.mainSlip=Math.sqrt(sliding/10);
    this.mainLoad=load/10;
    this.mainRoll=load ? roll/load:0;
    return this;
  }

  interpolate(a:WheelSample,b:WheelSample,time:number){
    const f=b.time>a.time ? (time-a.time)/(b.time-a.time):0;
    // Do not fade a new tire strike or squeal in before contact.
    const u=a.rolling===b.rolling ? f:0,n=a.noseDown===b.noseDown ? f:0;
    this.impacts.set(a.impacts);
    this.edges.set(a.edges);
    this.time=time;
    this.rolling=a.rolling;
    this.wet=a.wet+(b.wet-a.wet)*f;
    this.speed=a.speed+(b.speed-a.speed)*f;
    this.airspeed=a.airspeed+(b.airspeed-a.airspeed)*f;
    this.gear=a.gear+(b.gear-a.gear)*f;
    this.distance=a.distance+(b.distance-a.distance)*f;
    this.main=a.main+(b.main-a.main)*u;
    this.braking=a.braking+(b.braking-a.braking)*u;
    this.nose=a.nose+(b.nose-a.nose)*n;
    this.mainJoint=a.mainJoint+(b.mainJoint-a.mainJoint)*u;
    this.noseJoint=a.noseJoint+(b.noseJoint-a.noseJoint)*n;
    this.mainGrass=a.mainGrass+(b.mainGrass-a.mainGrass)*u;
    this.noseGrass=a.noseGrass+(b.noseGrass-a.noseGrass)*n;
    this.mainBump=a.mainBump+(b.mainBump-a.mainBump)*u;
    this.noseBump=a.noseBump+(b.noseBump-a.noseBump)*n;
    this.mainSlip=a.mainSlip+(b.mainSlip-a.mainSlip)*u;
    this.noseSlip=a.noseSlip+(b.noseSlip-a.noseSlip)*n;
    this.mainLoad=a.mainLoad+(b.mainLoad-a.mainLoad)*u;
    this.noseLoad=a.noseLoad+(b.noseLoad-a.noseLoad)*n;
    this.mainRoll=a.mainRoll+(b.mainRoll-a.mainRoll)*u;
    this.noseRoll=a.noseRoll+(b.noseRoll-a.noseRoll)*n;
    this.noseDown=a.noseDown;
    return this;
  }
}

// Keep about five seconds at 40 Hz, plus samples on discrete transitions.
// Sample in physics time so that switching to Flyby mid-start or after a
// mute has the same result as listening continuously from the ground.
const capacity=208;
export class SoundHistory{
  private count=0;
  private current=new EngineSample();
  private currentWheels=new WheelSample();
  private frames=Array.from({length:capacity},()=>({
    engines:Array.from({length:4},()=>new EngineSample()),wheels:new WheelSample()
  }));

  clear(){this.count=0;}
  record(s:Circuit){
    if(this.count){
      const last=this.frames[(this.count-1)%capacity];
      const dt=s.elapsed-last.wheels.time;
      if(dt<=0)return;
      if(dt<.025-1e-8 && last.wheels.noseDown===s.gearState.legs[0].axles[0].contact &&
        last.wheels.rolling===s.gearState.mainRolling &&
        s.cores.every((c,i)=>c.lit===last.engines[i].lit && c.starter===last.engines[i].starter))return;
    }
    const frame=this.frames[this.count++%capacity];
    frame.wheels.capture(s);
    for(let i=0;i<4;i++)frame.engines[i].capture(s,i);
  }

  private at(t:number){
    let lo=Math.max(0,this.count-capacity),hi=this.count;
    while(hi-lo>1){
      const mid=Math.floor((lo+hi)/2);
      if(this.frames[mid%capacity].wheels.time<=t)lo=mid;
      else hi=mid;
    }
    return lo;
  }

  engine(s:Circuit,i:number,delay:number,out:EngineSample){
    if(!this.count || delay<=0)return out.capture(s,i);
    const t=s.elapsed-delay,lo=this.at(t);
    const a=this.frames[lo%capacity].engines[i];
    const b=lo+1===this.count ? this.current.capture(s,i):this.frames[(lo+1)%capacity].engines[i];
    return out.interpolate(a,b,Math.max(t,a.time));
  }

  wheels(s:Circuit,delay:number,out:WheelSample){
    if(!this.count || delay<=0)return out.capture(s);
    const t=s.elapsed-delay,lo=this.at(t);
    const a=this.frames[lo%capacity].wheels;
    const b=lo+1===this.count ? this.currentWheels.capture(s):this.frames[(lo+1)%capacity].wheels;
    return out.interpolate(a,b,Math.max(t,a.time));
  }
}
