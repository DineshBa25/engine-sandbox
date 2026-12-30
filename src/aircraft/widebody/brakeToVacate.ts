import {bay,taxiExits} from "../gannet";
import type {Circuit} from "./circuit";

// Only the north strip has exits connected to B3. Exclude the early
// turn just beyond the touchdown zone in each direction.
const on27R=[taxiExits[1],taxiExits[0]];
const on09L=[taxiExits[2],taxiExits[3]];
export function exitCode(exit:number){return "E"+(taxiExits.indexOf(exit)+1);}

// BTV is longitudinal assistance. Turning and accepting a taxi route
// are separate pilot decisions. All distances and rates are game estimates.
const releaseSpeed=5.2,lead=95,limit=2.45;
export class BrakeToVacate{
  exit=0;
  active=false;
  late=false;
  get west(){return this.exit<=bay.exit;}
  get name(){return exitCode(this.exit);}
  remaining(s:Circuit){
    return (s.u-this.exit)*(this.west ? 1:-1)-bay.radius;
  }
  choices(s:Circuit){
    if(s.alder)return;
    const m=s.manual;
    if(!m || m.failed || !s.height || !m.gearDown || !m.armed || m.throttle>=.8 ||
      s.climbRate>1 || Math.abs(s.v)>600 || Math.abs(Math.sin(s.yaw))<.92)return;
    const west=Math.sin(s.yaw)>0;
    const approach=west ? s.u-bay.length:-s.u;
    if(approach<0 || approach>18000)return;
    return west ? on27R:on09L;
  }
  cancel(){
    this.exit=0;this.active=this.late=false;
  }
  select(s:Circuit,exit:number){
    if(s.manual?.vacate!==this || !this.choices(s)?.includes(exit))return;
    this.exit=exit;
  }
  // Return a total deceleration target. Existing brake packs supply
  // only the shortfall after drag, rolling resistance and reverse thrust.
  demand(s:Circuit){
    const m=s.manual;
    if(!this.exit || !m)return 0;
    const aligned=Math.sin(s.yaw)*(this.west ? 1:-1)>.92;
    const abort=s.height ? this.active || s.climbRate>1 || Math.abs(s.v)>600:
      m.inputs.brakes>.04 || s.speed<=releaseSpeed || s.gearState.pavement.grass>0 ||
      Math.abs(s.v)>bay.width/2 || (this.active && m.throttle>=.13);
    if(abort || !aligned || !m.gearDown || !m.armed || m.throttle>=.8 || m.park){
      this.cancel();
      return 0;
    }
    if(s.height || m.touchdown===undefined)return 0;
    if(!this.active){
      if(!s.controls.dump || m.throttle>=.13)return 0;
      this.active=true;
    }
    // Recompute the kinetic energy to shed over the remaining straight
    // each step. Leave a short roll at taxi speed before the curve.
    const distance=this.remaining(s)-lead;
    const needed=(s.speed**2-releaseSpeed**2)/(2*Math.max(1,distance));
    this.late=distance>5 ? needed>limit:s.speed>9;
    return Math.min(needed,limit,(s.speed-releaseSpeed+.1)*2);
  }
  cue(s:Circuit){
    if(!this.exit)return;
    if(this.late)return this.name+" too close · Brake";
    if(!s.height && s.manual && s.manual.throttle>=.13)return "Idle thrust · "+this.name;
    if(!this.active)return "Brake to "+this.name+" · Armed";
    if(s.manual?.reverse && s.speed<23)return "Stow reverse · "+this.name;
    return "Brake to "+this.name+" · "+Math.max(0,Math.round(this.remaining(s)))+" m";
  }
}
