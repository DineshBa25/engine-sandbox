import {airportIsland,bay} from "../gannet";
import {pavedHalfWidth,stopway,strip} from "../flight";
import {softSurface} from "./airfield";
import type {Circuit} from "./circuit";
import {DampedMode} from "./dampedMode";
import {noseGear,trucks} from "./dimensions";
import {grassBump} from "./groundLoad";
import {pivot} from "./taxiPath";
import type {Leg} from "./undercarriage";

const edge=bay.width/2+airportIsland.shoulder;
const lateralMoment=trucks.reduce((sum,t)=>sum+t.z*t.z,0);
// Pickup and cleaning are measured in metres of tread rolling against
// the surface. Spinning in flight and standing still leave the tread alone.
export function soilAfterRoll(soil:number,turf:boolean,distance:number,wet:number){
  if(turf)return 1-(1-soil)*Math.exp(-distance/(10-4*wet));
  const remaining=soil*Math.exp(-distance/(95-52*wet));
  return remaining<.001 ? 0:remaining;
}

function support(alder:boolean,u:number,v:number){
  if(!softSurface(alder,u,v))return 0;
  const inset=Math.min(Math.abs(v),Math.abs(v-bay.separation));
  // The tire rolls off the lip over part of its radius. Allow a few
  // centimetres of local yield in the soil under a loaded wheel.
  const depth=alder ? Math.min(
    Math.max(Math.abs(u)-pavedHalfWidth,v-strip.start,strip.end-v),
    Math.max(Math.abs(u)-strip.halfWidth,v-stopway.south,stopway.north-v)):
    Math.max(-u,u-bay.length,inset-edge);
  const t=Math.min(1,depth/.37);
  return (airportIsland.turf-.017+.011*grassBump(u,v))*t*t*(3-2*t);
}

// Estimate a supporting plane for each rigid beam, with independent
// rubber compression where the six contact points are not coplanar.
function bed(s:Circuit,leg:Leg,sn:number,cs:number,sample:boolean){
  let cross=0,average=0;
  for(const a of leg.axles){
    let left=0,right=0;
    if(sample){
      const x=leg.x+leg.dx+a.offset-pivot,z=leg.z+leg.dz;
      const u=s.u+x*sn-z*cs,v=s.v+x*cs+z*sn;
      const yaw=leg.z ? a.yaw:s.steering;
      const du=.5*a.track*(yaw ? Math.cos(s.yaw+yaw):cs);
      const dv=.5*a.track*(yaw ? Math.sin(s.yaw+yaw):sn);
      left=support(s.alder,u+du,v-dv);
      right=support(s.alder,u-du,v+dv);
    }
    a.bed=(left+right)*.5;
    a.camber=(right-left)*.5;
    average+=a.bed;
    cross+=(right-left)/a.track;
  }
  const n=leg.axles.length;
  leg.cross=cross/n;
  leg.grade=leg.half ? (leg.axles[n-1].bed-leg.axles[0].bed)/(2*leg.half):0;
  // Seat the beam on its highest tire before applying the strut load.
  leg.bed=-Infinity;
  for(const a of leg.axles){
    a.camber-=.5*a.track*leg.cross;
    leg.bed=Math.max(leg.bed,a.bed+Math.abs(a.camber)-a.offset*leg.grade);
  }
  return average/n;
}

// The wheels follow the surface directly. The sprung fuselage follows
// the mean height and the fore-aft and lateral differences with a lag.
// Frequencies, damping and soil compliance are estimates. Keep these
// small attitude changes separate from the flight control inputs.
export class FieldRide{
  readonly heave=new DampedMode(6.8,8.4);
  readonly nod=new DampedMode(5.7,7.1);
  readonly roll=new DampedMode(5.8,6.3);
  private sampled=false;
  advance(s:Circuit,legs:Leg[],dt:number){
    const inset=Math.min(Math.abs(s.v),Math.abs(s.v-bay.separation));
    const sample=!!s.manual && s.gear===1 && s.height<2.6 &&
      (s.alder || inset>edge-33 || s.u<33 || s.u>bay.length-33);
    if(!sample && !this.sampled && !this.heave.position && !this.nod.position && !this.roll.position &&
      !this.heave.rate && !this.nod.rate && !this.roll.rate)return;
    const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
    let nose=0,main=0,bank=0;
    if(sample || this.sampled){
      for(const leg of legs){
        const h=bed(s,leg,sn,cs,sample);
        if(!leg.z)nose=h;
        else{
          main+=h*.25;
          bank-=h*leg.z/lateralMoment;
        }
      }
      this.sampled=sample;
    }
    if(s.height)nose=main=bank=0;
    if(!dt && !sample){
      for(const m of [this.heave,this.nod,this.roll])m.position=m.rate=0;
      return;
    }
    this.heave.advance(main,dt);
    this.nod.advance((nose-main)/(pivot-noseGear),dt);
    this.roll.advance(bank,dt);
  }
}
