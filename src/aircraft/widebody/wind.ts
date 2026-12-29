import type {Circuit} from "./circuit";

export const knot=1852/3600;
const clamp=(n:number,limit:number)=>Math.max(-limit,Math.min(limit,n));

// Gannet coordinates are east (u) and south (v). Yaw increases towards
// the left. Sideslip is the air-relative course minus yaw, in radians.
export class WindMotion{
  east=0;
  south=0;
  slip=0;
  lateral=0; // Ground velocity towards the right in m/s.

  get active(){return !!(this.south || this.east);}
  head(yaw:number){
    return (this.east*Math.sin(yaw)+this.south*Math.cos(yaw))*knot;
  }
  across(yaw:number){
    return (this.east*Math.cos(yaw)-this.south*Math.sin(yaw))*knot;
  }

  // Preserve both components of velocity when exchanging the air and
  // wheel reference frames. A yawed touchdown leaves a lateral scrub.
  release(s:Circuit){
    const forward=s.speed+this.head(s.yaw),side=this.across(s.yaw)-this.lateral;
    this.slip=Math.atan2(side,forward);
    s.speed=Math.hypot(forward,side,s.climbRate);
    this.lateral=0;
  }
  contact(s:Circuit,horizontal:number){
    this.lateral=this.across(s.yaw)-horizontal*Math.sin(this.slip);
    s.speed=Math.max(0,horizontal*Math.cos(this.slip)-this.head(s.yaw));
    this.slip=0;
  }
  airborne(dt:number,pedalTurn:number){
    if(!dt || (!this.slip && !pedalTurn))return;
    // A rudder input turns the nose before changing the flight path.
    // Only the pedal contribution lags. Bank produces a coordinated turn.
    const t=6.5;
    const steady=-pedalTurn*t/dt;
    this.slip=clamp(this.slip+(steady-this.slip)*-Math.expm1(-dt/t),.124);
    if(Math.abs(this.slip)<1e-7)this.slip=0;
  }
  rolling(s:Circuit,dt:number){
    if(!this.lateral)return;
    const g=s.gearState;
    // The main gear trails the centre of mass. As it grips, the nose
    // turns towards the ground track. Rotate the velocity into the new
    // axes before applying tire friction. These rates are estimates.
    const load=g.mainRolling*(1-.48*g.pavement.grass)*(1-.32*g.wet);
    const turn=-Math.atan2(this.lateral,Math.max(12,s.speed));
    const yaw=turn*-Math.expm1(-dt*load*3.4);
    const sn=Math.sin(yaw),cs=Math.cos(yaw),v=this.lateral;
    s.yaw+=yaw;
    this.lateral=v*cs+s.speed*sn;
    s.speed=Math.max(0,s.speed*cs-v*sn);
    this.lateral-=clamp(this.lateral,dt*load*1.35);
    if(s.speed<.1)this.lateral=0;
  }
}

// The navigation display uses the same velocity that moves the aircraft.
export function groundTrack(s:Circuit){
  const w=s.manual?.motion;
  // The scripted path advances in horizontal metres. In free flight,
  // both guide and pilot use airspeed including the vertical component.
  const horizontal=s.height && w ? Math.sqrt(Math.max(0,s.speed*s.speed-s.climbRate*s.climbRate)):s.speed;
  const forward=s.height && w ? horizontal*Math.cos(w.slip)-w.head(s.yaw):s.phase==="push" ? -s.speed:s.speed;
  const right=w ? s.height ? w.across(s.yaw)-horizontal*Math.sin(w.slip):w.lateral:0;
  const drift=Math.atan2(right,forward);
  return {drift,speed:Math.hypot(forward,right),track:drift-s.yaw};
}
