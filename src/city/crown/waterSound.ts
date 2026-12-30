import {seeded,type Pose} from "../plan";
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
    return {water,level,pan};
  }
  let source:ReturnType<typeof voice>|undefined,audible=false;
  return (eye:Pose,heading:number,walking:boolean,now:number)=>{
    let energy=0,balance=0;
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
    const {water,level,pan}=source;
    const motion=Math.sin(now*3.8)+Math.sin(now*2.13)*.72;
    pan.pan.setTargetAtTime(.91*balance/(energy+.04),now,.087);
    water.frequency.setTargetAtTime(walking ? 1270+810*energy+95*motion:650+31*motion,now,.21);
    level.gain.setTargetAtTime(Math.sqrt(energy)*(walking ? .105:.027)*(1+.054*motion),now,.122);
  };
}
