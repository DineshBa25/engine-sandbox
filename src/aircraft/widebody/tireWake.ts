import type {Circuit} from "./circuit";
import type {Leg} from "./undercarriage";
import {engines} from "./dimensions";
import {reverseSpeed} from "./fan";
import {cascadeStation,pylonFrame} from "./pylon";
import {pivot} from "./taxiPath";
import {knot} from "./wind";

// Two-second rubber puffs at spin-up, and a shorter-lived water trail
// or dry soil trail from each loaded truck. Keep origins on the ground if the
// camera changes or 10x playback advances a second between drawings.
// At 20 Hz, 23 overlapping releases from five trucks and six water
// jets, plus room for the eleven axle impulses during spin-up.
export const capacity=288;
const interval=.05;
export function sprayLevel(speed:number,wet:number){
  return wet*Math.min(1,Math.max(0,(speed-14)/58))**1.4;
}

export class TireWake{
  readonly particles=Array.from({length:capacity},()=>({
    u:0,v:0,du:0,dv:0,time:0,life:0,opacity:0,size:0,water:false,dust:false,rise:0
  }));
  private seed=54389;
  private due=0;
  private next=0;
  until=0;

  clear(){
    this.until=this.next=this.due=0;
    for(const p of this.particles)p.time=-Infinity;
  }

  private random(){
    this.seed=this.seed*16807%2147483647;
    return this.seed/2147483647;
  }

  advance(s:Circuit,legs:Leg[],wet:number){
    const open=s.controls.reversers;
    if((s.speed<14 && !open) || !s.gearState.rolling || (!wet && !s.tireSlip && !s.gearState.pavement.grass))return;
    if(s.elapsed+1e-8<this.due)return;
    this.due=(s.elapsed-this.due>=interval ? s.elapsed:this.due)+interval;
    const spray=sprayLevel(s.speed,wet);
    const first=this.next;
    const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
    if(wet && open && !s.height){
      for(let i=0;i<engines.length;i++){
        const stroke=s.controls.sleeve(i)?.position;
        if(stroke)this.blast(s,i,wet,stroke,sn,cs);
      }
    }
    const dust=Math.min(1,(s.speed-14)/38)*(1-wet)**2;
    if(s.speed>=14)for(const leg of legs){
      let rear;
      for(const a of leg.axles){
        if(!a.contact)continue;
        rear=a;
        if(a.grass)continue;
        const rubber=Math.min(1,(a.slip-5)/53)*(1-wet);
        if(rubber>0)this.emit(s.elapsed,a.u,a.v,sn,cs,leg.z,"rubber",rubber);
      }
      if(!rear)continue;
      // One trail per truck, even as rain sets in. Loose soil stays
      // low and gives way to water spray as the ground gets wetter.
      if(rear.grass && dust>spray)this.emit(s.elapsed,rear.u,rear.v,sn,cs,leg.z,"dust",dust);
      else if(spray>0)this.emit(s.elapsed,rear.u,rear.v,sn,cs,leg.z,"water",rear.grass ? .52*spray:spray);
    }
    // Record the wind at release so an already airborne puff continues
    // downwind after the pilot changes settings or hands back to taxi.
    const wind=s.manual?.motion;
    if(wind && (wind.east || wind.south))for(let i=first;i<this.next;i++){
      const p=this.particles[i%capacity];
      const carry=knot*(p.water ? .54:.86);
      p.du+=carry*wind.east;p.dv+=carry*wind.south;
    }
  }

  // The downward portion of the diverted bypass jet hits the wet
  // pavement just ahead of the sleeve. Throw a low forward sheet and
  // two wider fans to either side. Their momentum decays after release.
  private blast(s:Circuit,i:number,wet:number,open:number,sn:number,cs:number){
    const flow=reverseSpeed(s.n1[i]);
    const pressure=open*flow*flow;
    if(pressure*wet<.04)return;
    const e=engines[i],frame=pylonFrame(e.z,s.controls.tip(e.z),s.controls.mounts[i].pitch);
    const p=frame.point(e.x+cascadeStation,e.y);
    const cp=Math.cos(s.gearState.pitch),sp=Math.sin(s.gearState.pitch);
    const height=cp*p.y-sp*(p.x-pivot)+s.gearState.lift;
    const hit=cp*(p.x-pivot)+sp*p.y-.51*height;
    for(let k=-1;k<=1;k++){
      const a=this.particles[this.next++%capacity];
      const z=p.z+k*(1.9+1.6*this.random());
      const along=-flow*(k ? 12+8*this.random():24+7*this.random());
      const across=flow*(k*(17+8*this.random())+6*this.random()-3);
      a.u=s.u+sn*hit-cs*z;a.v=s.v+cs*hit+sn*z;
      a.du=sn*along-cs*across;a.dv=cs*along+sn*across;
      a.time=s.elapsed;a.life=.81+.29*this.random();
      a.rise=flow*(k ? 9+6*this.random():4+4*this.random());
      a.water=true;a.dust=false;
      a.size=(.76+.32*this.random())*(.61+.39*pressure);
      a.opacity=wet*pressure*(k ? .55:.38);
      this.until=Math.max(this.until,a.time+a.life);
    }
  }

  private emit(time:number,u:number,v:number,sn:number,cs:number,z:number,kind:"water"|"dust"|"rubber",level:number){
    const water=kind==="water",dust=kind==="dust";
    const p=this.particles[this.next++%capacity];
    const lateral=(this.random()-.5)*(water ? 6:2)+(water ? Math.sign(z)*2:0);
    const along=(water ? -8:4)*this.random();
    p.time=time;p.u=u;p.v=v;
    p.du=along*sn-lateral*cs;
    p.dv=along*cs+lateral*sn;
    p.water=water;p.dust=dust;p.rise=0;
    p.size=(.8+.4*this.random())*(z ? 1:.78);
    p.life=(dust ? .94:water ? 1.13:2)*(.83+.17*this.random());
    p.opacity=level*(dust ? .49:water ? .38:.46)*(z ? 1:.73);
    this.until=Math.max(this.until,time+p.life);
  }
}
