import {HighLift,fullFlap,fullSlat} from "./highLift";
import {fanHz,fanRestAngles} from "./fan";
import {Core,fanIdle as idle,fanTarget} from "./core";
import {Fuel,fuelLoads,type FuelLoad} from "./fuel";
import {SoundHistory} from "./soundHistory";
import {liftCoefficient,liftScale,trimIncidence} from "./wingLoad";
import {WingWake} from "./wingWake";
import {Windshield} from "./windshield";
import {AuxiliaryPower} from "./apu";
import {CabinAir} from "./cabinAir";
import {CabinRide} from "./cabinRide";
import {Actuators} from "./actuators";
import {ControlCheck} from "./controlCheck";
import {HydraulicDemand} from "./hydraulics";
import {Undercarriage} from "./undercarriage";
import {atDoor,b3Passenger,type Passenger} from "../jet/arrivals";
import {strip} from "../flight";
import {bay,departurePath,e4,lineupStation} from "../gannet";
import {approachSignal,contactGradient,flareReduction,flareRun,glideAim,glideGradient,touchdownStation} from "./ils";
import {ManualFlight} from "./manual";
import {hookTime,joinStand,onStand,pushFromStand,pushStop,standStop,tailHold,tugClearTime} from "./alderTaxi";
import {standArc} from "../alderStand";
import {arc,base,courseU,downwind,east,routePose,smooth,west,type Runway} from "./circuitPath";
import {arrivalFlaps,canGoAround,CircuitGuide,gearRun,glideStation,landingOffer} from "./circuitGuide";
import {knot,WindMotion} from "./wind";
import {acceleration,Departure,powerFor} from "./runway";
import {Brakes} from "./brakes";
import {b3,noseGear,parkingNose} from "./dimensions";
import {clearAt,exitStart,gateStop,inbound,onParallel,pivot,pushEnd,pushPose,taxiJoin} from "./taxiPath";
export {routePose} from "./circuitPath";

// The guided demonstration and the manual handoff share one airframe. Both horizontal paths
// follow the bogie centre; the nose gear tracks outside a turn.
const pi=Math.PI,quarter=pi/2;
const tangent=e4.u-bay.radius;
const stopAt=quarter*bay.radius+bay.parallel-bay.radius-e4.hold-pivot-2;
const rollAt=tangent-35,touchdown=bay.length-touchdownStation;
const final=east-touchdown;
const pullUp=600,gradient=.131;
export const circuitExtent=[west-rollAt,base+final] as const;
const clamp=(a:number)=>Math.max(0,Math.min(a,1));
function approach(a:number,b:number,step:number){
  return a+Math.max(-step,Math.min(step,b-a));
}
// Guided vertical path, in metres along the circuit. Integrate a
// smoothstep in gradient through rotation. Keep both level transitions
// tangent to cruise, so the airframe feels a load over several seconds.
export function guidedHeight(travel:number,left:number){
  const t=clamp(travel/pullUp);
  const climb=gradient*(travel<pullUp ? pullUp*t**3*(1-.5*t):travel-pullUp/2);
  // A 3 degree glide crosses the threshold near 50 ft. Match its
  // slope at flare entry, then ease down to 1.2% at wheel contact.
  const distance=Math.max(0,left);
  const glide=distance<flareRun ? distance*(contactGradient+flareReduction*distance/flareRun):
    glideGradient*distance-flareReduction*flareRun;
  const cruise=1140,band=climb<glide ? 46:8;
  const line=Math.min(climb,glide);
  if(line<=cruise-band)return line;
  return cruise-Math.max(0,cruise+band-line)**2/(4*band);
}

export const captions={
  manual:"Manual flight",
  docked:"B3 · Both decks connected",bridges:"Retracting both bridges",clear:"B3 · Bridges clear",
  push:"Pushback",release:"Tug disconnecting",start:"Engine start",idle:"All four at idle",
  taxi:"Taxi · E4",hold:"Holding short · 27R",lineup:"Line up · 27R",ready:"Runway 27R",
  roll:"Takeoff · 27R",climb:"Climb · Alder Sound",ridge:"Gannet Ridge",coast:"Bay waterfront",
  turn:"Right base",final:"Approach · 27R",flare:"Flare",land:"Rollout",exit:"Vacating · E2",
  clearRunway:"E2 · Runway clear",inbound:"Taxi · B3",parking:"B3 · Parking",parked:"B3 · Park brake set",
  shutdown:"Fans winding down",off:"B3 · Engines off",boarding:"Connecting both decks",complete:"B3 · Flight complete"
};
type Phase=keyof typeof captions;
const eastboundCaptions:Partial<Record<Phase,string>>={
  taxi:"Taxi · E1",hold:"Holding short · 09L",lineup:"Line up · 09L",ready:"Runway 09L",
  roll:"Takeoff · 09L",climb:"Climb · Tern Strait",ridge:"East turn",coast:"Bay waterfront",
  turn:"Left base",final:"Approach · 09L"
};
const actions:Partial<Record<Phase,string>>={
  docked:"Retract bridges",clear:"Push back",start:"Start engines",
  hold:"Line up",ready:"Fly circuit",clearRunway:"Taxi to B3",parked:"Shut down",off:"Dock bridges",complete:"New flight"
};
export class Circuit{
  // Both fields use east (u), south (v). The origin for 36 is the city origin.
  alder=false;
  private push18:ReturnType<typeof pushFromStand>|undefined=undefined;
  get outbound18(){return !!this.push18;}
  get towing18(){return this.outbound18 && this.phase!=="manual";}
  phase:Phase="docked";
  private selectedRunway:Runway="27R";
  get runway(){return this.selectedRunway;}
  get eastbound(){return this.runway==="09L";}
  get canChooseRunway(){
    return !this.alder && !this.passenger && (this.phase==="docked" || this.phase==="bridges" || this.phase==="clear");
  }
  chooseRunway(runway:Runway){
    // The direction of pushback commits the aircraft to its entry.
    if(this.canChooseRunway)this.selectedRunway=runway;
  }
  wingLights:"Auto"|"On"|"Off"="Auto";
  manual:ManualFlight|undefined=undefined;
  readonly motion=new WindMotion();
  guide:CircuitGuide|undefined=undefined;
  get goAround(){return this.guide?.missed ? this.guide:undefined;}
  get pilot(){return this.guide ? undefined:this.manual;}
  passenger:Passenger|undefined=undefined;
  get canVisit(){
    return !this.passenger && (this.phase==="docked" || this.phase==="complete") &&
      this.parkBrake && this.bridge===1 && !this.speed && this.n1.every(n=>n===0);
  }
  disembark(upper:boolean){
    if(this.canVisit)this.passenger=b3Passenger(upper);
  }
  board(){
    const p=this.passenger;
    if(!p || !atDoor(p))return false;
    p.keys.clear();
    this.passenger=undefined;
    return true;
  }
  elapsed=0;
  timer=0;
  bridge=1;
  u=b3.u;
  v=parkingNose-pivot;
  yaw=Math.PI;
  pitch=0;
  bank=0;
  gear=1;
  readonly controls=new Actuators();
  readonly check=new ControlCheck();
  readonly hydraulics=new HydraulicDemand();
  readonly wingWake=new WingWake();
  readonly windshield=new Windshield();
  readonly gearState=new Undercarriage();
  readonly brakes=new Brakes();
  get exitSpeed(){return Math.min(13,Math.sqrt(4.6**2+1.2*Math.max(0,this.u-exitStart)));}
  readonly ride=new CabinRide();
  get wheelDistance(){return this.gearState.legs[2].axles[1].distance;}
  get tireSlip(){return this.gearState.slip;}
  readonly highLift=new HighLift();
  get flaps(){return this.highLift.flap/fullFlap;}
  get slats(){return this.highLift.slat/fullSlat;}
  steering=0;
  speed=0;
  height=0;
  climbRate=0;
  distance=0;
  private liftoff=0;
  private readonly departure=new Departure();
  n1=[0,0,0,0];
  readonly cores=Array.from({length:4},(_,i)=>new Core(i));
  readonly fuel=new Fuel();
  get canLoad(){
    if(this.guide || this.passenger || this.height || this.speed || this.manual?.failed)return false;
    if(this.phase==="docked" || this.phase==="ready")return true;
    const f=this.manual;
    return !!f && !f.reverse && !f.throttle && !this.controls.reversers &&
      (f.touchdown===undefined || !this.fuel.remaining);
  }
  loadFuel(kg:FuelLoad){
    if(!this.canLoad || !fuelLoads.includes(kg))return;
    this.manual?.clearHistory();
    this.fuel.block=kg;
    this.fuel.used=0;
  }
  readonly soundHistory=new SoundHistory();
  readonly apu=new AuxiliaryPower();
  readonly air=new CabinAir();
  rotation:number[]=[...fanRestAngles];
  started=[false,false,false,false];
  sequence=false;
  thrust=0;
  lever=0;
  tow=0;
  get airspeed(){
    if(this.height && this.manual)return this.speed;
    return Math.max(0,this.speed+this.motion.head(this.yaw));
  }
  get reverseSelected(){
    return !this.height && this.gear===1 &&
      (this.manual ? this.manual.reverse:this.phase==="land" && this.speed>13);
  }
  get reversePower(){
    if(!this.reverseSelected)return 0;
    // Guided rollout reduces reverse between 80 and 60 knots, then
    // leaves the reversers open at idle down to taxi speed.
    return this.manual ? this.manual.reversePower:clamp((this.speed*1.94384-60)/20);
  }
  get parkBrake(){
    if(this.manual)return this.manual.park;
    if(this.towing18)return this.phase!=="push";
    return this.phase==="docked" || this.phase==="bridges" || this.phase==="clear" ||
      this.phase==="release" || this.phase==="start" || this.phase==="idle" ||
      this.phase==="parked" || this.phase==="shutdown" || this.phase==="off" ||
      this.phase==="boarding" || this.phase==="complete";
  }
  get prompt(){
    if(this.towing18){
      if(this.phase==="clear")return "Push back";
      if(this.phase==="hold")return "Enter 18";
      if(this.phase==="start" && !this.sequence)return "Start engines";
      return;
    }
    if(this.phase==="idle")return "Taxi to "+this.runway;
    return this.sequence && this.phase==="start" ? undefined:actions[this.phase];
  }
  private arrival:ReturnType<typeof taxiJoin>=undefined;
  private standArrival:ReturnType<typeof joinStand>=undefined;
  private get stop(){
    if(this.alder)return this.outbound18 ? pushStop:standStop;
    return gateStop+(this.arrival?.route.extra??0);
  }
  get toStop(){return this.stop-this.distance;}
  // As the pilot reaches taxi speed, follow the same next usable exit
  // that the taxi action offers, including after a missed turn.
  private get plannedRoute(){
    const m=this.manual;
    if(m?.vacate.exit)return m.vacate;
    if(m?.touchdown!==undefined)return this.taxiOption?.route;
    return this.arrival?.route;
  }
  get exitName(){return this.plannedRoute?.name??(this.eastbound ? "E3":"E2");}
  get landingRunway(){
    if(this.alder)return this.outbound18 && !approachSignal(this) ? "18":"36";
    const west=this.plannedRoute?.west;
    return approachSignal(this)?.runway??(west===undefined ? this.runway:west ? "27R":"09L");
  }
  get approachingStand(){
    return !this.alder && !!this.manual && !this.manual.failed && !this.height && this.gear===1 && this.speed<8 &&
      this.v>bay.parallel+35 && this.v<parkingNose && Math.abs(this.u-b3.u)<12 && Math.cos(this.yaw)<-.94;
  }
  get taxiingIn(){
    return this.phase==="exit" || this.phase==="clearRunway" || this.phase==="inbound" || this.phase==="parking";
  }
  taxiPose(ahead=0){
    const d=this.distance+ahead;
    if(this.push18)return this.push18(d);
    if(this.standArrival)return this.standArrival.pose(d);
    return this.arrival ? this.arrival.pose(d):inbound(d);
  }
  get caption(){
    if(this.alder){
      if(this.taxiingIn)return this.phase==="parking" ? "W1 · Parking":"Taxi D to W1";
      if(this.towing18){
        switch(this.phase){
          case "shutdown":return "W1 · Shutting down";
          case "off":return "W1 · Coupling tug";
          case "clear":return "W1 · Tug connected";
          case "push":return this.distance<tailHold ? "Pushback · D":this.distance<standStop ? "Lining up · 18":"Backtrack · 18";
          case "hold":return "Holding short · 18";
          case "release":return "18 · Tug clearing";
          case "start":return "18 · Engine start";
        }
      }
      if(this.manual?.park && onStand(this))return "W1 · Park brake set";
      return "Port Alder · "+this.landingRunway;
    }
    if(this.guide?.initial)return "Go-around · "+this.runway;
    if(this.guide?.leg==="final" && (Math.abs(this.v)>5 ||
      Math.abs(this.height-(glideStation-this.distance)*glideGradient)>3))return "Intercept · "+this.runway;
    const phase=this.guide?.leg??this.phase;
    if(phase==="exit" || phase==="clearRunway")return captions[phase].replace("E2",this.exitName);
    return this.eastbound ? eastboundCaptions[phase]??captions[phase]:captions[phase];
  }
  private get canJoinTaxi(){
    const m=this.manual;
    // Wait for the pilot's selected braking run to finish. An earlier
    // taxi calculation can briefly prefer the wrong exit at 23 kt.
    return m && !m.failed && !m.vacate.exit && !this.height && this.gear===1 && this.pitch<=.0001 && !this.bank &&
      !m.reverse && !this.controls.reversers && m.throttle<=.13;
  }
  get standOption(){
    if(this.alder && this.canJoinTaxi)return joinStand(this,this.speed);
  }
  get canTurnAround(){
    return this.alder && this.canJoinTaxi && !!this.manual?.park && !this.speed &&
      !this.manual.throttle && onStand(this);
  }
  prepare18(){
    if(!this.canTurnAround)return;
    this.push18=pushFromStand(this);
    this.manual=undefined;
    this.sequence=false;
    this.distance=this.lever=this.thrust=0;
    this.motion.slip=this.motion.lateral=0;
    this.started.fill(false);
    this.change("shutdown");
  }
  get taxiOption(){
    if(this.alder || !this.canJoinTaxi)return;
    return taxiJoin(this.u,this.v,this.yaw,this.speed,this.arrival?.route);
  }
  acceptTaxi(label:string){
    // Recheck at the tap. The aircraft may have passed the turn while
    // the menu was open. Never silently take a different exit.
    if(this.alder){
      const join=this.standOption;
      if(!join || label!==join.label)return;
      this.push18=undefined;
      this.standArrival=join;
      this.distance=join.start;
      this.manual=undefined;
      this.motion.slip=this.motion.lateral=0;
      this.change(join.phase);
      return;
    }
    const join=this.taxiOption;
    if(!join || join.label!==label)return;
    this.arrival=join;
    this.distance=join.start;
    this.guide=undefined;
    this.manual=undefined;
    this.motion.slip=this.motion.lateral=0;
    if(join.phase==="parked")this.thrust=0;
    this.change(join.phase);
  }
  get canTakeControls(){
    if(this.towing18)return false;
    return !!this.guide || this.taxiingIn || ["idle","taxi","hold","lineup","ready","roll","climb","ridge","coast","turn","final","flare","land"].includes(this.phase);
  }
  get canGoAround(){return !this.alder && canGoAround(this);}
  beginLanding(){
    // Recheck on activation. Only the route cursor changes, so the
    // pilot can take the same aircraft straight back at any point.
    const join=landingOffer(this);
    if(!join || join.reason)return false;
    const f=this.pilot!;
    f.handoff(this);
    this.selectedRunway=join.runway;
    this.distance=join.station;
    this.guide=new CircuitGuide(this,f,false);
    return true;
  }
  beginGoAround(){
    if(!this.canGoAround)return false;
    // A hand-flown approach may use the opposite end to departure.
    this.selectedRunway=this.u<=0 ? "09L":"27R";
    if(!this.manual)this.takeControls();
    this.guide=new CircuitGuide(this,this.manual!,true);
    return true;
  }
  takeControls(){
    if(!this.canTakeControls)return;
    if(this.guide){
      this.manual!.handoff(this);
      this.guide=undefined;
      return;
    }
    this.check.cancel();
    // The demonstration advances in ground metres. Retain both velocity
    // components when joining the free-flight model in moving air.
    if(this.height && (this.motion.active || this.eastbound))this.motion.release(this);
    this.enterManualFlight();
  }
  private enterManualFlight(){
    this.manual=new ManualFlight(this);
    this.standArrival=undefined;
    this.change("manual");
  }
  practice(approach=false,south=0,east=0,runway:Runway|"36"=this.alder ? "36":this.runway){
    // A runway start uses the dispatch chosen at B3. The final
    // exercise always starts at the reference landing weight.
    const load=runway==="36" ? 20000:this.fuel.block;
    Object.assign(this,new Circuit());
    if(runway==="36")this.alder=true;
    else this.selectedRunway=runway;
    if(!approach){
      this.loadFuel(load);
      this.controls.flex=this.fuel.sag;
    }
    this.bridge=0;this.tow=1;
    this.started.fill(true);
    this.gear=1;this.highLift.preset(approach ? 4:2);
    // Start five kilometres up the straight portion of the guided glide.
    if(this.alder){
      this.u=0;
      this.v=strip.start+(approach ? 5000-glideAim:-44);
      this.yaw=0;
    }else{
      this.u=courseU(approach ? bay.length-glideAim+5000:rollAt,this.eastbound);
      this.v=0;this.yaw=this.eastbound ? -quarter:quarter;
    }
    if(approach){
      this.controls.flex=1.85;
      this.speed=138*knot;
      this.pitch=.041;this.lever=.424;
      this.height=5000*glideGradient;
      // Keep 138 kt through the air while following the three-degree
      // path over the ground. Resolve the wind along and normal to it.
      const angle=Math.atan(glideGradient),wind=(this.alder ? south:this.eastbound ? -east:east)*knot;
      const along=Math.sqrt(this.speed**2-((this.alder ? east:south)*knot)**2-(wind*Math.sin(angle))**2)-wind*Math.cos(angle);
      this.climbRate=-along*Math.sin(angle);
      if(wind){
        const density=Math.exp(-this.height/9700);
        this.lever=powerFor(this,density,liftScale(this,this.speed,density),0);
      }
    }
    this.thrust=this.lever*72;
    for(const [i,core] of this.cores.entries()){
      this.n1[i]=fanTarget(i,this.thrust);
      core.steady(this.n1[i]);
      this.controls.mounts[i].steady(this.n1[i]);
    }
    this.fuel.advance(this,0);
    this.air.onEngines();
    this.change(approach ? "final":"ready");
    // The preset already specifies airspeed including the descent.
    this.motion.south=south;this.motion.east=east;
    this.enterManualFlight();
    if(approach && (this.alder ? east:south))this.manual!.lineUpFinal(this);
    this.gearState.advance(this,0,0,this.speed,this.climbRate);
    this.hydraulics.advance(this,0);
  }
  private change(next:Phase){
    this.phase=next;
    this.timer=0;
  }
  start(i:number){
    if(this.phase==="start" && this.apu.available && Number.isInteger(i) && i>=0 && i<4)this.started[i]=true;
  }
  cut(i:number){
    if(this.phase!=="parked" || !Number.isInteger(i) || i<0 || i>=4)return;
    this.started[i]=false;
    if(!this.started.some(Boolean))this.change("shutdown");
  }
  command(){
    if(this.passenger)return;
    if(this.towing18){
      if(this.phase==="clear" || this.phase==="hold")this.change("push");
      else if(this.phase==="start" && !this.sequence){this.sequence=true;this.timer=0;}
      return;
    }
    switch(this.phase){
      case "docked":this.change("bridges");break;
      case "clear":this.change("push");break;
      case "start":this.sequence=true;this.timer=0;break;
      case "idle":this.distance=courseU(this.u,this.eastbound)-tangent;this.change("taxi");break;
      case "hold":this.change("lineup");break;
      case "ready":this.change("roll");break;
      case "clearRunway":this.change("inbound");break;
      case "parked":for(let i=0;i<4;i++)this.cut(i);break;
      case "off":this.change("boarding");break;
      case "complete":Object.assign(this,new Circuit());break;
    }
  }
  private ground(limit:number,target:number,acc:number,dt:number,along=1){
    const remain=limit-this.distance;
    // Reserve braking distance after this step's travel, not before.
    // v * dt + v² / (2a) <= remain keeps the last few metres smooth.
    const step=dt*acc;
    this.speed=approach(this.speed,Math.min(target,Math.sqrt(2*acc*remain+step*step)-step),step);
    this.distance=Math.min(limit,this.distance+this.speed*dt*along);
    if(limit-this.distance<.00001){this.distance=limit;this.speed=0;}
    return this.distance===limit;
  }
  step(seconds:number,wet=0,rain=0){
    // Include intermediate stations at every playback rate.
    while(seconds>0 && !this.manual?.failed){
      this.pilot?.record(this);
      const dt=Math.min(.05,seconds);
      const pitch=this.pitch,bank=this.bank,climb=this.climbRate,speed=this.speed;
      const airspeed=this.airspeed,yaw=this.yaw,attitude=this.gearState.pitch;
      this.soundHistory.record(this);
      seconds-=dt;this.advance(dt,wet);
      this.brakes.measure(dt,speed,this.speed);
      if(!this.manual?.failed)this.gearState.advance(this,dt,wet,speed,climb);
      if(!this.manual?.failed)this.controls.advance(this,dt,pitch,bank,climb,rain);
      if(!this.manual?.failed){
        this.hydraulics.advance(this,dt);
        this.ride.advance(this,dt,airspeed,yaw,attitude);
        this.windshield.advance(this.elapsed,rain,this.height,this.airspeed*3600/1852);
        this.windshield.panes.advance(dt,this.windshield.rain,this.airspeed);
        this.wingWake.advance(this,rain,dt);
      }
    }
  }
  private advance(dt:number,wet:number){
    if(this.manual?.failed)return;
    this.elapsed+=dt;
    this.timer+=dt;
    // Take the ground supply off line for pushback and restore it when
    // docking. Practice starts on the runway with engine power established.
    const support=this.towing18 || this.phase==="bridges" || this.phase==="clear" || this.phase==="push" ||
      this.phase==="release" || this.phase==="start" || this.phase==="idle" ||
      this.taxiingIn || this.approachingStand || this.phase==="parked" || this.phase==="shutdown" || this.phase==="off";
    const supplied=this.fuel.remaining>0;
    this.apu.step(dt,support,this.cores,this.air.auxiliaryLoad,supplied);
    if(this.phase==="start" && this.sequence){
      // Stagger the inboard pair and then the outboards.
      for(const [order,i] of [1,2,0,3].entries())if(this.timer>=order*5)this.start(i);
    }
    // Keep the fans at idle while the translating sleeves move. On
    // deselection, wait for stow before accepting forward thrust.
    const open=this.controls.reversers;
    const forward=open || this.reverseSelected ? 0:this.thrust;
    const reverse=34*this.reversePower;
    for(let i=0;i<4;i++){
      const demand=this.controls.sleeve(i)?.position===1 ? reverse:forward;
      const target=this.started[i] && supplied ? fanTarget(i,demand):0;
      const before=this.n1[i];
      const n1=this.n1[i]=this.cores[i].step(dt,before,target);
      this.rotation[i]=(this.rotation[i]+fanHz((before+n1)/2)*2*pi*dt)%(2*pi);
    }
    this.fuel.advance(this,dt);
    const ground=this.phase==="docked" || this.phase==="boarding" || this.phase==="complete";
    this.air.step(dt,ground,support && this.apu.available,this.cores);
    const coast=this.phase==="land" || (this.manual?.vacate.exit && !this.height) ?
      acceleration(this,this.airspeed,1,liftScale(this,this.airspeed,1),liftCoefficient(this,this.pitch)):0;
    this.brakes.advance(this,dt,wet,coast);
    // For wind and the 09L circuit, fly the aerodynamics once clear of
    // the runway. Keep one aircraft through the turns, flare and any
    // handoff. This also covers selecting a wind while already aloft.
    if(!this.manual && (this.motion.active || this.eastbound) && this.height>2 && this.canTakeControls){
      this.takeControls();
      this.guide=new CircuitGuide(this,this.manual!,false);
    }
    if(this.manual){
      this.guide?.advance(this,this.manual,dt);
      this.manual.advance(this,dt);
      if(this.guide && this.manual.failed)this.takeControls();
      if(this.guide && !this.height && this.speed<=12){
        const taxi=this.taxiOption;
        if(taxi)this.acceptTaxi(taxi.label);
      }
      return;
    }
    const knots=this.airspeed*1.94384;
    if(this.phase==="idle" || this.phase==="taxi" || (this.towing18 && this.phase==="start"))this.highLift.select(2,knots);
    if((this.phase==="climb" && this.height>255) || this.taxiingIn)this.highLift.select(0,knots);
    if(this.phase==="coast" || this.phase==="turn" || this.phase==="final")arrivalFlaps(this,glideStation-this.distance,knots);
    this.highLift.advance(dt,knots,this.height>0,this.pitch-Math.atan2(this.climbRate,this.airspeed));
    this.check.advance(this,dt);
    const oldYaw=this.yaw,oldHeight=this.height;
    switch(this.phase){
      case "bridges":
        this.bridge=1-smooth(this.timer/8);
        if(!this.bridge)this.change("clear");
        break;
      case "push":{
        if(this.push18){
          const short=this.distance<tailHold;
          const done=this.ground(short ? tailHold:pushStop,2,.42,dt);
          Object.assign(this,this.push18(this.distance));
          if(done)this.change(short ? "hold":"release");
          break;
        }
        const done=this.ground(pushEnd,2,.42,dt);
        Object.assign(this,pushPose(this.distance,this.eastbound ? -1:1));
        if(done)this.change("release");
        break;
      }
      case "release":
        this.tow=smooth(this.timer/(this.towing18 ? tugClearTime:17));
        if(this.tow===1)this.change("start");
        break;
      case "start":
        if(this.n1.every(value=>value>=idle)){
          if(!this.towing18)this.change("idle");
          else if(this.highLift.flap===this.highLift.flapTarget && this.highLift.slat===this.highLift.slatTarget){
            this.sequence=false;
            this.enterManualFlight();
          }
        }
        break;
      case "taxi":
      case "lineup":{
        const taxi=this.phase==="taxi";
        const limit=taxi ? stopAt:lineupStation+tangent-rollAt;
        const target=this.distance<0 ? Math.min(12,Math.sqrt(4.5**2-this.distance*1.07)):4.5;
        const done=this.ground(limit,target,.56,dt);
        this.thrust=done ? 0:this.speed>5 ? 8:5;
        const d=this.distance;
        [this.u,this.v]=departurePath(d);
        this.yaw=3*quarter+Math.min(quarter,Math.max(0,d/bay.radius))
          +Math.max(0,Math.min(quarter,(d-lineupStation)/bay.radius+quarter));
        if(this.eastbound){
          this.u=bay.length-this.u;
          this.yaw=2*pi-this.yaw;
        }
        if(done)this.change(taxi ? "hold":"ready");
        break;
      }
      case "roll":
        if(this.departure.roll(this,dt)){
          this.liftoff=this.distance=west-courseU(this.u,this.eastbound);
          this.change("climb");
        }
        break;
      case "climb":case "ridge":case "coast":case "turn":case "final":case "flare":{
        const d=this.distance+=dt*this.speed;
        const left=base+final-d;
        Object.assign(this,routePose(d,this.eastbound));
        const travel=d-this.liftoff;
        this.height=guidedHeight(travel,left);
        const path=Math.atan2(this.height-oldHeight,dt*this.speed);
        const density=Math.exp(-this.height/9700);
        const q=liftScale(this,this.speed,density);
        // Differentiate the climb gradient in guidedHeight. Pitch
        // through the pull-up rather than stopping at a fixed attitude.
        const t=clamp(travel/pullUp);
        const normal=this.speed**2*Math.cos(path)*gradient*6*t*(1-t)/pullUp;
        const trim=path+trimIncidence(this,q,path,normal);
        this.pitch=approach(this.pitch,trim,dt*.036);
        const landing=glideStation-d<gearRun;
        if(this.height>16 && !landing)this.gear=Math.max(0,this.gear-dt/13);
        if(landing)this.gear=Math.min(1,this.gear+dt/13);
        const rate=.51+(this.departure.lastAcceleration-.51)*(1-smooth(travel/165));
        if(left<flareRun){
          const net=acceleration(this,this.speed,1,q,liftCoefficient(this,this.pitch-path))-9.80665*Math.sin(path);
          this.speed+=net*dt*smooth((flareRun-left)/160);
        }else{
          const target=left<14500 ? (landing ? 72:83)*this.fuel.speedScale:100.5;
          this.speed=approach(this.speed,target,dt*rate);
        }
        // Match approach thrust to the live drag of the landing
        // configuration before a pilot takes over on short final.
        this.thrust=left<flareRun ? 0:landing ? 72*powerFor(this,density,q,0):
          d<0 ? 61:left<19000 ? 18:38;
        if(d>=0 && this.phase==="climb")this.change("ridge");
        if(d>=arc && this.phase==="ridge")this.change("coast");
        if(d>=downwind && this.phase==="coast")this.change("turn");
        if(d>=base && this.phase==="turn")this.change("final");
        if(left<flareRun && this.phase==="final")this.change("flare");
        if(left<=0)this.change("land");
        break;
      }
      case "land":{
        this.pitch=Math.max(0,this.pitch-dt*.028*smooth(this.timer/.48));
        const v=this.speed;
        this.speed=Math.max(0,v+dt*(coast-this.brakes.decel));
        this.u-=(v+this.speed)*dt*.5;
        if(this.u<=exitStart){
          this.distance=exitStart-this.u;
          this.change("exit");
        }
        break;
      }
      case "exit":case "inbound":case "parking":{
        this.pitch=approach(this.pitch,0,dt*.028);
        if(this.standArrival){
          const speed=this.distance<0 ? Math.min(10,Math.sqrt(4.5**2-.9*this.distance)):
            this.toStop<26 ? 1.65:4.5;
          const done=this.ground(standStop,speed,.48,dt);
          const pose=this.taxiPose();
          this.u=pose.u;this.v=pose.v;
          this.yaw=pose.yaw+2*pi*Math.round((oldYaw-pose.yaw)/(2*pi));
          this.thrust=done ? 0:this.speed>5 ? 7:4;
          if(done){
            this.lever=0;
            this.enterManualFlight();
            this.manual!.park=true;
          }else if(this.distance>=standArc && this.phase!=="parking")this.change("parking");
          break;
        }
        const leaving=this.phase==="exit";
        const toBend=this.toStop-pushEnd;
        const joining=leaving && this.distance<0;
        const limit=joining ? Math.min(12,Math.sqrt(4.6**2-.88*this.distance)):
          leaving ? 4.6:this.distance<onParallel ? 4.5:
          toBend>0 ? Math.min(10,Math.sqrt(3.6**2+.81*toBend)):this.toStop<28 ? 1.65:3.6;
        const along=this.arrival && this.distance<this.arrival.end ? Math.cos(this.yaw-this.arrival.heading):1;
        const done=this.ground(leaving ? clearAt:this.stop,limit,.48,dt,along);
        const pose=this.taxiPose();
        this.u=pose.u;this.v=pose.v;
        // Stay on the same revolution as the pilot, including after 360° turns.
        this.yaw=pose.yaw+2*pi*Math.round((oldYaw-pose.yaw)/(2*pi));
        this.thrust=done ? 0:this.speed>5 ? 7:4;
        if(done)this.change(leaving ? "clearRunway":"parked");
        else if(toBend<0 && this.phase==="inbound")this.change("parking");
        break;
      }
      case "shutdown":
        if(this.n1.every(n=>n===0)){
          // The W1 service action explicitly selects the light dispatch.
          // Compress the fuel exchange, keeping brake heat and flight time.
          if(this.towing18){
            this.fuel.block=20000;
            this.fuel.used=0;
          }
          this.change("off");
        }
        break;
      case "off":
        if(this.towing18){
          this.tow=1-smooth(this.timer/hookTime);
          if(!this.tow && this.apu.available)this.change("clear");
        }
        break;
      case "boarding":
        this.bridge=smooth(this.timer/8);
        if(this.bridge===1)this.change("complete");
        break;
    }
    if(dt>1e-7)this.climbRate=(this.height-oldHeight)/dt;
    this.lever=approach(this.lever,this.thrust/72,dt*1.55);
    const steering=this.speed>0 && this.height===0 ?
      Math.atan((this.yaw-oldYaw)*(pivot-noseGear)/(dt*this.speed)*(this.phase==="push" ? -1:1)):0;
    this.steering=approach(this.steering,steering,dt*.59);
  }
}
