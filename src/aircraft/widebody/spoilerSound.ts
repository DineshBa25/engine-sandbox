import {spoilerPanels,WingBend} from "./wingPlan";
import {extendSpeed,spoilerRams,spoilerStroke} from "./spoilerDrive";
import {soundField,type EngineEar} from "./engineSound";
import type {Actuators} from "./actuators";

type Ear={x:number;y:number;z:number;rightX:number;rightZ:number};
const fullArea=spoilerPanels.reduce((total,p)=>total+p.area*Math.sin(p.limit),0);
const mounts=spoilerPanels.map(p=>new WingBend(p.z));

// Approximate the eight broadband sources on one wing with their
// energy-weighted direction and projected height. In a roll the inner
// pair contributes nothing. Air brakes bring them into the mix.
export function spoilerWake(s:Actuators,side:number,eye?:Ear){
  let energy=0,lateral=0,height=0;
  if(s.raised(side))for(const p of spoilerPanels){
    const fraction=Math.sin(p.limit*s.spoiler(side,p.index));
    if(!fraction)continue;
    const h=p.chord*fraction;
    const {x,y,z}=mounts[p.index-1].set(s.tip(side),s.twist(side),s.outerBend(side)).point(p.x,p.y+h*.5);
    const dx=x-(eye?.x??35),dz=z*side-(eye?.z??0);
    const dy=y-(eye?.y??6);
    const range=Math.max(1,Math.hypot(dx,dy,dz));
    const pan=eye ? (dx*eye.rightX+dz*eye.rightZ)/range:side*.56;
    const amplitude=Math.min(1.56,31/(range+9))*(1-.125*dx/range);
    const weight=p.area*fraction*amplitude*amplitude;
    energy+=weight;
    lateral+=weight*pan;
    height+=weight*h;
  }
  return energy ? {gain:Math.sqrt(energy/fullArea),pan:lateral/energy,height:height/energy}:undefined;
}

// Oil flow follows piston speed, even at zero airspeed. Keep a separate
// history on each wing so a reversal cannot cancel opposing movements.
export class SpoilerFlow{
  private last?:Actuators;
  private stroke=new Float64Array(8);
  private excursion=new Float64Array(8);
  private revision=-1;
  constructor(private side:number){}
  reset(){this.last=undefined;}
  sample(s:Actuators,dt:number,eye?:EngineEar,sound?:number){
    const seed=s!==this.last || dt<=0 || dt>1.21;
    if(!seed && s.spoilerRevision===this.revision)return;
    this.last=s;
    this.revision=s.spoilerRevision;
    const side=this.side;
    let energy=0,pan=0,pitch=0,speed=0,returning=0,stop=0,stroke=0,station=0;
    for(const p of spoilerPanels){
      const i=p.index-1,next=s.spoilerTravel(side,p.index);
      const delta=next-this.stroke[i];
      this.stroke[i]=next;
      if(seed){this.excursion[i]=0;continue;}
      if(!delta)continue;
      const ram=spoilerRams[i];
      const point=mounts[i].set(s.tip(side),s.twist(side),s.outerBend(side)).point(ram.x,ram.y);
      const ray=eye && soundField(point.x,point.y,side*point.z,eye,false,sound);
      const v=Math.min(1,Math.abs(delta)/(extendSpeed*dt));
      const distance=(ray?.gain??1)*.5;
      const weight=(v*distance)**2;
      energy+=weight;
      pan+=weight*(ray?.pan??side*.62);
      pitch+=weight*(ray?.pitch??1);
      speed+=v*weight;
      stroke+=next*weight;
      if(delta<0)returning+=weight;
      // Only a substantial return onto the closed seat excites the spar.
      // Small relief movements and a mid-stroke reversal stay quiet.
      this.excursion[i]=Math.max(this.excursion[i],next);
      if(!next){
        const hit=Math.min(1,Math.max(0,(this.excursion[i]-.009)/(.42*spoilerStroke)));
        const impact=(hit*distance)**2;
        stop+=impact;
        station+=impact*p.index;
        this.excursion[i]=0;
      }
    }
    if(energy)return {level:Math.sqrt(energy/4),pan:pan/energy,pitch:pitch/energy,station:stop ? station/stop:0,
      speed:speed/energy,returning:returning/energy,stroke:stroke/(spoilerStroke*energy),stop:Math.sqrt(stop/4)};
  }
}

// A cushioned contact with the seat, distinct from the much heavier
// responses of the gear doors and landing trucks.
function seatBuffer(ctx:BaseAudioContext,noise:Float32Array){
  const wave=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.19),ctx.sampleRate);
  const samples=wave.getChannelData(0);
  let smooth=0;
  for(let i=0;i<samples.length;i++){
    const t=i/ctx.sampleRate,a=2*Math.PI*t;
    smooth+=Math.min(1,6900/ctx.sampleRate)*(noise[i]-smooth);
    samples[i]=Math.min(1,t*570)*(.49*Math.sin(132*a)*Math.exp(-29*t)+
      .32*Math.sin(284*a)*Math.exp(-48*t)+1.51*smooth*Math.exp(-92*t))*Math.min(1,(.19-t)*60);
  }
  return wave;
}

type Wash=(target:AudioNode,offset:number,q:number)=>(frequency:number,level:number)=>void;
export function hydraulicSound(ctx:BaseAudioContext,direct:AudioNode,wall:AudioNode,noise:Float32Array,wash:Wash){
  let wave:AudioBuffer|undefined;
  const playing=new Set<AudioBufferSourceNode>();
  const banks=[-1,1].map(side=>{
    const motion=new SpoilerFlow(side),pan=ctx.createStereoPanner();
    pan.connect(direct);pan.connect(wall);
    const offset=side<0 ? .25:2.13;
    const body=wash(pan,offset,3.2),valve=wash(pan,offset+.6,1.12),line=wash(pan,offset+1.31,22);
    let running=false;
    function quiet(){
      if(!running)return;
      body(175,0);valve(1480,0);line(480,0);
      running=false;
    }
    return {reset(){motion.reset();quiet();},
      update(s:Actuators,dt:number,eye?:EngineEar,sound?:number){
        const f=motion.sample(s,dt,eye,sound);
        if(!f){quiet();return;}
        running=true;
        pan.pan.setTargetAtTime(f.pan,ctx.currentTime,.026);
        // Estimated structural vibration, fluid pulsation and broadband
        // valve noise. The return side has less effective piston area.
        const {speed:v,pitch,returning}=f;
        const flow=f.level*(1-.22*returning);
        body((148+87*v-26*returning)*pitch,.81*flow);
        line((394+192*v-92*f.stroke-71*returning)*pitch,.978*flow);
        valve((980+1250*v)*pitch,.126*flow);
        if(!f.stop)return;
        const pulse=ctx.createBufferSource(),gain=ctx.createGain();
        pulse.buffer=wave??=seatBuffer(ctx,noise);
        pulse.playbackRate.value=pitch*(.81+side*.017+f.station*.041);
        gain.gain.value=f.stop*.105;
        pulse.connect(gain).connect(pan);
        playing.add(pulse);
        pulse.onended=()=>{playing.delete(pulse);gain.disconnect();};
        pulse.start();
      }};
  });
  return {
    update(s:Actuators,dt:number,eye?:EngineEar,sound?:number){
      for(const bank of banks)bank.update(s,dt,eye,sound);
    },
    release(){
      for(const bank of banks)bank.reset();
      for(const pulse of playing)pulse.stop();
      playing.clear();
    }
  };
}
