import {nozzleStation,pylonPose,rotorStation} from "./pylon";
import type {Core} from "./core";

type Eye={x:number;y:number;z:number;rightX:number;rightZ:number};

// Resolve the inlet and jet independently. At a window over the wing,
// the compressor can be ahead of the listener and the jet behind them.
export function engineField(engine:{x:number;y:number;z:number},tip:number,ear:Eye,cabin:boolean){
  const {y,z}=pylonPose(engine,tip);
  const dz=z-ear.z,dy=y-ear.y;
  function source(station:number){
    const dx=engine.x+station-ear.x;
    const range=Math.sqrt(dx*dx+dz*dz+dy*dy+1);
    const pan=(dx*ear.rightX+dz*ear.rightZ)/range;
    // Soften the inverse-distance law within a nacelle length. The ear
    // may be close to the cowl when orbiting or looking down a wing.
    const gain=(cabin ? 18:26)/Math.sqrt(range*range+100);
    return {pan:.9*pan,gain,front:dx/range};
  }
  const fan=source(rotorStation),jet=source(nozzleStation);
  return {fan,jet,inlet:fan.gain*(1+.56*fan.front),rear:jet.gain*(1-.66*jet.front)};
}

// Pressure envelopes are estimated. Fuel contributes immediately at
// light-off, even while N1 is still near zero. With fuel off, the fan
// and compressors coast without sustaining the hot jet.
export function engineFlow(state:Core,n1:number,reverse:number){
  const load=Math.max(0,(n1-20)/74);
  const flame=state.lit ? Math.min(1,state.n3/52):0;
  const gas=flame*(.85+.15*load)+state.fire;
  const bypass=(n1/21)**1.32*(1-.72*reverse);
  const rumble=.34*flame+1.26*load*flame+1.72*state.fire;
  const combustion=.18*gas/(1+.65*load);
  const jet=.031*bypass+.049*gas+.097*state.fire;
  // Only residual windmilling flow remains after cutoff. Avoid pinning
  // inlet noise at idle strength for the first seconds of the coast.
  const intake=state.lit ? Math.min(1,.55*state.n3/59+.45*state.n2/43):.53*(n1/21)**1.5;
  return {rumble,combustion,jet,intake};
}
