import type {Circuit} from "./circuit";

// A short contact followed by the latch and the quieter resonance of
// the quadrant. Frequencies, stereo spread and levels are estimates.
// Build two small samples once, without adding any idle audio sources.
function impact(ctx:BaseAudioContext,noise:Float32Array,flap:boolean){
  const b=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*.094),ctx.sampleRate);
  const l=b.getChannelData(0),r=b.getChannelData(1);
  const pitch=2*Math.PI*(flap ? 324:437);
  let body=0;
  for(let i=0;i<l.length;i++){
    const t=i/ctx.sampleRate,a=pitch*t;
    body+=(noise[i]-body)*.32;
    const contact=(body*1.45+.21*Math.sin(6.7*a))*Math.exp(-t*265);
    const ring=(.26*Math.sin(a)+.18*Math.sin(2.31*a))*Math.exp(-t*88);
    const latch=Math.max(0,t-(flap ? .019:.012));
    const tap=(.67*body+.27*Math.sin(pitch*latch*.76))*Math.exp(-latch*132);
    const x=(contact+ring+(latch ? tap:0))*Math.min(1,t*2500);
    l[i]=x*(flap ? .54:.84);r[i]=x*(flap ? .84:.54);
  }
  return b;
}

export function selectorSound(ctx:BaseAudioContext,out:AudioNode,noise:Float32Array){
  const buffers=new Map<boolean,AudioBuffer>();
  function play(flap:boolean,level:number,rate:number){
    let buffer=buffers.get(flap);
    if(!buffer){
      buffer=impact(ctx,noise,flap);
      buffers.set(flap,buffer);
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;
    source.playbackRate.value=rate;
    gain.gain.value=level;
    source.connect(gain).connect(out);
    source.onended=()=>gain.disconnect();
    source.start();
  }
  let lastFlap=0,lastBrake=0,armed=false,active=false;
  return {
    release(){active=false;},
    update(s:Circuit,cockpit:boolean){
      // On camera entry or resume, start at the current position. Never
      // replay a movement that happened outside the flight deck.
      const flap=s.highLift.handle,brake=s.controls.brakeLever;
      const next=s.manual?.armed??false;
      if(cockpit && active){
        if(flap!==lastFlap){
          const out=flap>lastFlap;
          const crossing=out ? Math.floor(flap)>Math.floor(lastFlap):Math.ceil(flap)<Math.ceil(lastFlap);
          if(crossing)play(true,flap===s.highLift.lever ? .33:.14,out ? .95:1.06);
          else if(Number.isInteger(lastFlap))play(true,.14,1.36);
        }
        if(armed!==next)play(false,.24,next ? 1.23:1.08);
        else if(brake!==lastBrake){
          if(brake===0 || brake===1)play(false,.26,brake ? .87:.96);
          else if(!lastBrake)play(false,.11,1.17);
        }
      }
      active=cockpit;
      lastFlap=flap;lastBrake=brake;armed=next;
    }
  };
}
