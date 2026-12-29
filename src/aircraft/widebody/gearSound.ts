import {bodyGear,noseGear,wingGear} from "./dimensions";
import {gearMotion} from "./landingGear";
import {soundField,type EngineEar as Eye} from "./engineSound";

type Pose=ReturnType<typeof gearMotion>;
type Wash=(target:AudioNode,offset:number,q:number)=>(frequency:number,level:number)=>void;

// The door and the folding leg have separate stops. Never play a latch
// for reversing a partially moved actuator or sampling a static pose.
export function gearCues(last:Pose,next:Pose,dt:number,wing:boolean){
  const door=wing ? next.wingDoor:next.door,prevDoor=wing ? last.wingDoor:last.door;
  const fold=wing ? next.wingFold:next.fold,prevFold=wing ? last.wingFold:last.fold;
  const moving=dt>0 && dt<=1.21;
  const doorRate=moving ? Math.min(1,Math.abs(door-prevDoor)*1.2/dt):0;
  const legRate=moving ? Math.min(1,Math.abs(fold-prevFold)*(wing ? 3.5:6.15)/dt):0;
  let strike=0;
  if(doorRate && !prevDoor)strike=.43;
  if(doorRate && !door)strike=.69;
  if(legRate && (fold===1 || !fold))strike=fold ? .81:1;
  return {door,exposed:1-fold,doorRate,legRate,strike,opening:door>prevDoor};
}

// Two short mechanical impulses excite the latch plate and the much
// lower ringing of its mounting. Reuse one buffer at different rates.
function latch(ctx:BaseAudioContext,noise:Float32Array){
  const sound=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.38),ctx.sampleRate);
  const data=sound.getChannelData(0);
  for(let i=0;i<data.length;i++){
    const t=i/ctx.sampleRate;
    const hit=(u:number)=>{
      if(u<0)return 0;
      const a=2*Math.PI*u;
      return Math.min(1,u*1200)*(.46*Math.sin((86-48*u)*a)*Math.exp(-16*u)+
        .32*Math.sin(179*a)*Math.exp(-23*u)+.17*Math.sin(413*a)*Math.exp(-49*u)+
        .39*noise[i]*Math.exp(-87*u));
    };
    data[i]=hit(t)+.46*hit(t-.043);
  }
  return sound;
}

// Three local sound sources share the visual interlocks. Acoustic
// levels, spectra and the effect of open bays are estimates.
export function gearSound(ctx:BaseAudioContext,direct:AudioNode,wall:AudioNode,noise:Float32Array,wash:Wash){
  const hit=latch(ctx,noise);
  const active=new Set<AudioBufferSourceNode>();
  const set=(param:AudioParam,value:number)=>param.setTargetAtTime(value,ctx.currentTime,.066);
  const groups=[noseGear,wingGear,bodyGear].map((x,i)=>{
    const pan=ctx.createStereoPanner();
    pan.connect(direct);pan.connect(wall);
    const air=wash(pan,.28+i*1.82,.97),struts=wash(pan,1.05+i*1.43,1.24);
    const fluid=wash(pan,2.12+i*1.85,3.46);
    const tone=[1.27,1.03,.84][i],size=[.66,.92,1.05][i];
    return (last:Pose,next:Pose,dt:number,speed:number,pressure:number,eye?:Eye,sound?:number)=>{
      const {exposed,door,legRate,doorRate,strike,opening}=gearCues(last,next,dt,x===wingGear);
      const dx=x-(eye?.x??35),dz=-(eye?.z??0),dy=1.5-(eye?.y??6);
      const pass=eye?.velocity ? soundField(x,1.5,0,eye,false,sound):undefined;
      const range=pass?.range??Math.hypot(dx,dy,dz,1),gain=Math.min(1.28,22/(range+7))*size;
      set(pan.pan,pass?.pan??(eye ? .84*(dx*eye.rightX+dz*eye.rightZ)/range:0));
      const frequency=tone*(pass?.pitch??1);
      // The door slot buffets before the bogie emerges. Wind around
      // wheels and struts stays audible with the doors closed again.
      const flow=pressure*gain;
      air((69+speed*79)*frequency,flow*(.91*exposed+.73*door));
      struts((286+speed*557)*frequency,flow*(.146*exposed+.071*door));
      // Valve hiss rises with actuator travel and fades as the links
      // slow at either stop, even with the aircraft stationary.
      fluid((316+232*doorRate+136*legRate)*frequency,gain*(.52*doorRate+.325*legRate));
      if(!strike)return;
      const source=ctx.createBufferSource(),level=ctx.createGain();
      source.buffer=hit;
      // The release click is lighter and shorter than the door closing.
      // Allow sound from the three bays to reach the camera separately.
      source.playbackRate.value=frequency*(legRate ? 1:opening ? 2.03:1.43);
      level.gain.value=strike*gain*(legRate ? 1.13:1.04);
      source.connect(level).connect(pan);
      active.add(source);
      source.onended=()=>{active.delete(source);level.disconnect();};
      source.start(ctx.currentTime+Math.hypot(dx,dy,dz,1)/(sound??343));
    };
  });
  let previous:Pose|undefined;
  return {
    release(){
      previous=undefined;
      for(const source of active)source.stop();
      active.clear();
    },
    update(down:number,dt:number,airspeed:number,eye?:Eye,sound?:number){
      const pose=gearMotion(down);
      const speed=Math.min(1.65,airspeed/74);
      // Approximate sixth-power acoustic energy scaling on approach,
      // with a soft knee for high-speed deployments.
      const pressure=(speed<1 ? speed:1+.18*(1-Math.exp(-5.56*(speed-1))))**3;
      for(const group of groups)group(previous??pose,pose,dt,speed,pressure,eye,sound);
      previous=pose;
    }
  };
}
