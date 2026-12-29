import type {Core} from "./core";

const move=(x:number,target:number,step:number)=>x+Math.max(-step,Math.min(step,target-x));

// PW980A. The gas generator (N2) drives a free turbine (N1) through the
// gas stream. The latter drives the load compressor and generators. ATA 49
// gives the sequencing thresholds. Acceleration and load response are estimates.
export class AuxiliaryPower{
  door=0;
  n1=0;
  n2=0;
  lit=false;
  starter=false;
  bleed=0;
  private cooling=0;
  get available(){return this.lit && this.n1>=95;}
  get mode(){
    if(this.cooling)return "COOL";
    if(this.available)return this.bleed>.01 ? "BLEED":"AVAIL";
    if(this.lit || this.starter)return "START";
    return this.n1 || this.n2 ? "COAST":this.door ? "FLAP":"OFF";
  }
  step(dt:number,request:boolean,cores:Core[],packLoad:number,supplied=true){
    if(!supplied){
      request=this.lit=false;
      this.cooling=0;
    }
    if(request){
      this.cooling=0;
      this.door=Math.min(1,this.door+dt/3.6);
      if(this.door<1)return;
      // The electric starter may only turn with a clear inlet.
      // Individual air turbine starter valves can overlap. Unload the
      // compressor as each valve closes, keeping N1 governed under load.
      let air=0;
      if(this.available)for(const core of cores)air+=core.air;
      this.bleed=move(this.bleed,Math.min(1,air*.41+packLoad),dt*1.1);
      const target=86+11*this.bleed;
      this.n2=move(this.n2,target,dt*(!this.lit ? 3.2:this.n2<82 ? 4.3:6.5));
      this.starter=this.n2<40;
      this.lit=this.n2>=8;
      const speed=this.lit ? Math.max(0,Math.min(100,(this.n2-11)*1.36)):0;
      this.n1=move(this.n1,speed,dt*5.9);
      return;
    }
    this.bleed=0;
    this.starter=false;
    // Taking control during a runway exit can cancel a start in progress.
    if(!this.cooling && this.n1<95)this.lit=false;
    if(this.lit){
      // On normal shutdown, close bleed immediately, run unloaded for
      // 50 seconds and reduce the power shaft to 67% over the next ten.
      this.cooling+=dt;
      const ramp=Math.max(0,Math.min(1,(this.cooling-50)/10));
      this.n1=move(this.n1,100-33*ramp,dt*5.9);
      this.n2=move(this.n2,86-19*ramp,dt*5);
      if(ramp===1){this.lit=false;this.cooling=0;}
      return;
    }
    if(!this.door && !this.n1 && !this.n2)return;
    this.n2=move(this.n2,0,(this.n2+16)*dt*.084);
    this.n1=move(this.n1,0,(this.n1+12)*dt*.11);
    if(this.n2<=7)this.door=Math.max(0,this.door-dt/3.6);
  }
}
