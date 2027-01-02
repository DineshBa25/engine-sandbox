import {airportIsland,apronGrid,bay} from "../gannet";
import {onStopway} from "../flight";
import {alderEdge,softSurface} from "./airfield";
import type {Circuit} from "./circuit";
import type {Leg} from "./undercarriage";
import {pivot} from "./taxiPath";

const {near,far,west,east,slab}=apronGrid;
const unit=(x:number)=>Math.min(1,Math.max(0,x));

export function grassBump(u:number,v:number){
  return Math.sin(.32*u+.17*v)+.48*Math.sin(.43*v-.23*u);
}

// Excite the strut once as the tire rolls through the
// middle of the step. Grass undulations stay below this height. Use
// vertical speed so a shallow crossing at taxi pace stays quiet.
const lip=airportIsland.turf*.5;
function stepEnergy(from:number,to:number,dt:number){
  if((from<lip)===(to<lip))return 0;
  const speed=unit(Math.abs(to-from)/(1.6*dt));
  // The tire takes a sharper hit climbing back onto hard pavement.
  return (to>from ? .108:.049)*speed*speed;
}

// Crossing the same seam in either direction produces the same surface
// irregularity. The normal component of the crossing speed sets its energy.
function joint(a:number,b:number,along:number,dt:number){
  const i=Math.floor(a/slab),j=Math.floor(b/slab);
  if(i===j)return 0;
  const id=Math.imul(Math.max(i,j),13579)^Math.imul(Math.floor(along/slab),16529);
  const edge=.64+.36*(Math.imul(id^(id>>>9),1597334677)>>>0)/4294967296;
  return edge*Math.sqrt(unit((Math.abs(b-a)/dt-.12)/5.2));
}

// Approximate vertical acceleration of two long waves in the asphalt.
// For profile A sin(kx) at steady speed v, acceleration is -A(kv)² sin(kx).
// The second component varies across the runway. Heights are estimates.
const k=2*Math.PI/71,q=2*Math.PI/33;
const longWave=(u:number)=>Math.sin(k*u);
const shortWave=(u:number,v:number)=>Math.sin(q*u+.163*v);
function ripple(u:number,v:number,speed:number){
  return -speed*speed*(.009*k*k*longWave(u)+.002*q*q*shortWave(u,v));
}

// Modulate the fine rolling noise along the same two waves as the
// suspension input. The strength of each band is an estimate.
export function runwayTexture(u:number,v:number){
  return 1+.27*longWave(u)+.18*shortWave(u,v);
}

export class GroundLoad{
  grass=0;
  stopway=false;
  marks=0;
  nose=0;
  main=0;
  noseBump=0;
  mainBump=0;
  // Increment in wingtip velocity relative to the fuselage this substep.
  common=0;
  split=0;
  private supported=false;

  advance(s:Circuit,legs:Leg[],dt:number,sink:number){
    this.grass=0;
    this.stopway=false;
    this.noseBump=this.mainBump=0;
    this.common=this.split=0;
    this.nose*=Math.exp(-dt*18);
    this.main*=Math.exp(-dt*17);
    if(this.nose<.0001)this.nose=0;
    if(this.main<.0001)this.main=0;
    if(!this.supported && !s.gearState.rolling)return;
    this.supported=s.gearState.rolling>0;
    const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
    const sp=Math.sin(s.gearState.pitch),cp=Math.cos(s.gearState.pitch);
    const sb=Math.sin(s.gearState.bank),cb=Math.cos(s.gearState.bank);
    const runway=s.alder ? alderEdge(s.u,s.v)<=0:Math.min(Math.abs(s.v),Math.abs(s.v-bay.separation))<bay.width/2;
    const along=s.speed*(s.alder ? cs:sn);
    const moving=dt>1e-7 && s.speed>.12;
    for(const leg of legs){
      const {x,z,wing}=leg;
      const tilt=Math.sin(leg.tilt),fore=Math.cos(leg.tilt);
      // Static mass shares across the nose pair, four wing axles
      // and six body axles. The load split is approximate.
      const share=!z ? .11:wing ? .096:.084;
      for(const axle of leg.axles){
        if(!axle.contact){axle.grounded=axle.grass=false;continue;}
        // Project the rocked beam and actual hub height onto the runway
        // before yaw. This keeps the deposit and the spray under the axle.
        const dx=x+leg.dx+axle.offset*fore-pivot;
        const dy=leg.radius-leg.extension+axle.offset*tilt*cb;
        const dz=z+leg.dz-axle.offset*tilt*sb;
        const arm=dx*cp+(dy*cb-dz*sb)*sp,side=dz*cb+dy*sb;
        const u=s.u+arm*sn-side*cs,v=s.v+arm*cs+side*sn;
        if(s.alder && onStopway(v,-u))this.stopway=true;
        const soft=axle.grass=!!s.manual && softSurface(s.alder,u,v);
        if(soft)this.grass+=share;
        // Retain the latest spin-up per axle in runway coordinates.
        // Stop at rolling contact, even at 10x or between render frames.
        const mark=axle.mark;
        if(!axle.grounded){
          mark.slip=runway && !soft && s.speed>14 && axle.slip>7 ? axle.slip:0;
          if(mark.slip){
            mark.startU=mark.endU=u;mark.startV=mark.endV=v;
            mark.strength=unit(mark.slip/58)*(1-.89*s.gearState.wet)**2;
            mark.tail=1;
            this.marks++;
          }
        }else if(mark.slip){
          mark.endU=u;mark.endV=v;
          mark.tail=unit(axle.slip/mark.slip);
          if(!axle.slip || !runway || soft)mark.slip=0;
          this.marks++;
        }
        let impulse=0;
        if(!axle.grounded){
          // The fuselage is arrested first. The tips initially keep
          // moving down. Each truck starts carrying load independently.
          if(moving && z)impulse=share*.74*Math.max(0,Math.min(2.8,-sink));
        }else if(moving && soft){
          // Feed gentle bumps into the suspension, wing and cockpit.
          const bump=grassBump(u,v);
          impulse=share*dt*unit(s.speed/18)*.43*bump;
          if(z)this.mainBump+=share*bump;
          else this.noseBump=bump;
        }else if(moving && runway){
          impulse=share*dt*(s.alder ? ripple(-v,u,along):ripple(u,v,along));
        }else if(moving && !s.alder && v>=near && v<=far && u>=west && u<=east &&
          Math.abs(u-axle.u)<slab && Math.abs(v-axle.v)<slab){
          const hit=Math.max(joint(axle.u,u,v-near,dt),joint(axle.v-near,v-near,u,dt));
          impulse=share*.74*hit;
          if(z)this.main=Math.min(1,this.main+.59*hit);
          else this.nose=Math.min(1,this.nose+hit);
        }
        // The near wing lags the strut as it drops off the lip, then
        // reacts in the opposite direction on return. Use height change
        // per substep so one crossing produces one impulse at any rate.
        const sideHeight=axle.camber+.5*axle.track*leg.cross;
        if(moving && axle.grounded && (axle.bed!==axle.lastBed || sideHeight!==axle.lastSide)){
          impulse+=share*4*unit(s.speed/14)*(axle.bed-axle.lastBed);
          if(axle.deflection-axle.uneven>0)
            leg.edgeEnergy+=stepEnergy(axle.lastBed-axle.lastSide,axle.bed-sideHeight,dt);
          if(axle.deflection+axle.uneven>0)
            leg.edgeEnergy+=stepEnergy(axle.lastBed+axle.lastSide,axle.bed+sideHeight,dt);
        }
        axle.lastBed=axle.bed;
        axle.lastSide=sideHeight;
        axle.u=u;axle.v=v;axle.grounded=true;
        this.common-=impulse;
        if(z)this.split-=Math.sign(z)*impulse*(wing ? .89:.47);
      }
    }
  }
}
