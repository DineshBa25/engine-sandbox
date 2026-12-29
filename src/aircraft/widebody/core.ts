// Three independent shafts. Reference speeds are from EASA E.012. Rates,
// temperatures and starter thresholds are estimates for the short B3 start.
export const fanIdle=21;
export const ipHz=(n2:number)=>n2*8300/6000;
export const hpHz=(n3:number)=>n3*12200/6000;
const ipIdle=43,hpIdle=59,ambient=15;
// A straight line between idle and the rated trims put the four fans at
// equally spaced frequencies at every intermediate throttle setting.
// Estimate small differences in the part-load response of each engine.
// The corrections sum to zero and taper out at both calibration points.
const trim=[-.0032,.0024,-.0006,.0014];
export function fanTarget(index:number,demand:number){
  return fanIdle+demand*(1-.006*index+trim[index]*(1-demand/72));
}
export const fanLoad=(n1:number)=>Math.max(0,(n1-fanIdle)/72);
export const coreLoad=(n3:number)=>Math.max(0,(n3-hpIdle)/37);
const chase=(v:number,to:number,step:number)=>v+Math.max(-step,Math.min(step,to-v));
// Resolve the last fraction of a tachometer division to the set point.
// This also gives the idle and reverse interlocks a definite end state.
function lag(speed:number,target:number,dt:number,tau:number){
  const gap=target-speed;
  return Math.abs(gap)<.018 ? target:speed+gap*(1-Math.exp(-dt/tau));
}

// Ground shutdown, no forward flow. Approximate resisting torque as
// a speed-dependent load plus bearing friction. Integrate to rest
// without letting a long playback step spin the shaft backwards.
// Rates preserve the short B3 turnaround and are not Trent test data.
function coast(speed:number,dt:number,rate:number,friction:number){
  return speed>0 ? Math.max(0,speed+(speed+friction)*Math.expm1(-rate*dt)):0;
}

export class Core{
  private readonly response:number;
  constructor(index=0){
    // Small fixed differences in acceleration, independent of the
    // steady thrust trim. No random pitch modulation on the audio side.
    this.response=[1.009,.986,1.015,.99][index]??1;
  }
  n2=0;
  n3=0;
  egt=ambient;
  starter=false;
  // Starter output expressed as equivalent N3 on the engine side of
  // the clutch. The air turbine freewheels after valve closure.
  starterSpeed=0;
  air=0;
  lit=false;
  // A momentary rise in exhaust energy during light-off.
  fire=0;
  mode(fan:number){
    if(!this.lit)return this.starter ? "MOTOR":fan || this.n3 ? "COAST":"OFF";
    return this.starter ? "IGN":fan<fanIdle ? "ACCEL":"RUN";
  }

  steady(n1:number){
    this.lit=true;
    this.starter=false;
    this.air=this.starterSpeed=this.fire=0;
    const demand=fanLoad(n1);
    this.n2=ipIdle+51*demand;
    this.n3=hpIdle+37*demand;
    this.egt=423+374*demand;
  }

  step(dt:number,fan:number,target:number){
    this.fire=Math.max(0,this.fire-dt*.58);
    this.starter=target>0 && this.n3<47;
    // Air flow falls away over a short interval after starter cutout.
    this.air=chase(this.air,this.starter ? 1:0,dt*(this.starter ? 3.8:.63));
    if(!this.starter)this.starterSpeed=Math.max(0,(this.starterSpeed+6)*Math.exp(-.84*dt)-6);
    if(!target){
      this.lit=false;
      // Even on a simultaneous cut, the four installations have
      // slightly different inertial responses. The fan coasts longest.
      const t=dt*this.response;
      this.n2=coast(this.n2,t,.104,5.4);
      this.n3=coast(this.n3,t,.143,5.2);
      this.egt+=(ambient-this.egt)*(1-Math.exp(-dt/42));
      return coast(fan,t,.059,5.5);
    }
    // The pneumatic starter drives only the HP compressor. Fuel enters
    // after airflow builds up. The fan initially turns in the induced flow.
    const demand=fanLoad(target);
    const starting=fan<fanIdle;
    const hp=coreLoad(this.n3);
    const accel=this.lit ? (this.starter ? 4.7:3.34)*this.response:4.36;
    // Fuel first accelerates the high-pressure rotor. Limit the rise
    // near idle and rated thrust and allow faster changes in mid range.
    const rate=demand>hp ? 8.84-12.6*(hp-.5)**2:9.3+.65*hp;
    this.n3=chase(this.n3,hpIdle+37*demand,(starting ? accel:rate*this.response)*dt);
    if(this.starter)this.starterSpeed=this.n3;
    if(!this.lit && this.n3>=18){
      this.lit=true;
      this.fire=1;
    }
    if(!this.lit){
      this.n2=this.n3*.23;
      return this.n2*.22;
    }
    // Reduced-order gas path. The IP and LP turbines see the work
    // available downstream of the preceding spool. The fan carries
    // more inertia and continues accelerating briefly on a quick cut.
    const hot=coreLoad(this.n3);
    const ipTarget=ipIdle+51*hot;
    this.n2=starting ? chase(this.n2,ipIdle+51*demand,3.1*dt*this.response):lag(this.n2,ipTarget,dt,.16/this.response);
    const heat=423+374*hot+154*this.fire+104*Math.max(0,1-this.n2/ipIdle);
    this.egt+=(heat-this.egt)*(1-Math.exp(-dt/1.62));
    if(starting)return Math.min(fanIdle,fan+dt*this.response*(.4+1.45*this.n2/ipIdle));
    const lpTarget=fanIdle+72*Math.max(0,(this.n2-ipIdle)/51);
    return lag(fan,lpTarget,dt,(lpTarget>fan ? .34:.228)/this.response);
  }
}
