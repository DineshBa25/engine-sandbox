import {groundSound} from "../jet/groundSound";
import {engines} from "./dimensions";
import type {Circuit} from "./circuit";

type Listener={x:number;y:number;z:number;yaw:number};

// Four separate fan orders and broadly filtered fan and jet noise. Frequencies
// and balance are estimates. No recorded engine or ambient samples are used.
export function widebodySound(ctx:BaseAudioContext,out:AudioNode){
  const volume=ctx.createGain(),compress=ctx.createDynamicsCompressor();
  volume.gain.value=0;
  compress.threshold.value=-12;
  compress.attack.value=.006;
  compress.ratio.value=4;
  compress.connect(volume).connect(out);
  const set=(a:AudioParam,value:number)=>a.setTargetAtTime(value,ctx.currentTime,.064);
  const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  function wash(to:AudioNode,offset:number,q:number){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),depth=ctx.createGain();
    filter.type="bandpass";filter.Q.value=q;
    source.buffer=noise;source.loop=true;
    source.connect(filter).connect(depth).connect(to);
    source.start(0,offset);
    depth.gain.value=0;
    return (f:number,d:number)=>{set(filter.frequency,f);set(depth.gain,d);};
  }
  function whine(to:AudioNode,wave?:PeriodicWave){
    const rotor=ctx.createOscillator(),tone=ctx.createGain();
    if(wave)rotor.setPeriodicWave(wave);
    tone.gain.value=0;
    rotor.connect(tone).connect(to);
    rotor.start();
    return (hz:number,gain:number)=>{
      set(rotor.frequency,Math.max(12,hz));set(tone.gain,gain);
    };
  }
  // The low fan buzz develops only at high power. Multiple shaft orders
  // drift apart as the four fans accelerate through their individual starts.
  const partials=Float32Array.from({length:20},(_,j)=>j ? .71/Math.sqrt(j):0);
  const buzz=ctx.createPeriodicWave(new Float32Array(partials.length),partials);
  // The flight deck sits well ahead of the inlets. Attenuate high shaft
  // orders through the shell while keeping the airflow at the windshield.
  const direct=ctx.createGain(),cabin=ctx.createGain(),wall=ctx.createBiquadFilter();
  wall.type="lowpass";wall.frequency.value=465;wall.Q.value=-3;
  direct.connect(compress);wall.connect(cabin).connect(compress);
  cabin.gain.value=0;
  const layers=engines.map(({x,y,z},i)=>{
    const pan=ctx.createStereoPanner();
    pan.connect(direct);pan.connect(wall);
    const fan=whine(pan),shaft=whine(pan,buzz),compressor=whine(pan);
    const intake=wash(pan,.62*i,1.3),core=wash(pan,2.89+.73*i,1.21);
    return (n:number,view:number,seat:boolean,listener?:Listener)=>{
      const power=n/100;
      const rpm=(2680+i*5)*power;
      const run=Math.min(1,power*5);
      let distance=seat && z>0 ? .38:1,azimuth=view*z/29;
      if(listener){
        // Into passenger coordinates, then project onto the listener's
        // right ear axis. Forward is decreasing station in both cabins.
        const lateral=-z-listener.x,aft=x-listener.z;
        const range=Math.hypot(lateral,aft,y-listener.y);
        distance=Math.min(1.42,18/range);
        azimuth=.85*(lateral*Math.cos(listener.yaw)-aft*Math.sin(listener.yaw))/range;
      }
      set(pan.pan,Math.max(-.89,Math.min(.89,azimuth)));
      fan(24*rpm/60,run*distance*(.011+.013*power));
      compressor(407+911*power+i*1.6,run*distance*(.006+.011*power));
      shaft(rpm/60,distance*.139*Math.max(0,(power-.43)/.57));
      core(63+71*power,run*distance*(.365+power*1.72));
      intake(350+power*815,run*distance*(.038+.123*power)*(seat ? .42:1));
    };
  });
  const wind=wash(compress,3.8,.55);
  let trip:ReturnType<typeof groundSound>|undefined;
  let visiting=false;
  return (s:Circuit,pan:number,seat:boolean,mute:boolean,deck=false,listener?:Listener,gain=1,wet=0)=>{
    if(!mute && s.passenger){
      if(!visiting){set(volume.gain,0);visiting=true;}
      trip??=groundSound(ctx,out,noise);
      trip.update(s.passenger,s.elapsed,gain,wet);
      return;
    }
    if(visiting){trip?.quiet();visiting=false;}
    set(volume.gain,mute ? 0:gain*(seat ? .43:deck ? .56:.74));
    if(mute)return;
    set(wall.frequency,listener ? listener.y>8 ? 560:735:465);
    set(direct.gain,deck ? 0:1);set(cabin.gain,listener ? .48:deck ? .29:0);
    wind(178+s.speed*2,deck ? .009+.00125*s.speed:.003+.00081*s.speed);
    layers.forEach((layer,i)=>layer(s.n1[i],pan,seat,listener));
  };
}
