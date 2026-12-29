import {bodyGear,bodyJournal,mainTrunnion,trucks,wingGear} from "./dimensions";
import {gearMotion} from "./landingGear";
import {soundField,type EngineEar as Eye} from "./engineSound";
import type {Circuit} from "./circuit";
import {WheelSample} from "./soundHistory";

type Pose=ReturnType<typeof gearMotion>;
type Wash=(target:AudioNode,offset:number,q:number)=>(frequency:number,level:number)=>void;

// The door and the folding leg have separate stops. Never play a latch
// for reversing a partially moved actuator or sampling a static pose.
export function gearCues(last:Pose,next:Pose,dt:number,wing:boolean,body=false){
  const door=wing ? next.wingDoor:next.door,prevDoor=wing ? last.wingDoor:last.door;
  const fold=wing ? next.wingFold:next.fold,prevFold=wing ? last.wingFold:last.fold;
  const moving=dt>0 && dt<=1.21;
  const doorRate=moving ? Math.min(1,Math.abs(door-prevDoor)*1.2/dt):0;
  const legRate=moving ? Math.min(1,Math.abs(fold-prevFold)*(wing ? 3.5:6.15)/dt):0;
  const centreRate=moving && body ? Math.min(1,Math.abs(next.centre-last.centre)*1.19/dt):0;
  const fairingRate=moving && body ? Math.min(1,Math.abs(next.fairing-last.fairing)*.445/dt):0;
  const seat=centreRate>0 && (next.centre===0 || next.centre===1);
  let strike=0;
  if(doorRate && !prevDoor)strike=.43;
  if(doorRate && !door)strike=.69;
  if(legRate && (fold===1 || !fold))strike=fold ? .81:1;
  return {door,exposed:1-fold,doorRate,legRate,centreRate,fairingRate,seat,strike,opening:door>prevDoor};
}

// The shorter latch rebound and the heavier stop at the trunnion
// excite different modes. Synthesize both impulse responses once.
function latch(ctx:BaseAudioContext,noise:Float32Array,leg:boolean){
  const sound=ctx.createBuffer(1,Math.floor(ctx.sampleRate*(leg ? .54:.26)),ctx.sampleRate);
  const data=sound.getChannelData(0);
  // Friction in the catch excites a broad, rapidly damped rattle.
  const rate=1-Math.exp(-2*Math.PI*(leg ? 530:1730)/ctx.sampleRate);
  let rattle=0;
  const hit=(u:number)=>{
    if(u<0)return 0;
    const a=2*Math.PI*u;
    const plate=leg ? .36*Math.sin((78-32*u)*a)*Math.exp(-11*u)+
      .25*Math.sin(157*a)*Math.exp(-22*u)+.18*Math.sin(392*a)*Math.exp(-38*u):
      .26*Math.sin(121*a)*Math.exp(-31*u)+.18*Math.sin(337*a)*Math.exp(-62*u)+
      .13*Math.sin(976*a)*Math.exp(-88*u);
    return Math.min(1,u*1600)*(plate+1.83*rattle*Math.exp(-(leg ? 29:51)*u));
  };
  for(let i=0;i<data.length;i++){
    const t=i/ctx.sampleRate;
    rattle+=rate*(noise[i]-rattle);
    data[i]=leg ? hit(t)+.37*hit(t-.073):.73*hit(t)+.52*hit(t-.026)+.21*hit(t-.042);
  }
  return sound;
}

// Aerodynamic centre on the lower leg, approximately three quarters
// of the way to the wheels. Match the fold directions in landingGear.
export function gearSource(truck:typeof trucks[number],pose:Pose){
  const {x,z,radius}=truck,wing=x===wingGear;
  const fold=wing ? pose.wingFold:pose.fold,angle=fold*Math.PI/2;
  const y=z ? mainTrunnion:3.89;
  const arm=.74*(y-radius-(z ? 0:.86*fold)),offset=arm*Math.sin(angle);
  return {x:x+(wing ? 0:z ? offset:-offset),y:y+(x===bodyGear ? bodyJournal:0)-arm*Math.cos(angle),
    z:wing ? z-Math.sign(z)*offset:z};
}

// One source per truck. Separate bluff-body wake, small details and
// open-bay resonance (NASA 19760021873). Spectra and levels estimated.
export function gearSound(ctx:BaseAudioContext,direct:AudioNode,wall:AudioNode,noise:Float32Array,wash:Wash){
  const lock=latch(ctx,noise,true),catchPlate=latch(ctx,noise,false);
  const active=new Set<AudioBufferSourceNode>();
  const set=(param:AudioParam,value:number)=>param.setTargetAtTime(value,ctx.currentTime,.066);
  const groups=trucks.map((truck,i)=>{
    const wing=truck.x===wingGear,nose=!truck.z;
    const pan=ctx.createStereoPanner();
    pan.connect(direct);pan.connect(wall);
    const air=wash(pan,.28+i*1.19,.87),struts=wash(pan,1.05+i*1.43,.63);
    const fluid=wash(pan,2.12+i*1.85,2.72),cavity=wash(pan,.87+i*1.83,2.26);
    const pump=truck.x===bodyGear ? wash(pan,.42+.73*i,14.8):undefined;
    const tone=nose ? 1.21:wing ? 1:.86,size=nose ? .62:wing ? .63:.72;
    const history=new WheelSample();
    let previous:Pose|undefined,time=0,lastPan=NaN;
    function update(s:Circuit,pose:Pose,dt:number,eye?:Eye,sound?:number){
      const {x,y,z}=gearSource(truck,pose);
      const field=eye && soundField(x,y,z,eye,false,sound);
      const range=field?.range??Math.hypot(x-35,y-6,z,1);
      const gain=Math.min(1.88,21/(range+7))*size;
      const delay=field?.delay??0;
      if(delay)s.soundHistory.wheels(s,delay,history);
      const next=delay ? gearMotion(history.gear):pose;
      const now=delay ? history.time:s.elapsed;
      // A camera cut must not replay a lock or infer a new movement.
      const step=now-time,valid=dt>0 && step>0 && Math.abs(step-dt)<.45*dt+.003;
      const cues=gearCues(previous??next,next,valid ? step:0,wing,!!pump);
      previous=next;time=now;
      const {exposed,door,legRate,doorRate,centreRate,fairingRate,seat,strike,opening}=cues;
      const balance=field?.pan??0;
      if(balance!==lastPan){set(pan.pan,balance);lastPan=balance;}
      const frequency=tone*(field?.pitch??1);
      const speed=Math.min(1.65,(delay ? history.airspeed:s.airspeed)/74);
      // Pressure scales as V³ below the soft knee, with slightly
      // steeper growth in the high band. The last part of the fold
      // shelters the truck before the doors have closed.
      const u=speed<1 ? speed:1+.18*(1-Math.exp(-5.56*(speed-1)));
      const flow=u**3*gain;
      const projected=Math.sin(exposed*Math.PI/2)**1.6;
      air((68+speed*105)*frequency,flow*projected*1.06);
      struts((402+speed*928)*frequency,flow*Math.sqrt(u)*(.102*projected+.044*door));
      // The cavity darkens as its opening grows. Flow across the
      // aperture remains audible while the truck disappears inside.
      const t=now*11+i*3721,k=Math.floor(t),f=t-k;
      const eddy=noise[k%noise.length]*(1-f)+noise[(k+1)%noise.length]*f;
      const aperture=pump ? door+.19*next.centre*(1-door):door;
      cavity((52+speed*(118-68*aperture))*frequency,flow*aperture*(2.07-.47*projected)*(1+.4*eddy));
      // A narrower pressure whine follows the hydraulic centre panel.
      // The driven inner fairing adds a short broadband movement only.
      pump?.((309+162*centreRate+39*next.centre+6*eddy)*frequency,gain*centreRate*1.87);
      fluid((289+244*doorRate+169*legRate+338*centreRate)*frequency,
        gain*(.52*doorRate+.37*legRate+.23*fairingRate+.26*centreRate));
      if(!strike && !seat)return;
      // At accelerated playback prefer the heavy lock if a single sample
      // spans both a centre-door stop and the end of the leg stroke.
      const leg=!!strike && !!legRate;
      const source=ctx.createBufferSource(),level=ctx.createGain();
      source.buffer=leg ? lock:catchPlate;
      source.playbackRate.value=frequency*(leg ? 1:seat ? 1.81:opening ? 1.47:1.04)*(1+.004*truck.z);
      level.gain.value=(strike || .53)*gain*(leg ? 1:.95);
      source.connect(level).connect(pan);
      active.add(source);
      source.onended=()=>{active.delete(source);level.disconnect();};
      // The Flyby sample already includes acoustic propagation.
      source.start(ctx.currentTime+(delay ? 0:range/(sound??343)));
    }
    return {update,release(){
      previous=undefined;
      pump?.(315,0);
      air(180,0);struts(900,0);fluid(300,0);cavity(110,0);
    }};
  });
  return {
    release(){
      for(const group of groups)group.release();
      for(const source of active)source.stop();
      active.clear();
    },
    update(s:Circuit,dt:number,eye?:Eye,sound?:number){
      const pose=gearMotion(s.gear);
      for(const group of groups)group.update(s,pose,dt,eye,sound);
    }
  };
}
