import type {Circuit} from "./circuit";
import {fullRollSpoiler} from "./spoilerDrive";
import {elevatorDegrees} from "./elevators";
import {rudderDegrees} from "./rudder";

// The captain holds each input until the actual surfaces reach their
// stops and the monitoring pilot has time to check them. Motion and
// dwell times are estimates. The pedal test leaves the tiller alone.
const sequence=[
  ["pitch",1,"Full up"],["pitch",-1,"Full down"],["pitch",0,"Neutral"],
  ["roll",-1,"Full left"],["roll",1,"Full right"],["roll",0,"Neutral"],
  ["yaw",-1,"Full left"],["yaw",1,"Full right"],["yaw",0,"Neutral"],
] as const;

export class ControlCheck{
  private stage=-1;
  private held=0;
  private input=0;
  get axis(){return sequence[this.stage]?.[0];}
  get target(){return sequence[this.stage]?.[1];}
  get label(){return sequence[this.stage]?.[2];}
  get reached(){return this.held>0;}
  get done(){return this.stage===sequence.length;}
  get pitch(){return this.axis==="pitch" ? this.input:0;}
  get roll(){return this.axis==="roll" ? this.input:0;}
  get yaw(){return this.axis==="yaw" ? this.input:0;}

  advance(s:Circuit,dt:number){
    if(this.done)return;
    if(s.phase!=="idle" && s.phase!=="taxi"){
      if(this.axis)this.cancel();
      return;
    }
    const h=s.highLift;
    if(this.stage<0){
      if(h.lever!==2 || h.flap!==h.flapTarget || h.slat!==h.slatTarget)return;
      this.stage=0;
    }
    const step=dt*(this.axis==="yaw" ? 1.94:2.35);
    const delta=this.target-this.input;
    this.input=Math.abs(delta)<=step ? this.target:this.input+Math.sign(delta)*step;
    if(this.input!==this.target || !this.atStop(s)){this.held=0;return;}
    this.held+=dt;
    if(this.held>=(this.target ? .92:.72)){
      this.stage++;
      this.held=0;
    }
  }
  private atStop({controls:c}:Circuit){
    if(this.axis==="pitch")return c.elevators.drives.every(d=>d.angle===elevatorDegrees(this.target) && !d.rate);
    if(this.axis==="yaw")return c.rudder.angle===rudderDegrees(this.target) && !c.rudder.rate;
    // The centre ailerons lag, and a returning spoiler can take longer
    // still. Wait for both banks, including the wing just unloaded.
    if(c.roll!==this.target || c.middleRoll!==this.target)return false;
    // The two-segment roll mixer can differ from its nominal limit
    // by a few floating-point bits at maximum input.
    for(let i=1;i<=8;i++){
      const raised=fullRollSpoiler(i);
      if(Math.abs(c.spoiler(-1,i)-(this.target>0 ? raised:0))>1e-7 ||
         Math.abs(c.spoiler(1,i)-(this.target<0 ? raised:0))>1e-7)return false;
    }
    return true;
  }
  cancel(){
    this.stage=-1;
    this.input=this.held=0;
  }
}
