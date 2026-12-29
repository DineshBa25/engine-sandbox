// Synthesize the gearbox and the much softer hydraulic travel separately.
// The shaped noise shares the engines' buffer. Only a moving device owns
// sources, including the short run-down after its last moving sample.
export function liftDrive<Args extends unknown[]>(ctx:BaseAudioContext,out:AudioNode,noise:AudioBuffer,
  slat:boolean,source:(...args:Args)=>{pan:number;level:number;pitch?:number},
  {pitch=1,noiseLevel=1,toneLevel=1,runup=.129}={}){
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
    g.gain.linearRampToValueAtTime(Math.sqrt(noiseLevel)*(seated ? .8:.61),at+.009);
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
    high.gain.value=noiseLevel**1.5*(slat ? .29:.19);
    friction.filter.connect(high).connect(volume);
    const ripple=ctx.createOscillator(),strain=ctx.createGain(),load=ctx.createGain();
    ripple.frequency.value=slat ? 3.5:7;
    load.gain.value=noiseLevel;
    strain.gain.value=noiseLevel*(slat ? .056:.31);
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
    motor.frequency.value=pitch*(slat ? 117:57);
    flutter.frequency.value=7;
    depth.gain.value=slat ? 29:14;
    flutter.connect(depth).connect(motor.detune);
    tone.gain.value=toneLevel*(slat ? .035:.088);
    motor.connect(tone).connect(volume);
    volume.gain.value=0;volume.connect(bus);
    motor.start(at);flutter.start(at);ripple.start(at);
    return {sign,run(speed:number,ratio=1){
      const hz=ratio*pitch*(slat ? 184+speed*41:62+speed*27)*(sign>0 ? 1:.94);
      tune(motor.frequency,hz,runup);
      tune(ripple.frequency,slat ? 3.5:8*speed);
      tune(flutter.frequency,1+speed*1.5);
      tune(body.filter.frequency,hz*(slat ? 4.8:3.8));
      tune(volume.gain,slat ? .42:.56+speed*.13,.048);
    },stop(){
      tune(motor.frequency,pitch*(slat ? 127:46),.061);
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
  function move(sign:number,speed:number,...args:Args){
    if(!sign && !voice)return;
    const mix=source(...args);
    tune(pan.pan,mix.pan);
    tune(bus.gain,mix.level,.021);
    if(voice && voice.sign!==sign){
      voice.stop();
      voice=undefined;
      catchLoad(!sign);
    }else if(!voice)catchLoad(false);
    if(sign){
      voice??=spin(sign);
      voice.run(speed,mix.pitch);
    }
  }
  return {move,release};
}
