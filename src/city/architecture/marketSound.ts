import { coolerFace, coolerOffsets, insideMarket, marketFront, station } from "../fuel";
import type { Pose } from "../plan";
import { doorTrack, type marketDoor } from "./marketDoor";

type Motion=Pick<ReturnType<typeof marketDoor>,"speed"|"opening">;

// Split exterior sound at the actual entrance. Behind the sidelights the
// opening subtends less of the listener's field than in the centre aisle.
export function marketLevels(p:Pose,door:Motion) {
  const dx=station.x-p.x,dz=doorTrack-p.z;
  if(Math.abs(dx)>13 || p.height<0 || p.height>=3.78 || dz>10 || dz< -7.4)return;
  const inside=insideMarket(p);
  if(!inside && p.z>marketFront)return;
  const x=Math.sin(p.heading),z=-Math.cos(p.heading);
  const distance=Math.hypot(dx,dz,1.17);
  const doorPan=(x*dx+z*dz)/distance;
  const portal=door.opening/(1+.10*(p.z-marketFront)**2+.55*dx*dx);
  const motor=Math.max(0,1-distance/10)/(1+.11*distance*distance);

  // Treat the ten evaporators as distributed sources indoors. Outside,
  // their only audible path is through the doorway.
  let energy=0,balance=0;
  const depth=coolerFace-p.z;
  for(const offset of coolerOffsets)for(const side of [-1,1]) {
    const lateral=dx+side*offset;
    const d2=1+lateral*lateral+depth*depth;
    energy+=1/d2;
    balance+=(x*lateral+z*depth)/(d2*Math.sqrt(d2));
  }
  return {inside,portal,motor,doorPan,
    fan:Math.sqrt(energy)*(inside ? 1:portal),
    fanPan:inside ? balance/energy:doorPan};
}

// Reuse the street noise buffer with independent read heads. No new
// samples or continuously running oscillators outside this storefront.
function machinery(ctx:BaseAudioContext,output:AudioNode,noise:AudioBuffer) {
  function voice(offset:number,harmonics:number[],tone:number,q:number) {
    const air=ctx.createBufferSource(),band=ctx.createBiquadFilter(),level=ctx.createGain();
    const motor=ctx.createOscillator(),hum=ctx.createGain(),pan=ctx.createStereoPanner();
    air.buffer=noise;
    air.loop=true;
    band.type="bandpass";
    band.Q.value=q;
    motor.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length),new Float32Array(harmonics)));
    hum.gain.value=tone;
    level.gain.value=0;
    air.connect(band).connect(level);
    motor.connect(hum).connect(level);
    level.connect(pan).connect(output);
    air.start(ctx.currentTime,offset);
    motor.start();
    return {
      mix(now:number,amount:number,bearing:number,rate:number,hz:number,centre:number) {
        level.gain.setTargetAtTime(amount,now,.034);
        pan.pan.setTargetAtTime(bearing,now,.055);
        air.playbackRate.setTargetAtTime(rate,now,.061);
        band.frequency.setTargetAtTime(centre,now,.048);
        motor.frequency.setTargetAtTime(hz,now,.035);
      },
      stop(now:number) {
        level.gain.setTargetAtTime(0,now,.023);
        air.stop(now+.18);
        motor.stop(now+.18);
      }
    };
  }
  const cooler=voice(.51,[0,.5,1,.24,.17,0,.07],.102,1.1);
  const track=voice(1.21,[0,.61,1,.27,.18,.06],.043,1.16);
  return {cooler,track};
}

// Rubber seals meeting at the centre leave a short, damped double tap.
function seal(ctx:BaseAudioContext,output:AudioNode,noise:AudioBuffer,level:number,pan:number) {
  const now=ctx.currentTime;
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  const envelope=ctx.createGain(),bearing=ctx.createStereoPanner();
  source.buffer=noise;
  filter.type="lowpass";
  filter.frequency.setValueAtTime(1250,now);
  filter.frequency.exponentialRampToValueAtTime(325,now+.06);
  bearing.pan.value=pan;
  envelope.gain.setValueAtTime(0,now);
  envelope.gain.linearRampToValueAtTime(level*.46,now+.003);
  envelope.gain.exponentialRampToValueAtTime(.0001,now+.038);
  envelope.gain.linearRampToValueAtTime(level*.23,now+.043);
  envelope.gain.exponentialRampToValueAtTime(.0001,now+.123);
  source.connect(filter).connect(envelope).connect(bearing).connect(output);
  source.start(now,.68,.13);
}

export function marketSound(ctx:BaseAudioContext,output:AudioNode,noise:AudioBuffer) {
  let active:ReturnType<typeof machinery>|undefined;
  let closing=false;
  return (p:Pose,door:Motion,listening:boolean)=>{
    const now=ctx.currentTime;
    const levels=listening ? marketLevels(p,door):undefined;
    if(levels && closing && door.opening===0 && levels.motor>0)
      seal(ctx,output,noise,levels.motor,levels.doorPan);
    closing=!!levels && door.speed<0;
    if(!levels || (!levels.fan && !(levels.motor && door.speed))) {
      if(active) {
        active.track.stop(now);
        active.cooler.stop(now);
        active=undefined;
      }
      return 0;
    }
    active??=machinery(ctx,output,noise);
    const {inside,portal,fan,fanPan,motor,doorPan}=levels;
    const flutter=Math.sin(now*1.77)+.47*Math.sin(now*3.09);
    active.cooler.mix(now,fan*.061*(1+.044*flutter),fanPan,.43+.014*flutter,
      59.3+.17*flutter,inside ? 438+23*flutter:275);
    // A toothed belt and its rollers slow together at either end of travel.
    // At 0.7 m/s a representative 5 mm pitch passes 140 teeth per second.
    const speed=Math.abs(door.speed);
    const roll=1+.09*Math.cos(door.opening*47)+.044*Math.sin(door.opening*83);
    active.track.mix(now,motor*Math.sqrt(speed)*roll*.24,doorPan,.21+.73*speed,
      Math.max(32,200*speed),286+1000*speed);
    return inside ? portal:0;
  };
}
