import { firingOrder, inlineFours, type InlineFour } from "./inlineFour";

// One revolution of this oscillator is a complete 720 degree cycle.
// Sum four discrete pulses in the frequency domain, retaining the small
// differences between runners as the crank rate changes. The timbres are
// approximations, not measurements of factory exhausts.
export function exhaustSpectrum(model:InlineFour,intake=false) {
  const real=new Float32Array(97),imag=new Float32Array(97);
  const weights=model==="integra" ? [1,.92,.975,.87]:[1,.83,.925,.96];
  const decay=intake ? .215:model==="integra" ? .135:.22;
  for(let n=1;n<real.length;n++) {
    const harmonic=n/4;
    const strength=Math.exp(-decay*harmonic)/4;
    for(let i=0;i<firingOrder.length;i++) {
      const cyl=firingOrder[i]-1;
      const phase=n*(i*Math.PI/2+(intake ? .18:0));
      const level=strength*weights[cyl];
      real[n]+=level*Math.cos(phase);
      imag[n]+=level*Math.sin(phase);
    }
  }
  return {real,imag};
}

export function timedEngine(ctx:AudioContext,model:InlineFour,
  exhaust:OscillatorNode,intake:OscillatorNode,turbine:OscillatorNode,low:OscillatorNode) {
  const truck=model==="sierra";
  const size=inlineFours[model].cc/1498;
  for(const source of [exhaust,intake]) {
    const {real,imag}=exhaustSpectrum(model,source===intake);
    source.setPeriodicWave(ctx.createPeriodicWave(real,imag));
  }
  turbine.type="sine";
  // A fixed duct resonance emphasizes different orders as the engine sweeps.
  const duct=ctx.createBiquadFilter();
  duct.type="bandpass";
  duct.frequency.value=truck ? 305:525;
  duct.Q.value=1.55;
  const silencer=ctx.createBiquadFilter();
  silencer.type="peaking";
  silencer.frequency.value=truck ? 106:178;
  silencer.Q.value=.85;
  silencer.gain.value=truck ? 6:4;
  exhaust.connect(silencer);
  intake.connect(duct);
  function tune(rpm:number,boost:number) {
    const now=ctx.currentTime;
    const cycle=rpm/120;
    exhaust.frequency.setTargetAtTime(cycle,now,.023);
    intake.frequency.setTargetAtTime(cycle,now,.023);
    low.frequency.setTargetAtTime(cycle*4,now,.023);
    turbine.frequency.setTargetAtTime((490+boost*1970)/Math.sqrt(size),now,.084);
  }
  return {duct,silencer,truck,tune};
}
