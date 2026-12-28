import type {Circuit} from "./circuit";

const clamp=(v:number,a=-1,b=1)=>Math.max(a,Math.min(b,v));
const slew=(v:number,to:number,rate:number)=>v+clamp(to-v,-rate,rate);

// Control demands are normalized. Flex is tip displacement in metres,
// relative to the unloaded aircraft, rather than a clock-driven animation.
export class Actuators{
  roll=0;
  pitch=0;
  yaw=0;
  spoilers=0;
  reversers=0;
  flex=0;
  private velocity=0;
  private differential=0;
  private differentialRate=0;

  // Positive Z is port. A right roll raises the starboard spoilers and
  // ailerons, unloading that wing while the port ailerons add lift.
  spoiler(z:number){
    return Math.max(this.spoilers,Math.max(0,-Math.sign(z)*this.roll-.085)*.65);
  }
  tip(z:number){
    return this.flex+(z<0 ? -this.differential:this.differential);
  }

  advance(s:Circuit,dt:number,oldPitch:number,oldBank:number,oldClimb:number){
    if(dt<1e-7)return;
    const f=s.manual,c=f?.inputs,flying=s.height>0;
    const bankRate=(s.bank-oldBank)/dt,pitchRate=(s.pitch-oldPitch)/dt;
    // The guided circuit uses the actual rate of turn entry and recovery.
    // A held bank needs little aileron once established.
    const roll=c ? c.roll:-bankRate*4.8;
    const pitch=c ? c.pitch+(f?.trim??0)*.032:pitchRate*13+s.pitch*1.31;
    const yaw=c ? c.yaw:flying ? .26*roll:-s.steering;
    this.roll=slew(this.roll,clamp(roll),dt*2.87);
    this.pitch=slew(this.pitch,clamp(pitch),dt*2.3);
    this.yaw=slew(this.yaw,clamp(yaw),dt*2.4);
    const reverse=f ? f.reverse:s.phase==="land" && s.speed>32;
    this.reversers=slew(this.reversers,!flying && reverse ? 1:0,dt*.58);
    const liftDump=f ? (f.touchdown!==undefined && f.throttle<.13) || f.reverse ||
      (f.throttle<.07 && c!.brakes>.5):s.phase==="land";
    const brakes=flying ? (c?.brakes??0)*.51:liftDump && s.speed>12 ? 1:0;
    this.spoilers=slew(this.spoilers,brakes,dt*(brakes ? 1.7:1.24));

    const load=flying ? (1+clamp((s.climbRate-oldClimb)/(dt*9.81),-.65,.8))/Math.cos(s.bank):
      clamp((s.airspeed/88)**2,0,1)*(.51+s.pitch*3.38);
    // Use the actual actuator positions, including the spoiler dead band.
    // Scale lateral loads with dynamic pressure, fading out at taxi speed.
    const pressure=clamp((s.airspeed**2-22**2)*Math.exp(-s.height/9700)/6800,0,1.28);
    const port=this.spoiler(1)-this.spoilers,starboard=this.spoiler(-1)-this.spoilers;
    const tip=1.85*load*(1-.86*this.spoilers)-pressure*.22*(port+starboard);
    this.velocity+=dt*((tip-this.flex)*30-6.5*this.velocity);
    this.flex+=dt*this.velocity;
    if(Math.abs(this.velocity)+Math.abs(tip-this.flex)<.0001){this.flex=tip;this.velocity=0;}

    // A separate damped response allows the two sides to rebound through
    // neutral on release. A bank held without roll input stays symmetric.
    const split=pressure*(.29*this.roll+.22*(starboard-port));
    this.differentialRate+=dt*((split-this.differential)*44-7.1*this.differentialRate);
    this.differential+=dt*this.differentialRate;
    if(Math.abs(this.differentialRate)+Math.abs(split-this.differential)<.0001){
      this.differential=split;
      this.differentialRate=0;
    }
  }
}
