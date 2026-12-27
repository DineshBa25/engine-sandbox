import { vehicles, isTestDrive, type VehicleModel } from "./vehicles";
import { testDrives } from "./testDrives";
import type { RoadMotion } from "./roadMotion";

const g=9.81;
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(x,hi));

// Approximate static front load fraction, CG height (m), dry coefficient,
// sprung frequency (Hz), and degrees of body roll per g.
const chassis:Record<VehicleModel,number[]>={
  sierra:[.56,.79,.86,1.24,5.2], integra:[.61,.51,.95,1.58,3.5],
  carrera:[.39,.46,1.1,1.9,2.2], mustang:[.54,.52,1,1.65,3.1],
  miata:[.51,.46,1,1.59,3.7], mini:[.62,.5,.99,1.72,3],
  runner:[.54,.79,.82,1.17,5.6], bronco:[.54,.8,.81,1.25,5.4],
  pickup:[.56,.76,.87,1.29,5], sienna:[.58,.64,.88,1.28,4.6],
  camry:[.6,.54,.93,1.46,3.8], prius:[.6,.54,.88,1.38,4],
};
export function chassisFor(model:VehicleModel) {
  const [front,cg,mu,hz,roll]=chassis[model];
  const preset=isTestDrive(model) ? testDrives[model]:undefined;
  const mass=preset?.mass ?? (model==="sierra" ? 2240:1410);
  return {front,cg,mu,hz,roll:roll*Math.PI/180,mass,frontDrive:preset?.frontDrive ?? model==="integra",
    drag:preset?.drag ?? (model==="sierra" ? .72:.39),...vehicles[model]};
}

export type Chassis=ReturnType<typeof chassisFor>;
export const steeringDefaults={lock:32,response:8,returnRate:1,authority:.45,gain:1.4};

function spring() {
  let rate=0;
  return {value:0,reset(){this.value=rate=0;},step(target:number,omega:number,h:number) {
    rate+=((target-this.value)*omega*omega-1.24*omega*rate)*h;
    this.value+=h*rate;
  }};
}

// Body frame: positive right, forward, and clockwise. The rear contact
// midpoint is the pose reference even when the tire slips at the rear.
export function handling(c:Chassis,motion:RoadMotion,halfTrack:number) {
  const L=c.wheelbase, b=L*c.front, a=L-b;
  const pitch=spring(),roll=spring(),heave=spring();
  const ride={pitch:0,roll:0,heave:0};
  let rack=0,side=0,yaw=0,ax=0,prevSpeed=0;
  const state={ride,lateral:0,slip:0,distance:0,drift:0,rotation:0,step,reset};
  function reset() {
    pitch.reset();roll.reset();heave.reset();
    ride.pitch=ride.roll=ride.heave=0;
    state.slip=state.lateral=state.distance=state.drift=state.rotation=0;
    rack=side=yaw=ax=prevSpeed=0;
    motion.turn(0,1);
  }
  function step(dt:number,speed:number,key:number,grip:number,tune=steeringDefaults,roadFront=0,roadRear=0,grade=0) {
    const steps=Math.max(1,Math.ceil(dt*150)),h=dt/steps;
    // The force at the contact patches pitches the springs. Gravity along
    // the slope and aerodynamic drag at CG height change speed independently.
    const accel=dt>0 ? clamp((speed-prevSpeed)/dt+g*grade+c.drag*speed*Math.abs(speed)/c.mass,-12,12):0;
    const normal=g*Math.sqrt(1-grade*grade);
    prevSpeed=speed;
    const limit=c.mu*g*grip;
    const lock=tune.lock*Math.PI/180;
    const demand=(3.5+7*tune.authority)*tune.gain/1.4;
    // Reserve some slip angle for cornering, tapering seamlessly from parking lock.
    const angle=Math.atan(Math.tan(lock)*tune.gain);
    const cap=Math.atan(L*demand/(speed*speed+1))+.024*demand/g;
    // Reverse stays kinematic. Limit its curvature by available wet/dry grip.
    const kinematicCap=speed<0 ? Math.atan2(L*limit,speed*speed):angle;
    const target=Math.min(angle/Math.pow(1+(angle/cap)**4,.25),kinematicCap);
    const response=tune.response/8;
    state.distance=state.drift=state.rotation=0;
    for(let i=0;i<steps;i++) {
      const change=(key-rack);
      const rate=(key===0 || key*rack<0 ? 3.85*tune.returnRate:2.05)*response;
      rack+=clamp(change,-rate*h,rate*h);
      const input=rack*(.56+.44*Math.abs(rack));
      motion.turn(input*target,1);
      const delta=-motion.steer;
      ax+=(accel-ax)*(1-Math.exp(-16*h));
      const u=speed*motion.travel;
      // The parking model also contributes through the low-speed blend.
      // Keep that demand on the same surface as the axle forces.
      const maxYaw=limit/Math.max(.01,Math.abs(u));
      const desired=clamp(u*Math.tan(delta)/L,-maxYaw,maxYaw);
      const blend=clamp((u-3.5)/4,0,1);
      let lateral=u*desired;
      state.slip=0;
      if(blend>0) {
        const front=clamp(c.front-ax*c.cg/(L*normal),.2,.83);
        const slipF=delta-Math.atan2(side+a*yaw,u);
        const slipR=-Math.atan2(side-b*yaw,u);
        state.slip=blend*Math.max(Math.abs(slipF),Math.abs(slipR));
        // Force per unit mass; share the friction circle with the driven
        // axle under power, and both axles in proportion to load under ABS.
        const bias=ax<0 ? front:c.frontDrive ? 1:0;
        function tire(slip:number,load:number,stiffness:number,drive:number) {
          const available=Math.sqrt(Math.max(.01,(load*limit)**2-(ax*drive)**2));
          return available*Math.tanh(stiffness*g*slip/available);
        }
        const f=tire(slipF,front,10*c.front,bias)*Math.cos(delta);
        const r=tire(slipR,1-front,14*(1-c.front),1-bias);
        const sum=f+r;
        side+=(sum-u*yaw)*h;
        yaw+=(a*f-b*r)/(.245*L*L)*h;
        // Stability control limits a developing spin under combined inputs.
        yaw=clamp(yaw,-maxYaw,maxYaw);
        side=clamp(side,-.13*u,.13*u);
        lateral+=(sum-lateral)*blend;
      }
      if(blend<1) {
        const weight=blend===0 ? 1:1-Math.exp(-50*(1-blend)*h);
        yaw+=(desired-yaw)*weight;
        side+=(b*desired-side)*weight;
      }
      state.lateral=lateral;
      // Project each hub velocity onto its wheel. Separate the contribution
      // from yaw because it also changes front-drive distance per wheel turn.
      if(blend>0) {
        const cl=Math.cos(motion.left.steer),sl=Math.sin(motion.left.steer);
        const cr=Math.cos(motion.right.steer),sr=Math.sin(motion.right.steer);
        const left=u*cl-side*sl,right=u*cr-side*sr;
        const kLeft=halfTrack*cl-a*sl,kRight=-halfTrack*cr-a*sr;
        if(c.frontDrive) {
          // Road speed is speed*u/mean where mean=base+k*yaw. Solve
          // |yaw| * road speed <= limit before normalizing wheel speeds.
          const sign=Math.sign(yaw);
          const denominator=speed*u-limit*sign*(kLeft+kRight)/2;
          if(denominator>0)yaw=sign*Math.min(Math.abs(yaw),limit*(left+right)/(2*denominator));
        }
        const fl=left+kLeft*yaw,fr=right+kRight*yaw;
        const mean=c.frontDrive ? (fl+fr)/2:u;
        motion.left.front=fl/mean;motion.right.front=fr/mean;
        motion.left.rear=(u+yaw*halfTrack)/mean;motion.right.rear=(u-yaw*halfTrack)/mean;
        motion.travel=u/mean;
      }
      const rearSlip=side-b*yaw;
      state.distance+=speed*motion.travel*h;
      state.drift+=rearSlip*h;
      state.rotation+=yaw*h;
      const omega=2*Math.PI*c.hz;
      roll.step(c.roll*lateral/g,omega*1.16,h);
      pitch.step((roadRear-roadFront)/L-ax*c.cg/(omega**2*.25*L*L),omega*1.15,h);
      heave.step((roadFront+roadRear)/2,omega,h);
    }
    ride.roll=roll.value;ride.pitch=pitch.value;ride.heave=heave.value;
    return state;
  }
  return state;
}
