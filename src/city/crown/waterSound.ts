import {seeded,type Pose} from "../plan";
import type {TapSound} from "../architecture/drinkingWater";
import {courts,spray} from "./visit";

const {landing,row,surface}=spray;
const drops=courts.flatMap(c=>[-1,1].flatMap(s=>[-1,1].map(d=>({
  x:c.x+s*landing,z:c.z+d*row,
}))));

// A little air is trapped as each jet strikes the pool. Approximate
// Minnaert resonance in water at atmospheric pressure (radius in mm).
// Wrap the tails into the start of the buffer to keep the join quiet.
function bubbles(context:BaseAudioContext){
  const random=seeded(3187),rate=22050;
  const buffer=context.createBuffer(1,rate*5.7,rate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<1760;i++){
    const radius=.86+5.24*random()**2;
    const frequency=3260/radius;
    const decay=.0025+.00174*radius;
    const start=Math.floor(random()*samples.length);
    const level=(.055+.21*random()**2)*Math.sqrt(radius/3);
    const length=Math.ceil(4.5*rate*decay);
    for(let j=0;j<length;j++){
      const t=j/rate;
      const envelope=Math.min(1,t*2000)*Math.exp(-t/decay);
      samples[(start+j)%samples.length]+=level*envelope*Math.sin(2*Math.PI*frequency*t*(1+1.6*t));
    }
  }
  const source=context.createBufferSource();
  source.buffer=buffer;
  source.loop=true;
  source.start();
  return source;
}

// The splashes on one side of the listener blend when viewed across
// the street. Up close, turning the head moves the sound with the jets.
export function fountainSound(noise:AudioBufferSourceNode,output:GainNode){
  const context=noise.context;
  function voice(){
    const water=context.createBiquadFilter(),level=context.createGain(),pan=context.createStereoPanner();
    level.gain.value=0;
    water.type="bandpass";
    water.Q.value=.52;
    const hiss=context.createGain();
    hiss.gain.value=.54;
    noise.connect(hiss).connect(water);
    bubbles(context).connect(water);
    water.connect(level).connect(pan).connect(output);
    // A short damped click for the spring returning in the push valve.
    // Send it through the same pan as the bowl, independent of the stream.
    function valve(now:number,opening:boolean,gain:number){
      const ring=context.createOscillator(),strike=context.createGain();
      ring.type="triangle";
      ring.frequency.setValueAtTime(opening ? 1140:1540,now);
      ring.frequency.exponentialRampToValueAtTime(opening ? 420:670,now+.018);
      strike.gain.setValueAtTime(0,now);
      strike.gain.linearRampToValueAtTime(gain*.15,now+.0015);
      strike.gain.exponentialRampToValueAtTime(.00001,now+.055);
      ring.connect(strike).connect(pan);
      ring.start(now);
      ring.stop(now+.06);
    }
    return {water,level,pan,hiss,valve};
  }
  let source:ReturnType<typeof voice>|undefined,audible=false,open=false;
  return (eye:Pose,heading:number,walking:boolean,now:number,tap?:TapSound)=>{
    let energy=0,balance=0;
    // The greenway and the Crown pools are separate districts. Reuse
    // the water voice for the short, much closer splash in a metal bowl.
    if(tap && walking){
      const x=tap.x-eye.x,z=tap.z-eye.z,d=x*x+z*z;
      if(d<25){
        energy=.72*(1-d/25)**2/(1+d*.76);
        balance=energy*(Math.sin(heading)*x-Math.cos(heading)*z)/Math.max(.44,Math.sqrt(d));
      }
    }
    if(Math.abs(eye.z-courts[0].z)<25 && Math.abs(eye.height)<24){
      const rightX=Math.sin(heading),rightZ=-Math.cos(heading);
      const dy=eye.height+(walking ? 1.58:1.21)-surface;
      for(const jet of drops){
        const x=jet.x-eye.x,z=jet.z-eye.z;
        const d=x*x+z*z+dy*dy;
        if(d>=22*22)continue;
        const gain=(1-d/(22*22))**2/(1+d/11);
        energy+=gain;
        balance+=gain*(rightX*x+rightZ*z)/Math.max(.5,Math.sqrt(d));
      }
    }
    if(!energy && !audible)return;
    audible=energy>0;
    source??=voice();
    const {water,level,pan,hiss,valve}=source;
    // Let the last splash decay with its own filter and stereo position.
    // Switching to the much louder pool hiss here makes a burst on release.
    if(!energy){
      open=false;
      level.gain.setTargetAtTime(0,now,.072);
      return;
    }
    const motion=Math.sin(now*3.8)+Math.sin(now*2.13)*.72;
    const stereo=.91*balance/(energy+.04);
    if(open!==!!tap?.open){
      open=!!tap?.open;
      if(tap){
        pan.pan.setValueAtTime(stereo,now);
        valve(now,open,Math.sqrt(energy));
      }
    }
    pan.pan.setTargetAtTime(stereo,now,.087);
    // The drinking jet is quiet until it meets the liner. The last
    // water still in flight lands after the user releases the valve.
    const volume=tap ? (tap.impact ? .137:.009):walking ? .105:.027;
    hiss.gain.setTargetAtTime(tap ? .087:.54,now,.026);
    water.frequency.setTargetAtTime(tap ? 1820+164*motion:walking ? 1270+810*energy+95*motion:650+31*motion,now,.21);
    level.gain.setTargetAtTime(Math.sqrt(energy)*volume*(1+.054*motion),now,tap ? .041:.122);
  };
}
