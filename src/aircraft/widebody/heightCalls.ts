import type {Circuit} from "./circuit";
import {goAroundPower} from "./flare";

// One mono recording of eight synthesized phrases in 800 ms slots.
// The low-height reference is the same runway datum as the flare aid.
const heights=[100,50,40,30,20,10,5] as const;
type Call=typeof heights[number] | "retard";
const slots:Record<Call,number>={100:0,50:1,40:2,30:3,20:4,retard:5,10:6,5:7};

export class HeightCalls{
  private time=-1;
  private previous=0;
  private last=Infinity;
  update(s:Circuit):Call|undefined{
    const dt=s.elapsed-this.time,from=this.previous;
    this.time=s.elapsed;
    this.previous=s.height;
    // Rewind, a new practice run or a climb away can arm a fresh pass.
    if(dt<0 || dt>1.25 || !s.height || s.height>(this.last+10)*.3048)this.last=Infinity;
    if(dt<=0 || dt>1.25 || s.gear!==1 || s.climbRate>=0 || !s.height || s.height>100*.3048 || goAroundPower(s))return;
    // Accelerated playback can cross several heights in one update.
    // Speak only the most recent and never queue old calls on unmute.
    for(let i=heights.length-1;i>=0;i--){
      const feet=heights[i],threshold=feet*.3048;
      if(feet>=this.last || from<=threshold || s.height>threshold)continue;
      this.last=feet;
      return feet===20 && (s.manual?.throttle??s.lever)>.05 ? "retard":feet;
    }
  }
}

export function landingVoice(ctx:BaseAudioContext,out:AudioNode,source:string|AudioBuffer){
  const calls=new HeightCalls();
  const speaker=ctx.createGain();
  speaker.gain.value=.36;
  speaker.connect(out);
  let buffer:AudioBuffer|undefined,playing:AudioBufferSourceNode|undefined;
  if(typeof source==="string"){
    // The rest of the flight audio is independent of this optional asset.
    void fetch(source).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
      .then(decoded=>{buffer=decoded;}).catch(()=>{});
  }else buffer=source;
  let lastTime=-1;
  return (s:Circuit,enabled:boolean)=>{
    const call=calls.update(s);
    const reset=s.elapsed<lastTime || s.elapsed-lastTime>1.25;
    lastTime=s.elapsed;
    if(playing && (!enabled || reset || call!==undefined || goAroundPower(s))){
      playing.stop();
      playing=undefined;
    }
    if(!enabled || !buffer || call===undefined)return;
    const voice=playing=ctx.createBufferSource();
    voice.buffer=buffer;
    voice.connect(speaker);
    voice.onended=()=>{
      voice.disconnect();
      if(playing===voice)playing=undefined;
    };
    voice.start(ctx.currentTime,slots[call]*.8,.8);
  };
}
