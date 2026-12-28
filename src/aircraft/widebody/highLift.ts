// Airbus A380 Flight Deck and Systems Briefing, issue 2, pp. 1.6 and 9.4.
// Indicative surface angles in degrees. Transit rates and the margins for
// the low-speed lock and load relief are simulator estimates.
const flapAngles=[0,8,17,26,33];
const slatAngles=[0,20,20,23,23];
const vfe=[Infinity,222,220,196,182];
export const flapRate=1.09,slatRate=1.36;
export const fullFlap=33,fullSlat=23;
function approach(a:number,b:number,step:number){
  return a<b ? Math.min(a+step,b):Math.max(a-step,b);
}

export class HighLift{
  lever=0;
  flap=0;
  slat=0;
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
    this.flapOne=lever===1;
    this.relief=this.locked=false;
    this.flap=this.flapTarget;
    this.slat=this.slatTarget;
  }
  advance(dt:number,knots:number,airborne:boolean,alpha:number){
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
    this.slat=approach(this.slat,this.slatTarget,dt*slatRate);
    this.flap=approach(this.flap,this.flapTarget,dt*flapRate);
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
