import {seeded} from "../../city/plan";

// Trent 900 reference speed at 100% LP (EASA E.012). The aircraft
// simulates indicated N1 as physical shaft speed, without FADEC corrections.
export const bladesPerFan=24,fanRadius=116*.0254/2;
// Estimated count for the visible fifth LP stage and its acoustic order.
export const lastStageBlades=98;
export const fanHz=(n1:number)=>n1*2900/6000;
// Independent initial shaft angles in radians, shared with the baked
// visitor. After the first start each shaft stops wherever it coasts.
export const fanRestAngles=[.38,2.69,5.47,4.21] as const;
export const inboard=(index:number)=>index===1 || index===2;
const rimSpeed=(n1:number)=>2*Math.PI*fanRadius*fanHz(n1);
export const axialSpeed=(n1:number)=>.37*rimSpeed(n1);

// Fraction of nominal bypass velocity at full reverse.
export const reverseSpeed=(n1:number)=>Math.min(1,Math.max(0,n1/55));
export const speedOfSound=(height:number)=>Math.sqrt(1.4*287.05*(288.15-.0065*Math.min(11000,height)));

// Supersonic blade-relative flow sends a train of shocks out of the
// inlet. Estimate fan face velocity from the tip speed and free stream.
// Standard troposphere lapse rate, capped at the tropopause.
export function tipMach(n1:number,speed:number,height:number){
  const rim=rimSpeed(n1);
  const axial=Math.max(speed,axialSpeed(n1));
  return Math.hypot(rim,axial)/speedOfSound(height);
}

const unit=(v:number)=>Math.max(0,Math.min(1,v));
// Cranfield, Intake Ground Vortex Characteristics (2012).
// The upstream streamtube has area A_fan * U_fan / U_free.
// Ground interaction falls away as its radius shrinks below the
// height of the intake axis. Allow for the spinner and for the
// non-circular capture area close to the pavement (estimates).
export function groundIngestion(n1:number,speed:number,axisHeight:number){
  const axial=axialSpeed(n1);
  if(!axial || axisHeight>=6)return 0;
  const ratio=speed*axisHeight**2/(axial*(fanRadius**2-.476**2));
  const overlap=unit((1.13-ratio)/.78);
  return overlap*overlap*(3-2*overlap)*unit((6-axisHeight)/3)*unit((n1-35)/45);
}

// Intermittent distortion as the vortex wanders past the lip. The
// visible column and the fan hear the same event at emission time.
export function ingestionPulse(index:number,time:number){
  const a=time*(2.74+.21*index)+index*3.82;
  return unit(.55+.31*Math.cos(a)+.24*Math.sin(2.17*a)+.12*Math.cos(5.32*a));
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
      // Attenuate the higher shock orders through the duct. Keep the
      // lower orders audible through the roar, with shaft imbalance
      // at 1/rev left mainly to the mounts. Estimated transfer curve.
      const envelope=(k*k/(8+k*k))/(1+(k/7.6)**2.74);
      real[k]+=strength*envelope*Math.cos(k*arrival);
      imag[k]+=strength*envelope*Math.sin(k*arrival);
    }
  }
  return {real,imag};
}

// A nonuniform inlet produces a family of sidebands around blade
// passage. Put all three sets on the shaft clock. Their small,
// repeatable phase differences vary between the four fans.
export function inletTones(engine:number){
  const random=seeded(1671+4729*engine);
  const real=new Float32Array(3*bladesPerFan+4),imag=new Float32Array(real.length);
  const phase=2*Math.PI*random();
  for(const [j,level] of [1,.38,.14].entries()){
    for(let i=-3;i<=3;i++){
      const k=(j+1)*bladesPerFan+i;
      const strength=level*(i ? (.17+.21*random())/Math.abs(i):1);
      const angle=(j+1)*phase+(i ? random()*2*Math.PI:0);
      real[k]=strength*Math.cos(angle);
      imag[k]=strength*Math.sin(angle);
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

// LP rotor/stator interaction. Give each exhaust its own wake pattern
// around the blade passage frequency without detuning the common shaft.
export function turbineTones(engine:number){
  const random=seeded(19362+7901*engine);
  const real=new Float32Array(lastStageBlades+5),imag=new Float32Array(real.length);
  for(let i=-4;i<=4;i++){
    const k=lastStageBlades+i;
    const amplitude=i ? (.23+.25*random())/Math.abs(i):1;
    const angle=2*Math.PI*random();
    real[k]=amplitude*Math.cos(angle);
    imag[k]=amplitude*Math.sin(angle);
  }
  return {real,imag};
}
