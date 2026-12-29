import type {Circuit} from "./circuit";
import {DampedMode} from "./dampedMode";
import {pivot} from "./taxiPath";

const limit=(x:number,max:number)=>Math.max(-max,Math.min(max,x));
const g=9.80665;

// Sprung passenger relative to the rigid cabin. Seat compliance and
// damping are estimates. All displacements are metres, positive aft,
// starboard and up. Integrate even when the camera is outside.
export class CabinRide{
  private surge=new DampedMode(8,10);
  private sway=new DampedMode(8.6,11);
  private heave=new DampedMode(12,21);
  private nod=new DampedMode(12,21);
  private pitchRate=0;

  get aft(){return limit(this.surge.position,.019);}
  get right(){return limit(this.sway.position,.011);}
  up(station:number){
    return limit(this.heave.position+(station-pivot)*this.nod.position,.014);
  }

  advance(s:Circuit,dt:number,airspeed:number,yaw:number,pitch:number){
    if(dt<1e-7)return;
    const gear=s.gearState,sign=s.phase==="push" ? -1:1;
    // Use airspeed on both sides of rotation and touchdown. Ground
    // speed switches reference frames in a headwind.
    const along=sign*(s.airspeed-airspeed)/dt+g*Math.sin(gear.pitch);
    const side=sign*s.speed*Math.sin(s.yaw-yaw)/dt-g*Math.tan(s.bank);
    this.surge.advance(.0045*limit(along,4),dt);
    this.sway.advance(.003*limit(side,3.5),dt);

    // The wing and cabin share the same wheel impulses. An upward
    // load compresses the seat. The forward rows dip as the nose
    // pitches up, while the rear rows rise relative to their floor.
    const load=gear.mainRolling ? 0:limit(s.controls.loadFactor-1,.65);
    this.heave.advance(-.014*load,dt,.44*gear.pavement.common);
    const rate=limit((gear.pitch-pitch)/dt,.14);
    const change=(rate-this.pitchRate)*(1-Math.exp(-dt/.12));
    this.pitchRate+=change;
    this.nod.advance(0,dt,.6*change);
  }
}
