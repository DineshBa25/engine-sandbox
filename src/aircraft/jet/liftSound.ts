import {liftDrive} from "../liftDrive";
import {clamp} from "./engines";
import type {Jet} from "./flight";
import {fowlerTravel,leadingRate,screwLead} from "./highLift";
import type {Listener,Perspective} from "./sound";

// Approximate paired sources in the two wing roots. Compute pan in the
// listener's frame so looking across the aisle also turns the sound field.
export function wingSource(s:Jet,eye:Listener,mode:Perspective,slat:boolean){
  const c=Math.cos(s.heading),d=Math.sin(s.heading);
  const station=slat ? -1.97:1.6,span=slat ? 6.5:4.95;
  const x=s.x-eye.x+station*c,z=s.z-eye.z+station*d;
  const y=s.height+2.3-eye.height;
  const left=Math.hypot(x-span*d,y,z+span*c);
  const right=Math.hypot(x+span*d,y,z-span*c);
  const a=1/(1+left*left),b=1/(1+right*right);
  const offset=span*(a-b)/(a+b);
  const side=Math.sin(eye.heading)*(x-offset*d)-Math.cos(eye.heading)*(z+offset*c);
  const range=Math.min(left,right);
  const transfer=mode==="pilot" ? .32:mode==="front" || mode==="aft" ? .72:1;
  return {pan:clamp(side/Math.max(1,range),-.88,.88)*transfer,
    level:transfer*5.4/(range+3.8)};
}

function mechanism(ctx:BaseAudioContext,out:AudioNode,noise:AudioBuffer,slat:boolean){
  return liftDrive(ctx,out,noise,slat,(s:Jet,eye:Listener,mode:Perspective)=>wingSource(s,eye,mode,slat));
}

export function liftSound(ctx:BaseAudioContext,out:AudioNode,noise:AudioBuffer){
  let flap:ReturnType<typeof mechanism>|undefined,slat:ReturnType<typeof mechanism>|undefined;
  let jet:Jet|undefined,time=0,travel=0,leading=0;
  function reset(){
    if(!jet)return;
    jet=undefined;
    flap?.release();slat?.release();
  }
  function update(s:Jet,eye:Listener,mode:Perspective){
    const dt=s.elapsed-time,next=fowlerTravel(s.flapAngle);
    if(jet===s && dt===0)return;
    if(jet!==s || dt<0 || dt>.51){
      // A new flight, seek, or resume is not a sweep from the previous pose.
      reset();
    }else{
      // Use simulation seconds. Time compression shortens the cycle without
      // transposing the motor. Leading-edge travel can outlast the flap.
      const shift=next-travel,rise=s.leading-leading;
      if(shift)flap??=mechanism(ctx,out,noise,false);
      if(rise)slat??=mechanism(ctx,out,noise,true);
      flap?.move(Math.sign(shift),clamp(Math.abs(shift)/(screwLead*dt),0,1.8),s,eye,mode);
      slat?.move(Math.sign(rise),clamp(Math.abs(rise)/(leadingRate*dt)),s,eye,mode);
    }
    jet=s;time=s.elapsed;travel=next;leading=s.leading;
  }
  return {update,reset};
}
