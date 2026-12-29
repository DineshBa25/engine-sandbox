import {trucks,wingGear} from "./dimensions";
import {soundField,type EngineEar} from "./engineSound";
import type {WheelSample} from "./soundHistory";

// Keep the most recent audible energy for each strut across camera
// changes. A move away from the runway can wind the emission time back.
export class AxleStrikes{
  private readonly heard=new Float32Array(trucks.length);
  constructor(private channel:"impacts"|"edges"="impacts"){}
  seed(main:WheelSample,nose:WheelSample){
    this.heard.set(main[this.channel]);
    this.heard[0]=nose[this.channel][0];
  }
  read(wheels:WheelSample,i:number){
    const energy=wheels[this.channel][i]-this.heard[i];
    if(energy<=0)return 0;
    this.heard[i]=wheels[this.channel][i];
    return Math.sqrt(energy);
  }
}

// Estimated structural response. A quick tire slap, then a deeper pair
// of damped modes as the strut takes the load. The longer roll, scrub
// and water spray live on the continuous wheel channels.
function transient(ctx:BaseAudioContext,noise:Float32Array){
  const wave=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.48),ctx.sampleRate);
  const a=wave.getChannelData(0);
  let low=0,body=0;
  const k=1-Math.exp(-2*Math.PI*990/ctx.sampleRate);
  for(let i=0;i<a.length;i++){
    const t=i/ctx.sampleRate,p=2*Math.PI*t;
    low+=k*(noise[i]-low);
    body+=k*.24*(low-body);
    const skin=low*Math.exp(-73*t)+1.7*body*Math.exp(-22*t);
    const strut=.51*Math.sin((76-57*t)*p)*Math.exp(-10*t)+.24*Math.sin(137*p)*Math.exp(-18*t);
    a[i]=Math.min(1,t*315)*(skin+strut)*Math.min(1,(.48-t)*40);
  }
  return wave;
}

// Already rolling, with no spin-up. A short rubber knock excites the
// tire cavity, then the truck and its mount. Decays and modes are estimates.
function edgeKnock(ctx:BaseAudioContext,noise:Float32Array){
  const wave=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.23),ctx.sampleRate);
  const a=wave.getChannelData(0);
  const k=1-Math.exp(-2*Math.PI*1470/ctx.sampleRate);
  let low=0;
  for(let i=0;i<a.length;i++){
    const t=i/ctx.sampleRate,p=t*2*Math.PI;
    low+=k*(noise[i]-low);
    const knock=(1.3*low+.36*Math.sin(312*p))*Math.exp(-67*t);
    const tire=.67*Math.sin((143-135*t)*p)*Math.exp(-34*t);
    const beam=.61*Math.sin(83*p)*Math.exp(-21*t);
    a[i]=(knock+tire+beam)*Math.min(1,t*700,(.23-t)*55);
  }
  return wave;
}

export function touchdownSound(ctx:BaseAudioContext,out:AudioNode,noise:Float32Array){
  const heard=new AxleStrikes(),edges=new AxleStrikes("edges"),playing=new Set<AudioBufferSourceNode>();
  let wave:AudioBuffer|undefined,edge:AudioBuffer|undefined,ready=false;
  return {
    update(main:WheelSample,nose:WheelSample,deck:boolean,eye?:EngineEar,sound?:number){
      if(!ready){
        heard.seed(main,nose);
        edges.seed(main,nose);
        ready=true;
        return;
      }
      for(let i=0;i<trucks.length;i++){
        const wheels=i ? main:nose;
        const landing=heard.read(wheels,i),rolling=edges.read(wheels,i);
        if(!landing && !rolling)continue;
        const {x,z}=trucks[i],wing=x===wingGear;
        const ray=eye ? soundField(x,1,z,eye,false,sound):undefined;
        const distance=ray?.range??18;
        const source=ctx.createBufferSource(),level=ctx.createGain(),pan=ctx.createStereoPanner();
        // If both events fall in one update, the landing dominates.
        source.buffer=landing ? (wave??=transient(ctx,noise)):(edge??=edgeKnock(ctx,noise));
        const rate=!i ? 1.37:wing ? 1.09:.9;
        source.playbackRate.value=rate*(ray?.pitch??1)*(deck ? .83:1)*(1+z*.004);
        const transmission=deck ? .53+10/(distance+8):Math.min(1.35,24/(distance+7));
        level.gain.value=(landing || rolling)*transmission*(i ? .39:.46);
        pan.pan.value=(ray?.pan??0)*(deck ? .4:1);
        source.connect(level).connect(pan).connect(out);
        playing.add(source);
        source.onended=()=>{playing.delete(source);pan.disconnect();};
        // Flyby has already sampled the delayed contact from history.
        source.start(ctx.currentTime+(eye?.velocity ? 0:distance/343));
      }
    },
    release(){
      for(const source of playing)source.stop();
      playing.clear();
      ready=false;
    },
  };
}
