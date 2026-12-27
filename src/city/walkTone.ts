// A percussive walk indication repeats on the audio clock. A slow frame
// must neither stretch the clicks nor leave WALK sounding indefinitely.
export function walkTone(context:BaseAudioContext,output:AudioNode) {
  let buffer:AudioBuffer|undefined;
  let source:AudioBufferSourceNode|undefined;
  let end=0;
  const level=context.createGain();
  level.connect(output);
  function pulse() {
    const rate=context.sampleRate;
    const clip=context.createBuffer(1,Math.round(rate/9),rate);
    const samples=clip.getChannelData(0);
    for(let i=0;i<samples.length;i++){
      const t=i/rate,a=t*2*Math.PI*880;
      const body=Math.sin(a)+.31*Math.sin(2*a)+.18*Math.sin(3*a);
      samples[i]=body*Math.min(1,t*950)*Math.exp(-93*t);
    }
    return clip;
  }
  return (walk:boolean)=>{
    const now=context.currentTime;
    if(!walk) {
      if(source){
        level.gain.setTargetAtTime(0,now,.002);
        source.stop(now+.012);
        source=undefined;
      }
      return;
    }
    if(!source || now>=end) {
      buffer??=pulse();
      source=context.createBufferSource();
      source.buffer=buffer;
      source.loop=true;
      source.connect(level);
      level.gain.setValueAtTime(.088,now);
      // Leave room for the release envelope at a whole-second phase
      // boundary. Otherwise a new tick can start as the hand lights.
      source.start(now+.018);
    }
    // A subsequent stop time replaces the previous one while playing.
    end=now+.18;
    source.stop(end);
  };
}
