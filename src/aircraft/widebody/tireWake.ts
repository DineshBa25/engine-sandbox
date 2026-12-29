import type {Circuit} from "./circuit";
import type {Leg} from "./undercarriage";

// Two-second rubber puffs at spin-up, and a shorter-lived water trail
// from each loaded truck. Keep their origins on the runway, even if the
// camera changes or 10x playback advances a second between drawings.
export const capacity=208;
const interval=.05;
export function sprayLevel(speed:number,wet:number){
  return wet*Math.min(1,Math.max(0,(speed-14)/58))**1.4;
}

export class TireWake{
  readonly particles=Array.from({length:capacity},()=>({
    u:0,v:0,du:0,dv:0,time:0,life:0,opacity:0,size:0,water:false
  }));
  private seed=54389;
  private due=0;
  private next=0;
  until=0;

  private random(){
    this.seed=this.seed*16807%2147483647;
    return this.seed/2147483647;
  }

  advance(s:Circuit,legs:Leg[],wet:number){
    if(s.speed<14 || !s.gearState.rolling || (!wet && !s.tireSlip))return;
    if(s.elapsed+1e-8<this.due)return;
    this.due=(s.elapsed-this.due>=interval ? s.elapsed:this.due)+interval;
    const spray=sprayLevel(s.speed,wet);
    const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
    for(const leg of legs){
      let rear;
      for(const a of leg.axles){
        if(!a.contact)continue;
        rear=a;
        const rubber=Math.min(1,(a.slip-5)/53)*(1-wet);
        if(rubber>0)this.emit(s.elapsed,a.u,a.v,sn,cs,leg.z,false,rubber);
      }
      if(rear && spray>0)this.emit(s.elapsed,rear.u,rear.v,sn,cs,leg.z,true,spray);
    }
  }

  private emit(time:number,u:number,v:number,sn:number,cs:number,z:number,water:boolean,level:number){
    const p=this.particles[this.next++%capacity];
    const lateral=(this.random()-.5)*(water ? 6:2)+(water ? Math.sign(z)*2:0);
    const along=(water ? -8:4)*this.random();
    p.time=time;p.u=u;p.v=v;
    p.du=along*sn-lateral*cs;
    p.dv=along*cs+lateral*sn;
    p.water=water;
    p.size=(.8+.4*this.random())*(z ? 1:.78);
    p.life=(water ? 1.13:2)*(.83+.17*this.random());
    p.opacity=level*(water ? .38:.46)*(z ? 1:.73);
    this.until=Math.max(this.until,time+p.life);
  }
}
