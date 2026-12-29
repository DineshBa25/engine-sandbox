import {seeded} from "../../city/plan";

// Trent 900 reference speed at 100% LP (EASA E.012). The aircraft
// simulates indicated N1 as physical shaft speed, without FADEC corrections.
export const bladesPerFan=24,fanRadius=116*.0254/2;
export const fanHz=(n1:number)=>n1*2900/6000;
export const inboard=(index:number)=>index===1 || index===2;

// Fraction of nominal bypass velocity at full reverse.
export const reverseSpeed=(n1:number)=>Math.min(1,Math.max(0,n1/55));
export const speedOfSound=(height:number)=>Math.sqrt(1.4*287.05*(288.15-.0065*Math.min(11000,height)));

// Supersonic blade-relative flow sends a train of shocks out of the
// inlet. Estimate fan face velocity from the tip speed and free stream.
// Standard troposphere lapse rate, capped at the tropopause.
export function tipMach(n1:number,speed:number,height:number){
  const rim=2*Math.PI*fanRadius*fanHz(n1);
  const axial=Math.max(speed,rim*.37);
  return Math.hypot(rim,axial)/speedOfSound(height);
}

// Forward flow reduces the subsonic inlet tones associated with static
// inflow distortion (NASA NTRS 19790006704). Fade it out as shocks
// take over. Speed is in m/s in the source aircraft's frame.
export function flightInlet(speed:number,mach:number){
  const t=Math.min(1,Math.max(0,(speed-8)/56));
  return t*t*(3-2*t)*Math.min(1,Math.max(0,(1.07-mach)/.26));
}

// Slight differences in the spacing and strength of blade shocks give
// each engine a repeatable set of shaft harmonics. Sum their Fourier
// coefficients once per engine. Blade-passing tones have a separate voice.
export function combinationTones(engine:number){
  const random=seeded(9051+engine*3829);
  const real=new Float32Array(bladesPerFan),imag=new Float32Array(bladesPerFan);
  for(let blade=0;blade<bladesPerFan;blade++){
    const arrival=(blade+.16*(random()-.5))*Math.PI*2/bladesPerFan;
    const strength=.85+.3*random();
    for(let k=1;k<bladesPerFan;k++){
      // Favour the mid orders. The low ones already transmit through
      // the mounts and the blade-passing tone has its own source.
      const envelope=(k*k/(19+k*k))/(1+(k/10)**2.82);
      real[k]+=strength*envelope*Math.cos(k*arrival);
      imag[k]+=strength*envelope*Math.sin(k*arrival);
    }
  }
  return {real,imag};
}

// Rotor wakes passing the outlet guide vanes radiate aft. Use a
// stronger second blade-passing harmonic in that direction (NASA
// 19990031947, fig. 14). The relative levels and sidebands are estimates.
// Put all orders on one shaft clock per fan so they stay phase locked.
export function outletTones(engine:number){
  const random=seeded(90072+engine*101);
  const real=new Float32Array(3*bladesPerFan+3),imag=new Float32Array(real.length);
  const azimuth=random()*2*Math.PI;
  for(const [n,level] of [[1,.46],[2,1],[3,.24]]){
    const phase=n*azimuth+.17*random();
    for(let i=-2;i<=2;i++){
      const k=n*bladesPerFan+i;
      const amplitude=level*(i ? (.09+.12*random())/Math.abs(i):1);
      const angle=phase+(i ? 2*Math.PI*random():0);
      real[k]=amplitude*Math.cos(angle);
      imag[k]=amplitude*Math.sin(angle);
    }
  }
  return {real,imag};
}
