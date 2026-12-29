import {reverseSpeed} from "./fan";
import {cascadeStation,nozzleStation,pylonFrame,rotorStation} from "./pylon";
import {coreLoad,fanLoad,type Core} from "./core";
import {engineRate} from "./fuel";
import {exhaustStream} from "./exhaust";
import type {EngineSample} from "./soundHistory";

type Velocity={x:number;y:number;z:number};
export type EngineEar={x:number;y:number;z:number;rightX:number;rightY?:number;rightZ:number;velocity?:Velocity};

export function soundField(x:number,y:number,z:number,ear:EngineEar,cabin:boolean,sound=340.29){
  let dx=x-ear.x,dy=y-ear.y,dz=z-ear.z,pitch=1,delay=0;
  const v=ear.velocity;
  if(v){
    // Retarded position for a subsonic, locally straight pass.
    // |r - v*t| = c*t. Use the same ray for Doppler, gain and pan.
    const a=sound*sound-v.x*v.x-v.y*v.y-v.z*v.z;
    if(a>0){
      const dot=dx*v.x+dy*v.y+dz*v.z;
      const t=(Math.sqrt(dot*dot+a*(dx*dx+dy*dy+dz*dz))-dot)/a;
      delay=t;
      dx-=v.x*t;dy-=v.y*t;dz-=v.z*t;
      const radial=(dx*v.x+dy*v.y+dz*v.z)/Math.max(.01,sound*t);
      pitch=sound/(sound+radial);
    }
  }
  const range=Math.sqrt(dx*dx+dz*dz+dy*dy+1);
  const pan=(dx*ear.rightX+dy*(ear.rightY??0)+dz*ear.rightZ)/range;
  // Soften the inverse-distance law within a nacelle length. The ear
  // may be close to the cowl when orbiting or looking down a wing.
  const gain=(cabin ? 18:26)/Math.sqrt(range*range+100);
  return {pan:.9*pan,gain,front:dx/range,pitch,delay,range};
}

// Resolve the inlet and jet independently. At a window over the wing,
// the compressor can be ahead of the listener and the jet behind them.
export function engineField(engine:{x:number;y:number;z:number},tip:number,ear:EngineEar,cabin:boolean,sound=340.29,pitch=0,cascade=false){
  const mount=pylonFrame(engine.z,tip,pitch);
  const source=(station:number)=>{
    const {x,y,z}=mount.point(engine.x+station,engine.y);
    return soundField(x,y,z,ear,cabin,sound);
  };
  const fan=source(rotorStation),jet=source(nozzleStation);
  // Centre of the exposed row of turning vanes, 3.01 m + half
  // the 0.73 m sleeve travel. Sample that point on a moving pass.
  return {fan,jet,mixing:source(nozzleStation+8),cascade:cascade ? source(cascadeStation):undefined,
    inlet:fan.gain*(1+.56*fan.front),rear:jet.gain*(1-.66*jet.front)};
}

// The largest turbulent structures radiate well downstream of the
// small eddies at the lip (NASA 20090015381). Estimate their centre
// at eight metres aft. An estimated velocity exponent of 5.6 for
// heated jet intensity gives 2.8 for pressure (NASA 20120002931).
export function mixingNoise(sample:EngineSample){
  const {n1,reverse,airspeed}=sample;
  const {heat,mixed}=exhaustStream(sample,n1,reverse,airspeed);
  return {hz:38+32*mixed,pressure:mixed**2.8*(.48+.52*heat)};
}

// NASA NTRS 19740009391, cascade reverser tests. Measured acoustic power
// rose roughly as jet velocity to the 4.5–6 power. Use fan speed as
// a velocity proxy and its 2.6 power for pressure. Directivity and
// the relative level at idle are estimates for this installation.
export function reversePressure(n1:number,open:number,front:number){
  const velocity=reverseSpeed(n1);
  return open*velocity**2.6*(1+.12*front-.14*front*front);
}

// Pressure envelopes are estimated. Fuel contributes immediately at
// light-off, even while N1 is still near zero. With fuel off, the fan
// and compressors coast without sustaining the hot jet.
type Combustion=Pick<Core,"lit"|"n2"|"n3"|"fire"> & {flow?:number};
export function engineFlow(state:Combustion,n1:number,reverse:number){
  const load=fanLoad(n1);
  const flame=state.lit ? Math.min(1,state.n3/52):0;
  // The first flame is audible right away. Build the low-frequency
  // pressure pulse over the next third of a second as the annulus lights.
  const burst=state.fire*Math.min(1,5*(1-state.fire));
  // During a thrust change the hot core leads the large fan. Reflect
  // that difference in the burner while bypass noise follows N1.
  const lead=Math.max(-.16,Math.min(.16,coreLoad(state.n3)-load));
  const gas=flame*(.85+.15*load+1.95*lead)+burst;
  const bypass=(n1/21)**1.32*(1-.72*reverse);
  // The nozzle hears the metered fuel at emission time. A rapid power
  // reduction quiets the combustor before the fan loses its momentum.
  // Keep the ignition pulse separate from sustained heat release.
  const fuel=state.lit ? (state.flow??engineRate(state,1)):0;
  const heat=Math.sqrt(Math.max(0,(fuel-.255)/(2.605-.255)));
  const rumble=(.36+1.74*heat+.52*lead)*flame+1.6*burst;
  const combustion=.145*gas+(.22*heat+.24*lead)*flame;
  const jet=.031*bypass+.049*gas+.097*burst;
  // The LP stage is in the core. It keeps radiating through the rear
  // nozzle as the bypass blocker doors close. Use the HP rotor's lead
  // to soften a run-down relative to a run-up at the same fan speed.
  const turbine=Math.min(1,(n1/10)**1.18)*(state.lit ? Math.min(1,state.n3/59)*(1+2.1*lead):.17);
  return {rumble,combustion,jet,turbine};
}

export function intakeFlow(fan:Combustion,fanSpeed:number){
  // Only residual windmilling flow remains after cutoff. Avoid pinning
  // inlet noise at idle strength for the first seconds of the coast.
  return fan.lit ? Math.min(1,.55*fan.n3/59+.45*fan.n2/43):.53*(fanSpeed/21)**1.5;
}
