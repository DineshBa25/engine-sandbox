// Approximate the short impacts on laminated glass separately from the
// continuous air and rain bed. Schedule small groups in audio time. Each
// group has independent arrivals on both panes and room for the last tail.
export function rainSound(ctx:BaseAudioContext,out:AudioNode){
  const rate=Math.min(16000,ctx.sampleRate),period=.25;
  const bus=ctx.createGain();
  bus.gain.value=0;
  bus.connect(out);
  let at=-1,seed=741;
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  // Cache a small bank of damped taps, from soft low thuds to light ticks.
  const drops=Array.from({length:16},(_,i)=>{
    const hz=360+i*68,decay=155+10*i;
    return Float32Array.from({length:Math.ceil(.042*rate)},(_,j)=>{
      const t=j/rate;
      const ring=Math.sin(t*2*Math.PI*hz)+.47*Math.sin(t*2*Math.PI*hz*2.37);
      return Math.min(1,t*2100)*Math.exp(-decay*t)*(ring*.32+(random()-.5)*Math.exp(-125*t));
    });
  });
  return (wet:number,speed:number)=>{
    const now=ctx.currentTime;
    if(wet<=0){
      if(at>=0)bus.gain.setTargetAtTime(0,now,.022);
      at=-1;
      return;
    }
    if(at>now+.055)return;
    const group=ctx.createBuffer(2,Math.ceil((period+.043)*rate),rate);
    const count=Math.round((13+39*speed)*wet);
    for(let side=0;side<2;side++){
      const samples=group.getChannelData(side),opposite=group.getChannelData(1-side);
      for(let n=0;n<count;n++){
        const start=Math.floor(period*rate*random());
        const drop=drops[Math.floor(random()*drops.length)];
        const gain=(.16+.84*random()**3)*(side ? .83:1);
        for(let j=0;j<drop.length;j++){
          const hit=gain*drop[j];
          samples[start+j]+=hit;
          opposite[start+j+6]+=.38*hit;
        }
      }
    }
    bus.gain.setTargetAtTime(.108*Math.sqrt(wet),now,.049);
    const source=ctx.createBufferSource();
    source.buffer=group;
    source.connect(bus);
    at=Math.max(at,now);
    source.start(at);
    at+=period;
  };
}
