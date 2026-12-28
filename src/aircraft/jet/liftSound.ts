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

// Synthesize the gearbox and the much softer hydraulic travel separately.
// The shaped noise shares the engines' buffer. Only a moving device owns
// sources, including the short run-down after its last moving sample.
function mechanism(ctx:BaseAudioContext,out:AudioNode,noise:AudioBuffer,slat:boolean){
  const pan=ctx.createStereoPanner(),bus=ctx.createGain();
  bus.gain.value=0;
  bus.connect(pan).connect(out);
  const tune=(p:AudioParam,value:number,tau=.039)=>p.setTargetAtTime(value,ctx.currentTime,tau);
  function wash(hz:number,q:number){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    source.buffer=noise;source.loop=true;
    filter.type="bandpass";filter.frequency.value=hz;filter.Q.value=q;
    source.connect(filter);
    source.start(ctx.currentTime,Math.random()*noise.duration);
    return {source,filter};
  }
  // A short, damped impact as the load comes onto the drive or seats.
  function catchLoad(seated:boolean){
    const {source,filter}=wash((slat ? 408:243)*(seated ? 1:1.42),1.4);
    const at=ctx.currentTime,g=ctx.createGain();
    g.gain.value=0;
    g.gain.linearRampToValueAtTime(seated ? .8:.61,at+.009);
    g.gain.exponentialRampToValueAtTime(.0001,at+.32);
    filter.connect(g).connect(bus);
    const ring=ctx.createBiquadFilter();
    ring.type="bandpass";ring.frequency.value=slat ? 166:112;ring.Q.value=9;
    source.connect(ring).connect(g);
    source.stop(at+.33);
  }
  let shape:PeriodicWave|undefined;
  function spin(sign:number){
    const at=ctx.currentTime,volume=ctx.createGain(),motor=ctx.createOscillator();
    const flutter=ctx.createOscillator(),depth=ctx.createGain(),tone=ctx.createGain();
    const body=wash(slat ? 960:440,slat ? 1.3:2.7);
    const friction=wash(slat ? 2590:1820,.86),high=ctx.createGain();
    high.gain.value=slat ? .29:.19;
    friction.filter.connect(high).connect(volume);
    const ripple=ctx.createOscillator(),strain=ctx.createGain(),load=ctx.createGain();
    ripple.frequency.value=slat ? 3.5:7;
    strain.gain.value=slat ? .056:.31;
    ripple.connect(strain).connect(load.gain);
    body.filter.connect(load).connect(volume);
    // A low shaft note with a small gear-mesh component and speed ripple.
    // Keep the hydraulic piston mostly broadband.
    if(!shape){
      const harmonics=new Float32Array(slat ? [0,1,.45,.03,.08]:
        [0,.32,.24,.16,.41,.04,.24,.07,.04,.095,.03,.13,.05]);
      shape=ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics);
    }
    motor.setPeriodicWave(shape);
    motor.frequency.value=slat ? 117:57;
    flutter.frequency.value=7;
    depth.gain.value=slat ? 29:14;
    flutter.connect(depth).connect(motor.detune);
    tone.gain.value=slat ? .035:.088;
    motor.connect(tone).connect(volume);
    volume.gain.value=0;volume.connect(bus);
    motor.start(at);flutter.start(at);ripple.start(at);
    return {sign,run(speed:number){
      const hz=(slat ? 184+speed*41:62+speed*27)*(sign>0 ? 1:.94);
      tune(motor.frequency,hz,.129);
      tune(ripple.frequency,slat ? 3.5:8*speed);
      tune(flutter.frequency,1+speed*1.5);
      tune(body.filter.frequency,hz*(slat ? 4.8:3.8));
      tune(volume.gain,slat ? .42:.56+speed*.13,.048);
    },stop(){
      tune(motor.frequency,slat ? 127:46,.061);
      tune(volume.gain,0,.046);
      for(const n of [motor,flutter,ripple,body.source,friction.source])n.stop(ctx.currentTime+.32);
    }};
  }
  let voice:ReturnType<typeof spin>|undefined;
  function release(){
    voice?.stop();
    voice=undefined;
    tune(bus.gain,0,.018);
  }
  function move(sign:number,speed:number,s:Jet,eye:Listener,mode:Perspective){
    if(!sign && !voice)return;
    const mix=wingSource(s,eye,mode,slat);
    tune(pan.pan,mix.pan);
    tune(bus.gain,mix.level,.021);
    if(voice && voice.sign!==sign){
      voice.stop();
      voice=undefined;
      catchLoad(!sign);
    }else if(!voice)catchLoad(false);
    if(sign){
      voice??=spin(sign);
      voice.run(speed);
    }
  }
  return {move,release};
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
