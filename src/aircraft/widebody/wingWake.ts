import type {Circuit} from "./circuit";
import {knot} from "./wind";
import {pivot} from "./taxiPath";
import {liftCoefficient} from "./wingLoad";
import {inletCloud,relativeHumidity} from "./moisture";
import {flapEdge,lastRib,outerFlap,section,skin,WingBend} from "./wingPlan";

// NASA 20080014303. At approach incidence the strongest vortex can
// roll up from the outboard flap edge, well inside the wingtip.
const [tipX,tipY]=skin(section(lastRib),1,1,0);
const unit=(v:number)=>Math.max(0,Math.min(1,v));
export const wakeLife=1.38;
export const wakeSamples=46;

// Gierens et al. (2009), JAS 66, 217–226. Isentropic cooling over
// the wing can briefly saturate air in the approach layer. Estimate
// peak suction from CL and use rain as a proxy for relative humidity.
// The pressure ratio also lowers the vapour partial pressure.
export function cloudWater(s:Circuit,rain:number){
  if(rain<.4 || s.height>=1020 || s.airspeed<35)return 0;
  const incidence=s.pitch-Math.atan2(s.climbRate,s.airspeed);
  const lift=liftCoefficient(s,incidence);
  if(lift<=0)return 0;
  const t=288.15-.0065*s.height;
  const qOverP=.5*s.airspeed**2/(287.05*t);
  const ratio=1-Math.min(.14,qOverP*lift*1.28);
  const rh=relativeHumidity(t,ratio,rain);
  return unit((rh-1)/.13)*unit((1020-s.height)/330)*unit((rain-.4)/.32);
}

// Record in the same local world axes as the runway. Each sample is a
// parcel of air, left behind even when the wing rolls or the camera cuts.
function filament(side:number,flap:boolean){
  return {side,flap,frame:new WingBend(side*(flap ? outerFlap:lastRib)),
    history:Array.from({length:wakeSamples},()=>({time:-Infinity,x:0,y:0,z:0,strength:0,dx:0,dy:0,dz:0}))};
}

export class WingWake{
  readonly trails=[filament(-1,true),filament(1,true),filament(-1,false),filament(1,false)];
  head=0;
  until=0;
  strakes=0;
  cloud=0;
  readonly inlets=new Float32Array(4);
  inletPeak=0;
  distance=0;
  film=0;
  runback=0;
  private next=0;

  clear(){
    this.until=this.head=this.next=0;
    for(const trail of this.trails)for(const p of trail.history)p.time=-Infinity;
  }

  advance(s:Circuit,rain:number,dt:number){
    // Rain on the paint persists after leaving the shower. Faster air
    // drives the film aft and clears it sooner. Use the lower rain layer
    // sampled at the windshield, independently of pressure condensation.
    const drops=s.windshield.rain;
    if(drops>.4 || this.inletPeak){
      this.inletPeak=0;
      const response=1-Math.exp(-dt/.092);
      for(let i=0;i<this.inlets.length;i++){
        const water=inletCloud(s.n1[i],s.airspeed,s.height,drops);
        const current=this.inlets[i];
        const next=current+(water-current)*response;
        this.inlets[i]=next<.003 && !water ? 0:next;
        this.inletPeak=Math.max(this.inletPeak,this.inlets[i]);
      }
    }
    if(drops || this.film){
      const flow=unit(s.airspeed/82);
      const rate=drops>this.film ? 1.9:.047+.36*flow;
      this.film+=(drops-this.film)*(1-Math.exp(-dt*rate));
      if(!drops && this.film<.003)this.film=0;
      this.runback=(this.runback+dt*(.008+.098*flow))%1;
    }
    // The attached cloud forms during rotation and clears as lift
    // decays. Only the free vortex trails stop shedding on contact.
    const water=cloudWater(s,rain)*(1-s.controls.dump);
    if(water || this.cloud){
      this.cloud+=(water-this.cloud)*(1-Math.exp(-dt/.132));
      if(!water && this.cloud<.003)this.cloud=0;
    }
    const density=s.height>0 && !s.gearState.rolling ? unit((rain-.46)/.54)*unit((s.airspeed-47)/19):0;
    this.strakes=0;
    if(this.cloud || density || s.elapsed<this.until)this.distance+=dt*s.airspeed;
    if(!density && s.elapsed>=this.until)return;
    if(s.elapsed>=this.next){
      this.head=(this.head+1)%wakeSamples;
      this.next=s.elapsed+1/30;
    }
    const f=s.flaps,{x:tx,y:ty}=flapEdge(f);
    const cb=Math.cos(s.bank),sb=Math.sin(s.bank),cy=Math.cos(s.yaw),sy=Math.sin(s.yaw);
    const cp=Math.cos(s.gearState.pitch),sp=Math.sin(s.gearState.pitch);
    const alpha=s.pitch-Math.atan2(s.climbRate,s.airspeed);
    const incidence=unit((alpha-.015)/.09);
    // The shorter strake vortices need a higher incidence. Their
    // irregularities travel with the air, even at a different replay rate.
    this.strakes=density*unit((alpha-.037)/.055)*(.2+.8*s.slats);
    for(const {side,flap,frame,history} of this.trails){
      const lift=s.controls.tip(side),p=history[this.head];
      const point=frame.set(lift,s.controls.twist(side),s.controls.outerBend(side)).point(flap ? tx:tipX,flap ? ty:tipY);
      // Match the aircraft's YZX rotation and the offset of the nose.
      const up=cb*point.y-sb*point.z,span=sb*point.y+cb*point.z;
      const aft=cp*(point.x-pivot)+sp*up;
      p.x=s.v+cy*aft+sy*span;
      p.y=s.height+s.gearState.lift+cp*up-sp*(point.x-pivot);
      p.z=-s.u-sy*aft+cy*span;
      p.time=s.elapsed;
      const load=unit((lift-.77)/1.35)*(1-s.controls.spoiler(side,flap ? 6:8));
      p.strength=density*(flap ? f*load*(.32+.68*incidence):.53*unit((load-.53)/.47)*incidence);
      // Carry the downward velocity and small sideways curl in the
      // direction they had at release. Positive wind is east and south.
      const a=p.time*(flap ? 17:22)+side*2.4;
      const curl=.24+.14*Math.cos(a*1.83);
      const drift=side*curl*Math.cos(a);
      p.dx=sy*drift+(s.manual?.motion.south??0)*knot;
      p.dy=-(.8+1.48*load)+curl*Math.sin(a);
      p.dz=cy*drift-(s.manual?.motion.east??0)*knot;
      if(p.strength>.01)this.until=p.time+wakeLife;
    }
  }
}
