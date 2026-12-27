import {groovePitch} from "./highlands/highway";
import type { ApronContact, JointHit } from "./forecourtRide";

// Driven by the same wheel velocities, tire slip angles and damper travel
// used by the chassis. Do not derive road speed from the engine or selector.
export type TireContact={
  speed:number;
  radius:number;
  lateral:number;
  slip:number;
  brakeSlip:number;
  absPulses?:number;
  bump:number;
  gravel:boolean;
  cabin:boolean;
  opening?:number;
  grooves?:{left:number;right:number;alignment:number};
  apron?:ApronContact;
  grates?:JointHit[];
};

const unit=(v:number)=>Math.max(0,Math.min(1,v));
export function rollingLevels(contact:TireContact,moisture:number) {
  const speed=Math.min(65,Math.abs(contact.speed));
  const wet=unit(moisture);
  const truck=unit((contact.radius-.32)/.13);
  const motion=unit((speed-.15)/4);
  const load=motion*(speed/26)**1.08;
  const gravel=Number(contact.gravel);
  const slip=unit((contact.slip-.041)/.113);
  const brake=unit((contact.brakeSlip-.055)/.105);
  const scrub=motion*unit(slip+brake*.39)*(1-.49*wet)*(1-gravel);
  // Ring and air-cavity resonances fall as the tire diameter increases.
  const cavity=67/Math.max(.24,contact.radius);
  const tread=load*(1+.25*truck);
  const grooves=contact.grooves;
  const along=speed*(grooves?.alignment??0);
  const left=grooves?.left??0,right=grooves?.right??0;
  return {
    speed,cavity,truck,
    impacts:along/groovePitch,
    rumble:(1-gravel)*unit(left+right)*unit((along-1)/13)*(.29+.06*truck),
    side:.73*(right-left)/Math.max(.01,right+left),
    low:tread*(.72+.26*gravel),
    tread:tread*(.34-.12*gravel),
    spray:load*wet*.27*(1-.63*gravel),
    stones:motion*gravel*(.11+.24*load),
    wind:motion*(speed/31)**2*.18*(1+(contact.cabin ? unit(contact.opening??0)*1.45:0)),
    squeal:scrub*1.03,
    bump:motion*unit((contact.bump-.13)/.84),
    pan:Math.max(-.32,Math.min(.32,contact.lateral*.045)),
  };
}

// Short tyre impacts through the same cabin filter as road noise. Create
// the two mono buffers on first contact. Larger tyres lower the cavity
// resonance without transposing the steel channel itself.
function apronSounds(ctx:BaseAudioContext,mix:AudioNode,radius:number) {
  const rate=Math.min(ctx.sampleRate,24000);
  const cavity=67/radius;
  const truck=unit((radius-.32)/.13);
  let seed=1909;
  function strike(steel:boolean) {
    const buffer=ctx.createBuffer(1,Math.ceil(rate*.18),rate);
    const samples=buffer.getChannelData(0);
    let noise=0;
    for(let i=0;i<samples.length;i++) {
      const t=i/rate,w=2*Math.PI*t;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      noise=.72*noise+.28*(seed/2147483648-1);
      const rubber=(.66*Math.sin(w*cavity)+.31*Math.sin(w*(98-23*truck)))*Math.exp(-t*54);
      const edge=(steel ? .95:.61)*noise*Math.exp(-t*112);
      const ring=steel ? (.29*Math.sin(w*553)+.17*Math.sin(w*1037)+.085*Math.sin(w*1783))*Math.exp(-t*39):0;
      samples[i]=(rubber+edge+ring)*Math.min(1,t*1200);
    }
    return buffer;
  }
  const concrete=strike(false),grating=strike(true);
  let number=0;
  return (now:number,hit:JointHit)=>{
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    source.buffer=hit.steel ? grating:concrete;
    const variation=Math.sin(++number*2.37);
    source.playbackRate.value=1+.025*variation;
    pan.pan.value=-hit.side*.59;
    const force=Math.sqrt(unit((hit.speed-.25)/10));
    gain.gain.value=(hit.steel ? .136:.041)*force*(1+.23*truck+.076*variation)*(hit.front ? 1:.89);
    source.connect(gain).connect(pan).connect(mix);
    source.start(now+hit.delay);
  };
}

// One hydraulic release excites a short valve click and a lower, damped
// pump vibration. Use the physics counter so holding the pedal alone
// cannot start a repeating sound.
function brakeValve(ctx:BaseAudioContext,mix:AudioNode) {
  const rate=Math.min(ctx.sampleRate,24000);
  const buffer=ctx.createBuffer(1,Math.ceil(.095*rate),rate);
  const data=buffer.getChannelData(0);
  let seed=71;
  for(let i=0;i<data.length;i++) {
    const t=i/rate,w=2*Math.PI*t;
    seed=Math.imul(16807,seed)>>>0;
    const tick=(seed/2147483648-1+.4*Math.sin(w*740))*Math.exp(-350*t);
    const pump=(.65*Math.sin(w*137)+.34*Math.sin(w*275)+.22*Math.sin(w*410))*Math.exp(-53*t);
    data[i]=Math.min(1,t*950)*(tick+pump);
  }
  return (pulse:number,cabin:boolean,truck:number)=>{
    const valve=ctx.createBufferSource(),gain=ctx.createGain();
    valve.buffer=buffer;
    valve.playbackRate.value=1-.14*truck+.032*Math.sin(pulse*2.31);
    gain.gain.value=cabin ? .126:.047;
    valve.connect(gain).connect(mix);
    valve.start();
  };
}

// Two independent contact patches run at slightly different, speed-dependent
// rates. All contact sounds use generated buffers.
export function tireSound(ctx:BaseAudioContext,output:AudioNode) {
  const rate=Math.min(24000,ctx.sampleRate);
  const texture=ctx.createBuffer(1,Math.round(rate*7.37),rate);
  const samples=texture.getChannelData(0);
  let state=781;
  for(let i=0;i<samples.length;i++) {
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    samples[i]=state/2147483648-1;
  }
  const pair=ctx.createGain();
  const mix=ctx.createGain();
  mix.gain.value=0;
  const shell=ctx.createBiquadFilter();
  shell.type="lowpass";
  shell.Q.value=-3;
  mix.connect(shell).connect(output);
  function wheel(side:number){
    const noise=ctx.createBufferSource();
    noise.buffer=texture;
    noise.loop=true;
    const pan=ctx.createStereoPanner(),level=ctx.createGain();
    pan.pan.value=side*.62;
    noise.connect(level).connect(pan).connect(pair);
    noise.start(0,side<0 ? 0:2.351);
    return {rate:noise.playbackRate,pressure:level.gain};
  }
  const left=wheel(-1),right=wheel(1);
  function band(q:number) {
    const f=ctx.createBiquadFilter(),env=ctx.createGain();
    f.type="bandpass";
    f.Q.value=q;
    env.gain.value=0;
    pair.connect(f).connect(env).connect(mix);
    return (now:number,frequency:number,gain:number,rise=.064)=>{
      f.frequency.setTargetAtTime(frequency,now,.052);
      env.gain.setTargetAtTime(gain,now,rise);
    };
  }
  const cavity=band(1.25),tread=band(.83),spray=band(.92),air=band(.61);
  const scrub=band(21),stones=band(.62),jounce=band(1.73);
  // A short, damped impact at each slot, with small differences in depth
  // and edge texture. The distance between grooves sets the repetition rate.
  let shoulder:ReturnType<typeof milledStrip>|undefined;
  function milledStrip(){
    const rate=24000,step=375;
    const buffer=ctx.createBuffer(1,rate*2,rate);
    const data=buffer.getChannelData(0);
    let seed=8439;
    const random=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
    for(let i=0;i<data.length;i+=step) {
      const depth=.81+.19*random(),ring=2*Math.PI*(147+random()*15)/rate;
      for(let j=0;j<step;j++) {
        const a=j*ring;
        const impact=Math.sin(a)+.42*Math.sin(a*2.31)+.29*(random()-.5);
        data[i+j]=depth*impact*Math.exp(-j/96)*Math.min(1,j/9,(step-j)/35);
      }
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    source.buffer=buffer;
    source.loop=true;
    gain.gain.value=0;
    source.connect(gain).connect(pan).connect(mix);
    source.start();
    return {gain:gain.gain,rate:source.playbackRate,pan:pan.pan,hz:rate/step};
  }
  // Loose aggregate hits the wheel wells in short, uneven clusters.
  // Store this texture only after leaving the paved road. Replaying it
  // faster raises the rate of stone strikes as well as their pitch.
  let grit:ReturnType<typeof wheelWell>|undefined;
  function wheelWell(){
    const rate=16000;
    const bed=ctx.createBuffer(2,rate*11,rate);
    const random=()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
    for(let side=0;side<2;side++){
      const channel=bed.getChannelData(side);
      for(let i=0;i<channel.length-900;i+=Math.floor(27+random()**3*1280)){
        const size=random()**2;
        const amplitude=.18+.72*size;
        const speed=2*Math.PI*(320+random()*1150)/rate;
        const decay=1-1/(42+105*size);
        const a=2*Math.cos(speed),b=2*Math.cos(2.38*speed);
        let p=0,prev=-Math.sin(speed),q=0,prior=-Math.sin(2.38*speed);
        let energy=amplitude;
        for(let j=0;j<880 && energy>.001;j++){
          channel[i+j]+=(p*.48+q*.25+random()-.5)*energy;
          const next=a*p-prev,upper=b*q-prior;
          prev=p;p=next;prior=q;q=upper;
          energy*=decay;
        }
      }
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=bed;
    source.loop=true;
    gain.gain.value=0;
    source.connect(gain).connect(mix);
    source.start();
    return {gain:gain.gain,rate:source.playbackRate};
  }
  let distance=0,last=-1;
  let strike:ReturnType<typeof apronSounds>|undefined;
  let valve:ReturnType<typeof brakeValve>|undefined;
  let lastPulse=0;
  return (contact:TireContact|undefined,wet:number)=>{
    const now=ctx.currentTime;
    if(!contact || Math.abs(contact.speed)<.15){
      if(last>=0)mix.gain.setTargetAtTime(0,now,.043);
      if(last>=0)shoulder?.gain.setTargetAtTime(0,now,.018);
      last=-1;
      lastPulse=0;
      return;
    }
    // A narrow joint can arrive between continuous control updates.
    if(contact.apron?.hits.length || contact.grates?.length) {
      strike??=apronSounds(ctx,mix,contact.radius);
      if(contact.apron)for(const hit of contact.apron.hits)strike(now,hit);
      if(contact.grates)for(const hit of contact.grates)strike(now,hit);
    }
    // Cap automation density on high-refresh displays.
    if(last>=0 && now-last<.016)return;
    const v=rollingLevels(contact,wet);
    const pulse=contact.absPulses??0;
    if(pulse && pulse!==lastPulse) {
      valve??=brakeValve(ctx,mix);
      valve(pulse,contact.cabin,v.truck);
    }
    lastPulse=pulse;
    if(last>=0)distance+=v.speed*Math.min(.15,now-last);
    last=now;
    const rough=Math.sin(distance*.67)+.51*Math.sin(distance*1.97);
    const track=.88+v.speed*.009;
    left.rate.setTargetAtTime(track+.013*rough,now,.09);
    right.rate.setTargetAtTime(track*1.079-.017*rough,now,.08);
    left.pressure.setTargetAtTime(.7*(1-v.pan),now,.045);
    right.pressure.setTargetAtTime(.7*(1+v.pan),now,.045);
    // The cabin attenuates airborne spray and hiss more than structure-borne
    // vibration. A bump briefly excites the lower suspension resonance.
    const open=unit(contact.opening??0);
    shell.frequency.setTargetAtTime(contact.cabin ? 1360+3650*open:8900,now,.061);
    mix.gain.setTargetAtTime(contact.cabin ? .69+.12*open:.91,now,.048);
    cavity(now,v.cavity+v.speed*1.4,v.low*(1+.075*rough));
    const concrete=contact.apron?.concrete??0;
    tread(now,540+v.speed*(27-5*v.truck)+concrete*126,v.tread*(1+.18*concrete));
    spray(now,2850+v.speed*39,v.spray*(1+.13*rough));
    air(now,545+v.speed*18,v.wind,.14);
    scrub(now,835+v.speed*9+rough*31,v.squeal,.027);
    stones(now,1050+rough*210,v.stones*(.59+.23*rough),.029);
    if(contact.gravel)grit??=wheelWell();
    if(grit){
      grit.gain.setTargetAtTime(v.stones*1.81,now,.031);
      grit.rate.setTargetAtTime(.59+Math.min(1,v.speed*.032)+.016*rough,now,.077);
    }
    jounce(now,87,v.bump*2.45,v.bump>.05 ? .012:.094);
    if(v.rumble>0)shoulder??=milledStrip();
    if(shoulder) {
      shoulder.gain.setTargetAtTime(v.rumble,now,.019);
      if(v.rumble>0) {
        shoulder.rate.setTargetAtTime(v.impacts/shoulder.hz,now,.018);
        shoulder.pan.setTargetAtTime(v.side,now,.026);
      }
    }
  };
}
