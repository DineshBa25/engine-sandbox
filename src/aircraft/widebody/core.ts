// Three independent shafts. Reference speeds are from EASA E.012. Rates,
// temperatures and starter thresholds are estimates for the short B3 start.
export const fanIdle=21;
export const ipHz=(n2:number)=>n2*8300/6000;
export const hpHz=(n3:number)=>n3*12200/6000;
const ipIdle=43,hpIdle=59,ambient=15;
const load=(n1:number)=>Math.max(0,(n1-fanIdle)/72);
const chase=(v:number,to:number,step:number)=>v+Math.max(-step,Math.min(step,to-v));

export class Core{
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
    const demand=load(n1);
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
      this.n2=Math.max(0,this.n2-dt*2.04);
      this.n3=Math.max(0,this.n3-dt*3.37);
      this.egt+=(ambient-this.egt)*(1-Math.exp(-dt/42));
      return Math.max(0,fan-.79*dt);
    }
    // The pneumatic starter drives only the HP compressor. Fuel enters
    // after airflow builds up. The fan initially turns in the induced flow.
    const demand=load(target);
    const accel=this.lit ? this.starter ? 4.7:3.34:4.36;
    this.n3=chase(this.n3,hpIdle+37*demand,(fan<fanIdle ? accel:7.2)*dt);
    if(this.starter)this.starterSpeed=this.n3;
    if(!this.lit && this.n3>=18){
      this.lit=true;
      this.fire=1;
    }
    if(!this.lit){
      this.n2=this.n3*.23;
      return this.n2*.22;
    }
    this.n2=chase(this.n2,ipIdle+51*demand,(fan<fanIdle ? 3.1:8.9)*dt);
    const heat=423+374*load(fan)+154*this.fire+104*Math.max(0,1-this.n2/ipIdle);
    this.egt+=(heat-this.egt)*(1-Math.exp(-dt/1.62));
    if(fan<fanIdle)return Math.min(fanIdle,fan+dt*(.4+1.45*this.n2/ipIdle));
    return chase(fan,target,dt*12.7);
  }
}
