import type {Circuit} from "./circuit";
import {bodyGear,bodyJournal,noseGear,trucks} from "./dimensions";
import {GroundLoad} from "./groundLoad";
import {FieldRide,soilAfterRoll} from "./fieldRide";
import {TireWake} from "./tireWake";
import {TurfTracks} from "./turf";
import {pivot} from "./taxiPath";
import {liftCoefficient,liftScale} from "./wingLoad";

const unit=(x:number)=>Math.max(0,Math.min(1,x));
const aft=bodyGear+1.7-pivot;
function newLeg({x,z,radius,axles,squash,ratedRadius,track}:typeof trucks[number]){
  const wing=Math.abs(z)>4;
  // Estimated hanging angles and free stroke relative to the loaded ramp
  // stance. Both main bogies hang front axle low on the A380.
  return {x,z,radius,wing,dx:0,dz:0,impactEnergy:0,edgeEnergy:0,half:axles[axles.length-1],stroke:!z ? .36:wing ? .49:.42,
    hanging:!z ? 0:wing ? .25:.17,squash,limit:radius-ratedRadius,flex:squash,extension:squash,tilt:0,roll:0,
    grade:0,cross:0,bed:0,
    axles:axles.map((offset,i)=>({offset,track:track[i],contact:true,deflection:squash,grounded:false,grass:false,
      bed:0,lastBed:0,lastSide:0,camber:0,uneven:0,leftSoil:0,rightSoil:0,
      mark:{startU:0,startV:0,endU:0,endV:0,slip:0,strength:0,tail:0},
      u:0,v:0,speed:0,distance:0,spin:0,split:0,yaw:0,slip:0}))};
}
export type Leg=ReturnType<typeof newLeg>;

// Body height at the last possible axle contact, with the piston
// extended and the beam at its hanging stop. Invert the same pitch and
// journal offsets as the tire contact calculation below (level runway).
function freeHeight(leg:Leg,pitch:number,sp:number,cp:number){
  const {stroke,radius,hanging,half,x}=leg;
  const journal=x===bodyGear ? bodyJournal*Math.sin(hanging)*sp:0;
  return stroke*cp+radius*(1-cp)+half*Math.abs(Math.sin(hanging-pitch))+journal+(x-pivot)*sp;
}

export class Undercarriage{
  readonly legs=trucks.map(newLeg);
  readonly pavement=new GroundLoad();
  readonly field=new FieldRide();
  readonly wake=new TireWake();
  readonly turf=new TurfTracks();
  revision=0;
  pitch=0;
  bank=0;
  lift=0;
  slip=0;
  wet=0;
  rolling=1;
  mainRolling=1;
  wingContacts=2;
  bodyContacts=2;
  mains=0;
  nose=0;
  private heave=0;
  private extensionRise=0;
  private stance=0;
  private rate=0;
  private dip=0;
  private airborne=false;
  private lastPitch=0;

  park(s:Circuit){
    // Re-seat the tires without simulating a high-speed skid from the
    // grass to the centreline or connecting two distant tire marks.
    this.heave=this.extensionRise=this.rate=this.dip=this.lastPitch=0;
    this.airborne=false;
    for(const leg of this.legs)for(const axle of leg.axles){
      axle.speed=0;
      axle.grounded=false;
    }
    this.advance(s,0,this.wet,0,0);
    this.revision++;
  }

  advance(s:Circuit,dt:number,wet:number,oldSpeed:number,sink:number){
    let changed=wet!==this.wet;
    this.wet=wet;
    const ground=s.height===0 && s.gear===1;
    const releasing=!!this.extensionRise && !this.airborne &&
      (s.height>0 || s.phase==="climb");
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
    this.field.advance(s,this.legs,dt);
    this.pitch=s.pitch+this.dip+this.field.nod.position;
    this.bank=s.bank+this.field.roll.position;
    const lowering=dt>0 ? (this.lastPitch-this.pitch)/dt:0;
    this.lastPitch=this.pitch;
    const sp=Math.sin(this.pitch),cp=Math.cos(this.pitch),cb=Math.cos(this.bank),sb=Math.sin(this.bank);
    this.lift=aft*sp*s.gear+this.heave+this.field.heave.position;
    const vertical=cp*cb,curve=Math.tan(s.steering)/(pivot-noseGear);
    const velocity=s.phase==="push" ? -s.speed:s.speed;
    // Return the trucks to the bay pose while the doors are opening, before
    // any leg starts folding. Use the same path on a mid-cycle reversal.
    const free=unit((s.gear-.87)/.13);
    const level=this.bank*unit((2.6-s.height)/1.4)*free;
    // As the wings unload the trucks, the tires recover their free radius.
    // Include the actual spoilers and the spring/damper reaction at impact.
    const lift=liftScale(s,s.airspeed,1)*liftCoefficient(s,s.pitch)*s.controls.liftRemaining;
    const support=1-(lift+82*this.heave+11*this.rate)/9.80665;
    const weight=s.speed ? s.fuel.ratio:s.fuel.staticLoad;
    // Settle after a dispatch change. The loaded ride height belongs
    // to the contact patch, not the free leg at full extension.
    const targetStance=s.fuel.stance;
    this.stance=dt && Math.abs(this.stance-targetStance)>.00001 ?
      this.stance+(targetStance-this.stance)*(1-Math.exp(-dt*4)):targetStance;
    if(ground)this.lift+=this.stance*unit(1-lift/9.80665);
    // As lift replaces the weight on the struts, extend the oleos too.
    // Estimate the nonlinear gas spring response between the loaded
    // stance and the final axle release. Keep taxi and landing separate.
    if(ground || releasing){
      const departing=s.phase==="roll" || (s.manual && s.manual.touchdown===undefined &&
        (s.manual.throttle>.55 || this.extensionRise>0));
      this.extensionRise=0;
      if(releasing || (departing && lift>.04*9.80665)){
        const f=releasing ? 1:unit((lift/9.80665-.04)/.96);
        const reach=Math.max(freeHeight(this.legs[1],this.pitch,sp,cp),freeHeight(this.legs[2],this.pitch,sp,cp));
        // Delaying rotation must not lift the nose gear by running
        // its shorter piston out of travel while the body stays level.
        const level=this.legs[0].stroke-.04+9*Math.max(0,sp);
        this.extensionRise=Math.min(level,Math.max(0,reach-aft*sp)*f*(.48+.52*f));
      }
    }
    // The flight path uses the loaded datum. Blend the last release
    // height into it during the first few metres of climb.
    if(this.extensionRise){
      const t=unit(s.height/6);
      this.lift+=this.extensionRise*(1-t*t*(3-2*t));
      if(t===1)this.extensionRise=0;
    }
    let loaded=0;
    this.slip=this.bodyContacts=this.wingContacts=0;
    this.mains*=Math.exp(-10*dt);this.nose*=Math.exp(-12*dt);
    // Terminate each impact below −120 dB. Multiplying subnormal
    // numbers can otherwise keep both strut noise sources alive at B3.
    if(this.mains<1e-6)this.mains=0;
    if(this.nose<1e-6)this.nose=0;
    for(const leg of this.legs){
      const {x,z,radius,half}=leg;
      const roll=level+(leg.cross ? Math.asin(leg.cross):0);
      let extension=free*leg.stroke,tilt=free*leg.hanging;
      let gap=Infinity,flex=0;
      if(s.gear===1 && s.height<2.6 && vertical>.8){
        // Inverse of scene's YZX attitude. Find the stroke at which the
        // centre of a level truck would just be one tire radius above ground.
        const need=(s.height+this.lift+(pivot-x)*sp+cp*(radius*cb-z*sb)-radius-leg.bed)/vertical;
        const sine=Math.sin(tilt-this.pitch)-leg.grade;
        const drop=half*Math.abs(sine)/vertical;
        // First one axle bears the load. The beam rocks onto the remaining
        // axles over the first 10 cm of oleo travel.
        const fraction=unit((need-extension+.1)/(drop+.1));
        if(half)tilt=this.pitch+Math.asin(leg.grade+sine*fraction);
        // The six-wheel beam rocks around a pin above its centre axle.
        // Project the resulting axle displacement onto the runway normal.
        const offset=x===bodyGear ? bodyJournal*(Math.sin(tilt)*sp+Math.sin(roll)*Math.cos(tilt)*cp*sb):0;
        const centre=need-offset/vertical;
        extension=Math.max(-.67,Math.min(extension,centre-drop*fraction));
        gap=(centre-extension)*vertical;
        // The gas spring and both tire sidewalls yield in series. Split
        // the available travel without changing the trunnion or free
        // stroke. One rigid beam lowers, each axle takes up its own gap.
        const travel=leg.stroke-extension;
        if(travel>0){
          // As a banked aircraft settles, the low side carries more
          // load. Estimate the split from differential strut travel.
          // Paired reactions sum to the level load until a tire lifts.
          const transfer=Math.max(-.55,Math.min(.55,z*sb*1.65));
          const load=Math.max(0,support+(z ? -.046:.37)*braking)*weight*(1+transfer);
          const target=Math.min(leg.limit,leg.squash*Math.pow(load,.78));
          const response=dt ? 1-Math.exp(-dt/(target>leg.flex ? .045:.083)):1;
          flex=Math.min(leg.flex+(target-leg.flex)*response,.37*travel*vertical);
          extension+=flex/vertical;
          gap-=flex;
        }
      }
      if(leg.extension!==extension || leg.tilt!==tilt || leg.roll!==roll)changed=true;
      leg.extension=extension;leg.tilt=tilt;leg.roll=roll;leg.flex=flex;
      if(x===bodyGear){
        leg.dx=bodyJournal*Math.sin(tilt);
        leg.dz=bodyJournal*Math.sin(roll)*Math.cos(tilt);
      }
      const slope=Math.sin(tilt-this.pitch),along=1-(z+leg.dz)*curve;
      let supported=false;
      for(const axle of leg.axles){
        const across=(pivot-x-leg.dx-axle.offset)*curve;
        const yaw=free*(!z ? s.steering:x===bodyGear && axle.offset>0 ? Math.atan(across/along):0);
        const clearance=gap+axle.offset*slope+leg.bed-axle.bed;
        const contact=clearance-Math.abs(axle.camber)<.0001;
        const right=Math.max(0,axle.camber-clearance);
        const left=Math.max(0,-axle.camber-clearance);
        const deflection=(right+left)*.5,uneven=(right-left)*.5;
        if(axle.deflection!==deflection || axle.uneven!==uneven)changed=true;
        axle.uneven=uneven;
        axle.deflection=deflection;
        if(contact && !axle.contact && s.speed>10){
          const strength=unit(.19+Math.max(0,(pivot+aft-x)*lowering-sink)*.27);
          // Sum squared impulses so successive axle contacts survive
          // between audio updates, even at accelerated playback.
          leg.impactEnergy+=strength*strength;
          if(z)this.mains=Math.min(1,this.mains+strength*.35);
          else this.nose=strength;
        }
        const target=contact ? velocity*(along*Math.cos(yaw)+across*Math.sin(yaw)):0;
        // The steerable aft body axle is unbraked. Allow it to coast
        // while the front and centre pairs stop on retraction (AC §2-9).
        const stop=s.gear<1 && !(x===bodyGear && axle.offset>0);
        const delta=dt*(contact ? 248-66*wet:stop ? 28:1.7);
        const before=axle.speed;
        axle.speed=Math.abs(target-before)<=delta ? target:before+Math.sign(target-before)*delta;
        const distance=(before+axle.speed)*.5*dt;
        axle.distance+=distance;
        if(contact && distance && (axle.bed || axle.leftSoil || axle.rightSoil)){
          const side=axle.camber+.5*axle.track*leg.cross;
          if(left)axle.leftSoil=soilAfterRoll(axle.leftSoil,axle.bed-side<-.001,Math.abs(distance),wet);
          if(right)axle.rightSoil=soilAfterRoll(axle.rightSoil,axle.bed+side<-.001,Math.abs(distance),wet);
        }
        // Effective rolling radius lies between the free and loaded
        // radii. The two wheels on each axle follow different turn arcs.
        const turn=distance/(radius-.36*deflection);
        axle.spin+=turn;
        if(curve && contact && target)axle.split+=turn*velocity*curve*axle.track/(2*target);
        if(before || axle.speed || yaw!==axle.yaw)changed=true;
        axle.contact=contact;axle.yaw=yaw;
        axle.slip=contact ? Math.abs(target-axle.speed):0;
        this.slip=Math.max(this.slip,axle.slip);
        if(contact){loaded++;supported=true;}
      }
      if(supported && leg.wing)this.wingContacts++;
      if(supported && x===bodyGear)this.bodyContacts++;
    }
    this.rolling=loaded/11;
    this.mainRolling=(loaded-Number(this.legs[0].axles[0].contact))/10;
    // GroundLoad must see this step's support on the first frame after
    // flight. It sets the axle stations used by the tire wake below.
    this.pavement.advance(s,this.legs,dt,sink);
    this.turf.advance(s,this.legs);
    this.wake.advance(s,this.legs,wet);
    if(changed)this.revision++;
  }
}
