import type {Circuit} from "./circuit";
import {fullFlap} from "./highLift";
import {pivot} from "./taxiPath";
import {flapHinge,flapSpans,fowler,lastRib,section,skin,trackDrop,travelScale,WingBend} from "./wingPlan";

// NASA 20080014303. At approach incidence the strongest vortex can
// roll up from the outboard flap edge, well inside the wingtip.
const outer=flapSpans[flapSpans.length-1][1];
const [hx,hy]=skin(section(outer),flapHinge,1,0);
const [x,y]=skin(section(outer),1,1,0);
const [tipX,tipY]=skin(section(lastRib),1,1,0);
const unit=(v:number)=>Math.max(0,Math.min(1,v));
export const wakeLife=1.38;
export const wakeSamples=46;

// Record in the same local world axes as the runway. Each sample is a
// parcel of air, left behind even when the wing rolls or the camera cuts.
function filament(side:number,flap:boolean){
  return {side,flap,frame:new WingBend(side*(flap ? outer:lastRib)),
    history:Array.from({length:wakeSamples},()=>({time:-Infinity,x:0,y:0,z:0,strength:0,dx:0,dy:0,dz:0}))};
}

export class WingWake{
  readonly trails=[filament(-1,true),filament(1,true),filament(-1,false),filament(1,false)];
  head=0;
  until=0;
  strakes=0;
  distance=0;
  private next=0;

  advance(s:Circuit,rain:number,dt:number){
    // Rain approximates near-saturation. Wet pavement alone produces
    // spray from the tires but no visible vortex. End shedding on contact.
    const density=s.height>0 && !s.gearState.rolling ? unit((rain-.46)/.54)*unit((s.airspeed-47)/19):0;
    this.strakes=0;
    if(!density && s.elapsed>=this.until)return;
    if(s.elapsed>=this.next){
      this.head=(this.head+1)%wakeSamples;
      this.next=s.elapsed+1/30;
    }
    const f=s.flaps,angle=-f*fullFlap*Math.PI/180,travel=fowler(f)*travelScale(outer);
    const tx=hx+(x-hx)*Math.cos(angle)-(y-hy)*Math.sin(angle)+travel;
    const ty=hy+(x-hx)*Math.sin(angle)+(y-hy)*Math.cos(angle)-trackDrop*travel;
    const cb=Math.cos(s.bank),sb=Math.sin(s.bank),cy=Math.cos(s.yaw),sy=Math.sin(s.yaw);
    const cp=Math.cos(s.gearState.pitch),sp=Math.sin(s.gearState.pitch);
    const alpha=s.pitch-Math.atan2(s.climbRate,s.airspeed);
    const incidence=unit((alpha-.015)/.09);
    // The shorter strake vortices need a higher incidence. Their
    // irregularities travel with the air, even at a different replay rate.
    this.strakes=density*unit((alpha-.037)/.055)*(.2+.8*s.slats);
    this.distance+=dt*s.airspeed;
    for(const {side,flap,frame,history} of this.trails){
      const lift=s.controls.tip(side),p=history[this.head];
      const point=frame.set(lift,s.controls.twist(side)).point(flap ? tx:tipX,flap ? ty:tipY);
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
      // direction they had at release. Wind is positive along runway U.
      const a=p.time*(flap ? 17:22)+side*2.4;
      const curl=.24+.14*Math.cos(a*1.83);
      const drift=side*curl*Math.cos(a);
      p.dx=sy*drift;
      p.dy=-(.8+1.48*load)+curl*Math.sin(a);
      p.dz=cy*drift-(s.manual?.wind??0)*1852/3600;
      if(p.strength>.01)this.until=p.time+wakeLife;
    }
  }
}
