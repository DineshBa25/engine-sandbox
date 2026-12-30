import {onAirportIsland} from "../gannet";
import type {Circuit} from "./circuit";
import type {Leg} from "./undercarriage";

// Follow the last axle of each truck. The axles ahead run over much
// the same ground, so stacking translucent marks would exaggerate turns.
export const trailLength=160;
type Row={u:number;v:number;angle:number;distance:number;strength:number;start:boolean};
class Trail{
  readonly rows:Row[]=[];
  count=0;
  active=false;

  advance(s:Circuit,leg:Leg){
    const a=leg.axles[leg.axles.length-1];
    const {u,v}=a;
    if(!a.grass || !a.contact || (!s.alder && !onAirportIsland(u,v))){
      this.active=false;
      return false;
    }
    const last=this.active && this.rows[(this.count-1)%trailLength];
    const step=last ? Math.hypot(u-last.u,v-last.v):0;
    if(last && step<.035)return false;
    const start=!last || step>Math.max(3,s.speed*.06);
    const distance=start ? 0:last.distance+step;
    // Move the tip with the hub. Commit a row roughly every metre,
    // independent of the display frame rate and playback multiplier.
    if(last && !start && !last.start && distance-this.rows[(this.count-2)%trailLength].distance<1.2)this.count--;
    const index=this.count++%trailLength;
    const row=this.rows[index]??={u:0,v:0,angle:0,distance:0,strength:0,start:true};
    row.u=u;row.v=v;row.angle=s.yaw+a.yaw;row.distance=distance;row.start=start;
    const load=Math.min(1.2,a.deflection/leg.squash);
    const braking=leg.z ? Math.min(1,s.brakes.decel/2.4):0;
    row.strength=load*((leg.z ? .47:.32)+.13*s.gearState.wet+.15*braking);
    this.active=true;
    return true;
  }
}

export class TurfTracks{
  readonly trails:Trail[]=[];
  revision=0;
  private active=false;
  clear(){
    this.trails.length=0;
    this.revision++;
    this.active=false;
  }
  advance(s:Circuit,legs:Leg[]){
    if(!s.gearState.pavement.grass && !this.active)return;
    this.active=!!s.gearState.pavement.grass;
    for(let i=0;i<legs.length;i++){
      const trail=this.trails[i]??=new Trail();
      if(trail.advance(s,legs[i]))this.revision++;
    }
  }
}
