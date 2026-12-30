import type {Circuit} from "./circuit";
import {reversePressure,type EngineEar} from "./engineSound";
import {fanHz,inboard} from "./fan";
import {sleeveRate} from "./reverseDrive";
import {coreLoad,fanLoad,ipHz} from "./core";
import {bodyGear,cabinHalfWidth,engines,noseGear,wingGear} from "./dimensions";
import {grassBump,runwayTexture} from "./groundLoad";
import {rainSound} from "../jet/rainSound";
import {wiperSound} from "../../city/weather/wiperSound";

type Driver=(hz:number,level:number)=>void;
type Wash=(to:AudioNode,offset:number,q:number,period:number,bank?:AudioScheduledSourceNode[])=>Driver;
type Tone=(to:AudioNode,wave:PeriodicWave|undefined,bank:AudioScheduledSourceNode[],minimum?:number)=>Driver;
type Target=(param:AudioParam,value:number,time?:number)=>void;

// Glazing is a more direct path for the high bands next to a window
// (NASA NTRS 19870002889). Use the actual distance to the sidewall.
// Cutoffs and gain are estimates. The camera can lean towards the pane.
export function cabinTransmission(lateral:number,height:number){
  const upper=height>8;
  const half=cabinHalfWidth(upper);
  const gap=Math.max(0,half-Math.abs(lateral));
  const glass=1/(1+(gap/.68)**2);
  return {cutoff:(upper ? 408:514)+glass*(upper ? 438:556),gain:.32+.159*glass,
    delay:2*half/343,reflection:.53-.145*glass};
}

// Rain at the two sidewalls. The protective lining and the space
// between panes soften the short taps, particularly from the aisle.
// Use the listener's right vector so turning towards the glass moves
// that side towards the centre of the stereo image.
export function panePath(ear:EngineEar,side:number,flow:number){
  const gap=side*cabinHalfWidth(ear.y>8)-ear.z;
  const near=1/(1+Math.abs(gap)*1.65);
  return {
    gain:(.18+1.94*near)*(1-.41*flow),
    frequency:475+near*1050,
    pan:.87*side*ear.rightZ,
  };
}

// Rolling vibration transmitted through the three mounting stations on
// a side. Estimate the forcing from loaded tires only. A spinning wheel
// in the air and a stationary tire at the gate excite neither floor mode.
export function floorVibration(s:Circuit,x:number,side:number){
  if(!s.gearState.rolling)return 0;
  let energy=0;
  for(const leg of s.gearState.legs){
    if(leg.z*side<0)continue;
    // The centreline nose pair feeds both sides. Allow for the longer
    // load path from a wing truck across the root to the fuselage.
    const path=(leg.wing ? .78:leg.z ? 1:.94)/(1+Math.abs(x-leg.x)/15);
    for(const a of leg.axles){
      if(!a.contact || !a.deflection || !a.speed)continue;
      // Sample the two runway profile wavelengths used by GroundLoad.
      // Wheels on the same track encounter the same rough patches in
      // turn. Audio-rate noise carries the fine texture between them.
      const texture=a.grass ? 1.56+.56*grassBump(a.u,a.v):s.alder ? runwayTexture(-a.v,a.u):runwayTexture(a.u,a.v);
      const speed=Math.min(1.16,Math.abs(a.speed)/72);
      energy+=(path*texture)**2*(a.deflection/leg.squash)*speed**3;
    }
  }
  return Math.sqrt(energy);
}

function windowRain(ctx:BaseAudioContext,out:AudioNode,set:Target){
  const split=ctx.createChannelSplitter(2);
  const impacts=rainSound(ctx,split);
  const windows=[-1,1].map((side,i)=>{
    const filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    filter.type="lowpass";filter.Q.value=-3;
    gain.gain.value=0;
    split.connect(filter,i).connect(gain).connect(pan).connect(out);
    return (ear:EngineEar,flow:number)=>{
      const path=panePath(ear,side,flow);
      set(filter.frequency,path.frequency);
      set(gain.gain,path.gain);
      set(pan.pan,path.pan);
    };
  });
  return (s?:Circuit,ear?:EngineEar)=>{
    const flow=s?.windshield.panes.flow??0;
    impacts(s?.windshield.rain??0,flow*.42);
    if(ear)for(const apply of windows)apply(ear,flow);
  };
}

// A left and right patch of windows and overhead diffusers. Sit near a
// window to hear more of the flow at that wall. Look out and the same
// side extends ahead and behind the listener, across the stereo field.
export function interiorSound(ctx:BaseAudioContext,out:AudioNode,wash:Wash,tone:Tone,set:Target){
  const bank:AudioScheduledSourceNode[]=[];
  const bus=ctx.createGain();
  bus.gain.value=0;
  bus.connect(out);
  // Keep the direct front impacts and blade reversals in the cockpit.
  let panes:ReturnType<typeof windowRain>|undefined;
  const drives:Array<ReturnType<typeof wiperSound>|undefined>=[];
  let impacts:ReturnType<typeof rainSound>|undefined;
  let cowl:GainNode|undefined;
  function screen(s?:Circuit,speed=0){
    const rain=s?.windshield.rain??0;
    if(rain)impacts??=rainSound(ctx,bus);
    impacts?.(rain,speed);
    for(let i=0;i<2;i++){
      const motor=s?.windshield.state.motors[i];
      if(motor?.cpm && !drives[i]){
        // Keep the fast motor's higher brush velocity from masking the
        // rain impacts, air conditioning and low engine orders.
        if(!cowl){cowl=ctx.createGain();cowl.gain.value=.44;cowl.connect(bus);}
        drives[i]=wiperSound(ctx,cowl,i ? "firstOfficer":"captain");
      }
      const drive=drives[i];
      drive?.(motor,true);
      if(!motor?.cpm && drive){
        drive.release();
        drives[i]=undefined;
      }
    }
  }
  // Structure-borne vibration travels through the wing roots. Each
  // engine retains its own N1 and N2, even when N1 is still winding
  // down. Small rotor speed differences beat against one another.
  const harmonics=ctx.createPeriodicWave(new Float32Array(7),Float32Array.of(0,1,.9,.78,.52,.31,.19));
  const mounts=engines.map((engine,i)=>{
    const path=ctx.createStereoPanner();
    path.connect(bus);
    const low=tone(path,harmonics,bank,1),intermediate=tone(path,undefined,bank,1);
    let reverse:Driver|undefined,drive:Driver|undefined;
    return (s:Circuit,ear:EngineEar,transmission:number)=>{
      const dx=wingGear-ear.x,z=Math.sign(engine.z)*4-ear.z;
      set(path.pan,.43*(dx*ear.rightX+z*ear.rightZ)/Math.hypot(dx,z,2));
      const strength=transmission*(inboard(i) ? 1:.61);
      const fan=fanHz(s.n1[i]),ip=ipHz(s.cores[i].n2);
      // Core speed leads the fan on a power change. Let the narrower
      // IP vibration arrive first, then build the low orders as the
      // pylon takes the thrust. No pitch sweep on a stationary shaft.
      const load=fanLoad(s.n1[i]),lead=Math.max(0,coreLoad(s.cores[i].n3)-load);
      low(fan,(.052+.084*load)*strength*(fan/45)**2);
      intermediate(ip,(.012+.012*load+.104*lead)*strength*(ip/120)**1.73);
      // A separate low-frequency response of the structure under
      // reverse. Its direction follows the root, not the intake.
      const sleeve=s.controls.sleeve(i);
      if(!sleeve)return;
      if(sleeve.position)reverse??=wash(path,.37+i*2.1,2.2,5.39-.24*i,bank);
      reverse?.(148+1.91*fan,2.91*strength*reversePressure(s.n1[i],sleeve.position,0));
      const speed=Math.abs(sleeve.rate)/sleeveRate;
      if(speed || sleeve.strike)drive??=wash(path,.87*i,2.7,4.8+.31*i,bank);
      drive?.(114+7*i+106*speed,strength*(.21*speed+1.36*sleeve.strike));
    };
  });
  const sides=[-1,1].map((side,i)=>{
    const vents=ctx.createStereoPanner(),skin=ctx.createStereoPanner();
    vents.connect(bus);skin.connect(bus);
    const motor=tone(vents,undefined,bank);
    const fan=wash(vents,.46+2.43*i,3.2,5.68-.22*i,bank);
    const duct=wash(vents,2.31+1.74*i,.88,4.54+.48*i,bank);
    const body=wash(skin,1.71+2.41*i,.92,5.97-.61*i,bank);
    const glass=wash(skin,3.08-1.47*i,1.09,4.36+.51*i,bank);
    const floor=wash(skin,.67+i*1.38,1.24,5.12+.26*i);
    const frame=wash(skin,3.43+i*1.12,1.76,4.77+.81*i);
    const quiet=()=>{floor(62,0);frame(151,0);};
    let trim:Driver|undefined;
    return {quiet,update(s:Circuit,ear:EngineEar,flight:boolean,speed:number,wet:number){
      const upper=!flight && ear.y>8;
      const half=flight ? 1.65:cabinHalfWidth(upper);
      const near=1/(1+.42*Math.abs(half*side-ear.z));
      const ahead=-ear.rightX*side;
      const across=ear.rightZ*side;
      set(vents.pan,.67*across+.36*ahead);
      set(skin.pan,.73*across-.52*ahead);
      // Electric fans continue to recirculate at pack cutout. The
      // upper deck has a local return, the main deck a central mixer.
      const t=s.elapsed,flow=s.air.supply;
      const air=.68*flow+.32*Math.min(1,.79*s.air.ground+(i ? s.air.left:s.air.right));
      const speedHz=(flight ? 154:upper ? 127:113)+1.34*i+.32*Math.sin(t*1.27+i);
      const position=(.61+.49*near)*(flight ? .86:upper ? 1:.93);
      motor(speedHz,.00115*position);
      fan(speedHz*(upper ? 2.7:3.5),.057*position);
      duct(376+air*(flight ? 775:upper ? 517:352),.05*position*air**1.6);
      // Turbulent boundary layer. Higher frequencies penetrate the
      // flight deck glazing. The deeper wake aft excites lower bands.
      const aft=Math.min(1,Math.max(0,(ear.x-17)/38));
      const eddy=1+.061*Math.sin(t*(2.9+i)+Math.sin(t*3.7))+.035*Math.sin(t*(8.7+i));
      const pressure=speed**2*(.59+.72*near)*eddy;
      body(83+speed*(152-51*aft),pressure*(.124+.041*aft)*(upper ? .78:1));
      // As droplets shed into the boundary layer the patter gives way
      // to a wash. Follow local rain and the film left on the window.
      const {panes,rain}=s.windshield;
      const spray=panes.flow*(.58*rain+.42*panes.film)*near;
      const water=flight ? 1+.42*wet:1+.42*rain+spray*3.8;
      glass(327+speed*(flight ? 812:458-135*aft)+(!flight ? 540*spray:0),
        pressure*(flight ? .052:upper ? .028:.022)*water);
      const gear=s.gearState;
      const vibration=floorVibration(s,ear.x,side)*(upper ? .78:1);
      // Leave the higher-frequency rattle mainly on the lower deck.
      // Let these two filters stop independently during the airborne leg.
      floor((upper ? 63:56)+3*i,vibration*2.23);
      frame((upper ? 147:163)+5*i,vibration*(upper ? .84:1.15));
      // Short trim vibration travels through the floor after each
      // truck loads. Forward passengers hear the nose gear more clearly.
      const main=gear.mains+.15*gear.pavement.main;
      const front=gear.nose+.13*gear.pavement.nose;
      // Rapid changes in wing loading also excite the sidewall nearest
      // that wing root. A held deflection adds no sustained noise.
      const flex=Math.min(1,Math.max(0,(Math.abs(s.controls.tipRate(side))-.45)/2.7));
      const shake=flight ? 0:main/(1+Math.abs(ear.x-bodyGear)/21)+front/(1+Math.abs(ear.x-noseGear)/17)
        +.41*flex/(1+Math.abs(ear.x-wingGear)/17);
      if(shake)trim??=wash(skin,1.37+2.13*i,3.12,5.17+.36*i,bank);
      trim?.((upper ? 433:372)+51*i+93*shake-135*flex,1.58*shake*near);
    }};
  });
  return {
    update(s:Circuit,ear:EngineEar,flight:boolean,speed:number,wet:number){
      set(bus.gain,1,.043);
      screen(flight ? s:undefined,speed);
      if(!flight && s.windshield.rain)panes??=windowRain(ctx,bus,set);
      panes?.(flight ? undefined:s,ear);
      const transmission=(flight ? .46:ear.y>8 ? .62:1)/(1+Math.abs(ear.x-wingGear)/22);
      for(const mount of mounts)mount(s,ear,transmission);
      for(const side of sides)side.update(s,ear,flight,speed,wet);
    },
    release(){
      screen();
      panes?.();
      for(const side of sides)side.quiet();
      set(bus.gain,0,.022);
      for(const source of bank)source.stop(ctx.currentTime+.22);
    },
  };
}
