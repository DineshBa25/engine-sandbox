import type {Circuit} from "./circuit";
import {bodyGear,bodyJournal,noseGear,trucks} from "./dimensions";
import {GroundLoad} from "./groundLoad";
import {TireWake} from "./tireWake";
import {pivot} from "./taxiPath";

const unit=(x:number)=>Math.max(0,Math.min(1,x));
const aft=bodyGear+1.7-pivot;
function newLeg({x,z,radius,axles}:typeof trucks[number]){
  const wing=Math.abs(z)>4;
  // Estimated hanging angles and free stroke relative to the loaded ramp
  // stance. Both main bogies hang front axle low on the A380.
  return {x,z,radius,wing,dx:0,dz:0,impactEnergy:0,half:axles[axles.length-1],stroke:!z ? .36:wing ? .49:.42,
    hanging:!z ? 0:wing ? .25:.17,extension:0,tilt:0,roll:0,
    axles:axles.map(offset=>({offset,contact:true,grounded:false,u:0,v:0,speed:0,distance:0,yaw:0,slip:0}))};
}
export type Leg=ReturnType<typeof newLeg>;

export class Undercarriage{
  readonly legs=trucks.map(newLeg);
  readonly pavement=new GroundLoad();
  readonly wake=new TireWake();
  revision=0;
  pitch=0;
  lift=0;
  slip=0;
  mainScrub=0;
  wet=0;
  rolling=1;
  mainRolling=1;
  wingContacts=2;
  bodyContacts=2;
  mains=0;
  nose=0;
  private heave=0;
  private rate=0;
  private dip=0;
  private airborne=false;
  private lastPitch=0;

  advance(s:Circuit,dt:number,wet:number,oldSpeed:number,sink:number){
    this.wet=wet;
    const ground=s.height===0 && s.gear===1;
    if(ground && this.airborne)this.rate=Math.max(-2.6,Math.min(0,sink));
    this.airborne=s.height>0;
    // Damped displacement of the sprung mass relative to the flight path.
    // Keep runway and flight physics in the same loaded-height convention.
    this.rate-=dt*(82*this.heave+11*this.rate);
    this.heave+=dt*this.rate;
    if(Math.abs(this.heave)+Math.abs(this.rate)<.0001)this.heave=this.rate=0;
    const braking=ground && dt>0 ? unit((oldSpeed-s.speed)/(dt*3)):0;
    this.dip+=(-.003*braking-this.dip)*(1-Math.exp(-5*dt));
    if(Math.abs(this.dip)<.000001)this.dip=0;
    this.pitch=s.pitch+this.dip;
    const lowering=dt>0 ? (this.lastPitch-this.pitch)/dt:0;
    this.lastPitch=this.pitch;
    const sp=Math.sin(this.pitch),cp=Math.cos(this.pitch),cb=Math.cos(s.bank),sb=Math.sin(s.bank);
    this.lift=aft*sp*s.gear+this.heave;
    const vertical=cp*cb,curve=Math.tan(s.steering)/(pivot-noseGear);
    const velocity=s.phase==="push" ? -s.speed:s.speed;
    // Return the trucks to the bay pose while the doors are opening, before
    // any leg starts folding. Use the same path on a mid-cycle reversal.
    const free=unit((s.gear-.87)/.13);
    const roll=s.bank*unit((2.6-s.height)/1.4)*free;
    let changed=false,sliding=0,loaded=0;
    this.slip=this.bodyContacts=this.wingContacts=0;
    this.mains*=Math.exp(-10*dt);this.nose*=Math.exp(-12*dt);
    // Terminate each impact below −120 dB. Multiplying subnormal
    // numbers can otherwise keep both strut noise sources alive at B3.
    if(this.mains<1e-6)this.mains=0;
    if(this.nose<1e-6)this.nose=0;
    for(const leg of this.legs){
      const {x,z,radius,half}=leg;
      let extension=free*leg.stroke,tilt=free*leg.hanging;
      let gap=Infinity;
      if(s.gear===1 && s.height<2.6 && vertical>.8){
        // Inverse of scene's YZX attitude. Find the stroke at which the
        // centre of a level truck would just be one tire radius above ground.
        const need=(s.height+this.lift+(pivot-x)*sp+cp*(radius*cb-z*sb)-radius)/vertical;
        const sine=Math.sin(tilt-this.pitch);
        const drop=half*Math.abs(sine)/vertical;
        // First one axle bears the load. The beam rocks onto the remaining
        // axles over the first 10 cm of oleo travel.
        const fraction=unit((need-extension+.1)/(drop+.1));
        if(half)tilt=this.pitch+Math.asin(sine*fraction);
        // The six-wheel beam rocks around a pin above its centre axle.
        // Project the resulting axle displacement onto the runway normal.
        const offset=x===bodyGear ? bodyJournal*(Math.sin(tilt)*sp+Math.sin(roll)*Math.cos(tilt)*cp*sb):0;
        const centre=need-offset/vertical;
        extension=Math.max(-.67,Math.min(extension,centre-drop*fraction));
        gap=(centre-extension)*vertical;
      }
      if(leg.extension!==extension || leg.tilt!==tilt || leg.roll!==roll)changed=true;
      leg.extension=extension;leg.tilt=tilt;leg.roll=roll;
      if(x===bodyGear){
        leg.dx=bodyJournal*Math.sin(tilt);
        leg.dz=bodyJournal*Math.sin(roll)*Math.cos(tilt);
      }
      const slope=Math.sin(tilt-this.pitch),along=1-(z+leg.dz)*curve;
      let supported=false;
      for(const axle of leg.axles){
        const across=(pivot-x-leg.dx-axle.offset)*curve;
        const yaw=free*(!z ? s.steering:x===bodyGear && axle.offset>0 ? Math.atan(across/along):0);
        const contact=gap+axle.offset*slope<.0001;
        if(contact && !axle.contact && s.speed>10){
          const strength=unit(.19+Math.max(0,(pivot+aft-x)*lowering-sink)*.27);
          // Sum squared impulses so successive axle contacts survive
          // between audio updates, even at accelerated playback.
          leg.impactEnergy+=strength*strength;
          if(z)this.mains=Math.min(1,this.mains+strength*.35);
          else this.nose=strength;
        }
        const target=contact ? velocity*(along*Math.cos(yaw)+across*Math.sin(yaw)):0;
        const delta=dt*(contact ? 248-66*wet:s.gear<1 ? 28:1.7);
        const before=axle.speed;
        axle.speed=Math.abs(target-before)<=delta ? target:before+Math.sign(target-before)*delta;
        axle.distance+=(before+axle.speed)*.5*dt;
        if(before || axle.speed || yaw!==axle.yaw)changed=true;
        axle.contact=contact;axle.yaw=yaw;
        axle.slip=contact ? Math.abs(target-axle.speed):0;
        this.slip=Math.max(this.slip,axle.slip);
        if(z)sliding+=axle.slip*axle.slip;
        if(contact){loaded++;supported=true;}
      }
      if(supported && leg.wing)this.wingContacts++;
      if(supported && x===bodyGear)this.bodyContacts++;
    }
    this.mainScrub=Math.sqrt(sliding/10);
    this.rolling=loaded/11;
    this.mainRolling=(loaded-Number(this.legs[0].axles[0].contact))/10;
    // GroundLoad must see this step's support on the first frame after
    // flight. It sets the axle stations used by the tire wake below.
    this.pavement.advance(s,this.legs,dt,sink);
    this.wake.advance(s,this.legs,wet);
    if(changed)this.revision++;
  }
}
