import type {Circuit} from "./circuit";
import {inboard} from "./fan";

// Store the state driving each voice, not Web Audio samples. Flyby can
// change listening sites or run at 10x without changing the audio clock.
export class EngineSample{
  time=0;
  n1=0;
  n2=0;
  n3=0;
  starter=false;
  starterSpeed=0;
  air=0;
  lit=false;
  fire=0;
  reverse=0;
  airspeed=0;
  height=0;

  capture(s:Circuit,i:number){
    const core=s.cores[i];
    this.time=s.elapsed;
    this.n1=s.n1[i];
    this.n2=core.n2;
    this.n3=core.n3;
    this.starter=core.starter;
    this.starterSpeed=core.starterSpeed;
    this.air=core.air;
    this.lit=core.lit;
    this.fire=core.fire;
    this.reverse=inboard(i) ? s.controls.reversers:0;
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
    this.starter=a.starter;
    this.starterSpeed=a.starterSpeed+(b.starterSpeed-a.starterSpeed)*f;
    this.air=a.air+(b.air-a.air)*f;
    this.lit=a.lit;
    // Interpolating towards the first flame would play a burst before ignition.
    this.fire=a.lit===b.lit ? a.fire+(b.fire-a.fire)*f:a.fire;
    this.reverse=a.reverse+(b.reverse-a.reverse)*f;
    this.airspeed=a.airspeed+(b.airspeed-a.airspeed)*f;
    this.height=a.height+(b.height-a.height)*f;
    return this;
  }
}

// Keep about five seconds at 40 Hz, plus samples on discrete transitions.
// Sample in physics time so that switching to Flyby mid-start or after a
// mute has the same result as listening continuously from the ground.
const capacity=208;
export class EngineHistory{
  private count=0;
  private current=new EngineSample();
  private frames=Array.from({length:capacity},()=>Array.from({length:4},()=>new EngineSample()));

  record(s:Circuit){
    if(this.count){
      const last=this.frames[(this.count-1)%capacity];
      const dt=s.elapsed-last[0].time;
      if(dt<=0)return;
      if(dt<.025-1e-8 && s.cores.every((c,i)=>c.lit===last[i].lit && c.starter===last[i].starter))return;
    }
    const frame=this.frames[this.count++%capacity];
    for(let i=0;i<4;i++)frame[i].capture(s,i);
  }

  read(s:Circuit,i:number,delay:number,out:EngineSample){
    if(!this.count || delay<=0)return out.capture(s,i);
    const t=s.elapsed-delay;
    let lo=Math.max(0,this.count-capacity),hi=this.count;
    while(hi-lo>1){
      const mid=Math.floor((lo+hi)/2);
      if(this.frames[mid%capacity][i].time<=t)lo=mid;
      else hi=mid;
    }
    const a=this.frames[lo%capacity][i];
    const b=hi===this.count ? this.current.capture(s,i):this.frames[hi%capacity][i];
    return out.interpolate(a,b,Math.max(t,a.time));
  }
}
