// Airbus A380 Flight Deck and Systems Briefing, issue 2, pp. 1.6 and 9.4.
// Indicative surface angles in degrees. Transit rates and the margins for
// the low-speed lock and load relief are simulator estimates.
const flapAngles=[0,8,17,26,33];
const slatAngles=[0,20,20,23,23];
const vfe=[Infinity,222,220,196,182];
export const flapRate=1.09,slatRate=1.36;
export const fullFlap=33,fullSlat=23;

// Work in degrees at the surface. The point where the shaft would
// stop under braking determines which way the motor must pull next.
// Solve the acceleration, steady speed and braking phases exactly so
// a reversal between two frames follows the same path at any speed.
class Transmission{
  angle=0;
  rate=0;
  private readonly acceleration:number;
  constructor(private readonly speed:number,runup:number){
    this.acceleration=speed/runup;
  }

  hold(angle=this.angle){
    this.angle=angle;
    this.rate=0;
  }

  move(target:number,dt:number){
    if(dt<=0 || (this.angle===target && !this.rate))return;
    const a=this.acceleration;
    const stop=this.angle+this.rate*Math.abs(this.rate)/(2*a);
    const dir=target<stop ? -1:1;
    const v=dir*this.rate,d=dir*(target-this.angle);
    // Distance for the two ramps is (2*peak² - v²)/(2*a).
    const square=Math.max(0,a*d+.5*v*v);
    const peak=Math.min(this.speed,Math.sqrt(square));
    const cruise=Math.max(0,square-this.speed**2)/(a*this.speed);
    const rise=(peak-v)/a;
    const left=rise+cruise+peak/a-dt;
    if(left<=1e-7)this.hold(target);
    else if(dt<rise){
      this.angle+=dir*dt*(v+.5*a*dt);
      this.rate=dir*(v+a*dt);
    }else{
      const speed=Math.min(peak,a*left);
      this.angle=target-dir*speed*(left-.5*speed/a);
      this.rate=dir*speed;
    }
  }
}

export class HighLift{
  lever=0;
  // The pilot's hand takes a fraction of a second to move between
  // notches. Hydraulic travel remains independent of this presentation.
  handle=0;
  // ATSB AO-2010-089 pp. 221–222. The flaps and slats have separate
  // drives and torque shafts. Estimate 320 ms and 230 ms respectively
  // to reach full speed. Each shaft coasts down before reversing.
  private readonly trailing=new Transmission(flapRate,.32);
  private readonly leading=new Transmission(slatRate,.23);
  get flap(){return this.trailing.angle;}
  get slat(){return this.leading.angle;}
  relief=false;
  locked=false;
  private flapOne=false;

  get label(){
    return this.lever===4 ? "FULL":this.lever===1 && this.flapOne ? "1+F":String(this.lever);
  }
  get flapTarget(){
    if(this.lever===1 && !this.flapOne)return 0;
    return flapAngles[this.lever-Number(this.relief)];
  }
  get slatTarget(){return this.locked ? this.slat:slatAngles[this.lever];}

  // Lever 1 entered from above retains the takeoff flap in the dead
  // band. Coming from clean leaves only the slats extended until 205 kt.
  select(lever:number,knots:number){
    if(lever===this.lever)return;
    this.flapOne=lever===1 && (this.lever>1 ? knots<212:knots<=205);
    this.lever=lever;
    this.relief=false;
    this.locked=false;
  }
  preset(lever:number){
    this.lever=lever;
    this.handle=lever;
    this.flapOne=lever===1;
    this.relief=this.locked=false;
    this.trailing.hold(this.flapTarget);
    this.leading.hold(this.slatTarget);
  }
  advance(dt:number,knots:number,airborne:boolean,alpha:number){
    const step=dt*6.4;
    this.handle+=Math.max(-step,Math.min(step,this.lever-this.handle));
    if(this.lever===1){
      if(knots>=212)this.flapOne=false;
      else if(knots<=205)this.flapOne=true;
    }
    // Only the trailing edge unloads by one step. Keep the handle in
    // the pilot's detent and avoid cycling at a single airspeed.
    const limit=vfe[this.lever];
    this.relief=this.lever>1 && airborne && knots>limit+(this.relief ? -2.5:2.5);
    this.locked=airborne && !this.lever && this.slat>0 &&
      (knots<(this.locked ? 158:155) || alpha>(this.locked ? .15:.166));
    // A low-speed lock arrests the leading edge immediately. Release
    // from rest even if the lock came in during a retraction.
    if(this.locked)this.leading.hold();
    else this.leading.move(this.slatTarget,dt);
    this.trailing.move(this.flapTarget,dt);
  }
  // Both 1 and 1+F share the first stop on the HUD. The two instrument
  // scales show the automatic flap movement between them separately.
  get position(){
    const leading=Math.min(1,this.slat/20);
    if(this.flap<=8){
      const trailing=this.flap/8;
      return this.lever===0 ? Math.max(leading,trailing):leading;
    }
    const i=flapAngles.findIndex(angle=>angle>=this.flap);
    return i-(flapAngles[i]-this.flap)/(flapAngles[i]-flapAngles[i-1]);
  }
}

// Ailerons droop with the trailing edge. Hold 5° through configurations
// 1+F, 2 and 3, then add another 5° between 3 and FULL.
export function droop(amount:number){
  const f=amount*fullFlap;
  return (Math.min(1,f/8)+Math.max(0,(f-26)/7))*5*Math.PI/180;
}
