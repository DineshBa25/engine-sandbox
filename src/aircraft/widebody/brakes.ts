import type {Circuit} from "./circuit";
import {exitStart} from "./taxiPath";

const unit=(v:number)=>Math.max(0,Math.min(1,v));
const ambient=20,full=3.58;

// Airbus AC A380 §2-9-0. Wing trucks and the first two axles of each
// body truck carry carbon brakes. Each pair shares a pressure and thermal
// model. The aft steering pairs and the two nose tires have no packs.
export class Brakes{
  readonly pairs=Array.from({length:8},()=>({pressure:0,energy:0,disc:ambient,indicated:ambient}));
  decel=0;
  target=0;
  achieved=false;
  limited=false;
  get hottest(){
    let t=ambient;
    for(const pair of this.pairs)t=Math.max(t,pair.indicated);
    return Math.round(t);
  }
  advance(s:Circuit,dt:number,wet:number,coast:number){
    // The guide requests a total deceleration. Aerodynamic drag and
    // reverse thrust do part of the work, especially at high speed.
    // Taper off at taxi speed and brake again for the turn onto E2.
    this.target=s.manual?.vacate.demand(s)??0;
    let request=s.manual?.inputs.brakes??0;
    if(this.target)request=unit((this.target+coast)*s.fuel.ratio/full);
    if(s.phase==="land"){
      const goal=s.exitSpeed;
      if(goal<13){
        // After autobrake disengages and the ground spoilers retract,
        // the pilot uses the pedals to follow the bend entry speed.
        request=unit((.60+(s.speed-goal)*.9+coast)*s.fuel.ratio/full);
      }else if(s.controls.dump && s.speed>goal){
        // Leave room to slow from 13 m/s to turning speed. A heavier
        // aircraft arrives faster and can otherwise miss E2 in rain.
        // Cap the demand and keep the same anti-skid and brake limits.
        const available=Math.max(1,s.u-exitStart-164);
        const needed=(s.speed*s.speed-goal*goal)/(2*available);
        this.target=Math.max(2-.47*wet,Math.min(2.2,needed));
        request=unit((Math.min(this.target,(s.speed-goal)*1.5)+coast)*s.fuel.ratio/full);
      }
    }
    const park=s.parkBrake;
    const rise=1-Math.exp(-dt/.31),fall=1-Math.exp(-dt/.12);
    const cooling=1-Math.exp(-dt*(1+Math.min(2,s.airspeed/29)*s.gear+wet*s.gear)/1600);
    const sense=1-Math.exp(-dt/34);
    this.decel=0;this.limited=false;
    for(let i=0;i<this.pairs.length;i++){
      const leg=s.gearState.legs[1+(i>>1)],wheel=leg.axles[i%2],pair=this.pairs[i];
      const speed=Math.abs(wheel.speed);
      const desired=s.height || !wheel.contact ? 0:park ? Number(!leg.wing):request;
      // Delay braking until the tire spins up. Estimate the anti-skid
      // limit from the actual sidewall load instead of locking the wheel.
      const load=wheel.deflection ? (wheel.deflection/leg.squash)**(1/.78):0;
      // A shoulder crossing can put different axles of one truck on
      // different surfaces. Effective grip estimates for firm, mown
      // turf, in addition to the rolling resistance of the soil.
      const friction=wheel.grass ? .35-.12*wet:.56-.19*wet;
      const grip=load*friction*9.80665*.72/full;
      const available=wheel.slip>Math.max(1.2,.13*s.speed) ? 0:grip;
      if(available<desired && !park)this.limited=true;
      const goal=Math.min(desired,available);
      pair.pressure=Math.min(available,pair.pressure+(goal-pair.pressure)*(goal>pair.pressure ? rise:fall));
      if(pair.pressure<1e-6)pair.pressure=0;
      const braking=full*pair.pressure*(leg.wing ? .096:.084)/(.72*s.fuel.ratio);
      this.decel+=braking;
      // Kinetic work per wheel, then an estimated 145 kJ/K effective
      // heat capacity. The temperature sensor lags the carbon stack.
      const work=braking*s.fuel.gross*speed*dt*.5;
      pair.energy+=work;
      pair.disc+=work/145000-(pair.disc-ambient)*cooling;
      pair.indicated+=(pair.disc-pair.indicated)*sense;
    }
  }
  // Use hysteresis on the measured aircraft response. The DECEL
  // annunciation is based on achieved slowdown, not brake pressure.
  measure(dt:number,before:number,after:number){
    if(dt>1e-7)this.achieved=!!this.target && before-after>=this.target*dt*(this.achieved ? .65:.80);
  }
}
