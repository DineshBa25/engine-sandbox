import {droop} from "./highLift";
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
  dump=0;
  reversers=0;
  flex=0;
  private velocity=0;
  private differential=0;
  private differentialRate=0;

  // Positive Z is port. A right roll raises the starboard spoilers and
  // ailerons, unloading that wing while the port ailerons add lift.
  spoiler(z:number,index=8){
    // Panels 1 and 2 are speed brakes and ground spoilers only.
    if(index<=2)return this.spoilers;
    return Math.max(this.spoilers,Math.max(0,-Math.sign(z)*this.roll-.085)*.65);
  }
  aileron(side:number,index:number,flaps:number){
    const normal=-this.roll*side*(.42-.028*index)-droop(flaps);
    return normal+this.dump*(.43-normal);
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
    // On release, keep the cascade exposed during fan rundown.
    // A new deployment while cancelling a stow continues from that pose.
    const unloading=this.reversers===1 && !flying && Math.max(s.n1[1],s.n1[2])>36;
    this.reversers=slew(this.reversers,s.reverseSelected || unloading ? 1:0,dt*.58);
    // A380 phased lift dumping. On an uneven arrival one wing truck can
    // touch well before the other. Wait for load on both sides before
    // commanding all six ailerons up. Releasing reverse alone keeps the
    // surfaces up until taxi speed. Advancing power cancels the command.
    const selected=f ? f.reverse || (f.throttle<.13 && (f.touchdown!==undefined ||
      s.climbRate<0 || (f.throttle<.07 && f.inputs.brakes>.5))) : s.phase==="land" || s.phase==="flare";
    const {wingContacts,bodyContacts}=s.gearState;
    const armed=selected && s.gear===1 && s.speed>12;
    const full=armed && wingContacts===2 && bodyContacts===2;
    const partial=armed && !full && wingContacts>0;
    const brakes=Math.max(flying ? (c?.brakes??0)*.51:0,full ? 1:partial ? .28:0);
    this.spoilers=slew(this.spoilers,brakes,dt*(partial ? .64:brakes ? 1.7:1.24));
    this.dump=slew(this.dump,full && this.spoilers>.16 ? 1:0,dt*1.47);

    const load=flying ? (1+clamp((s.climbRate-oldClimb)/(dt*9.81),-.65,.8))/Math.cos(s.bank):
      clamp((s.airspeed/88)**2,0,1)*(.51+s.pitch*3.38);
    // Use the actual actuator positions, including the spoiler dead band.
    // Scale lateral loads with dynamic pressure, fading out at taxi speed.
    const pressure=clamp((s.airspeed**2-22**2)*Math.exp(-s.height/9700)/6800,0,1.28);
    const port=this.spoiler(1)-this.spoilers,starboard=this.spoiler(-1)-this.spoilers;
    const tip=1.85*load*(1-.86*this.spoilers-.12*this.dump)-pressure*.22*(port+starboard);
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
