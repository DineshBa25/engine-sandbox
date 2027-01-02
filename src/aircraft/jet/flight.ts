import {dimmerDefaults,type Levels} from "./dimmers";
import {advanceCart} from "./galleyCart";
import {standbySettings} from "./standby";
import type {WiperSelection} from "./windshield";
import {flightDirectors,sampleCommands} from "./commandBars";
import type {RangeNM} from "./ranges";
import {wheelState} from "./controlWheel";
import {flightStop,spoilerForces,speedBrakeCaution,landingSpeedBrake,type SpeedBrakeMode} from "./spoilerMix";
import type {Selection} from "./lightSwitches";
import {aimPoint,distanceToThreshold,establishedManually,slope} from "./ils";
import {atBay,bay} from "../gannet";
import {strip,knots,feet,rudderCommand,windVelocityZ,runwayTrack} from "../flight";
import {clamp,rad,follow,atmosphere,turbofan,spool,spin,engineOffset,type Turbofan} from "./engines";
import {circuitSpeed,director,flareHeight,flarePull,type Leg} from "./guidance";
import {mainStation,noseStation,maxCurvature,wheelSurface,taxiSteering,wheelbase} from "./taxi";
import {advanceTug,standZ,towing,tugAtStand} from "./pushback";
import {jetStand} from "../taxiways";
import {spinWheels,wheelSpin} from "./wheelSpin";
import {leadingRate} from "./highLift";

export const area=124.6,emptyLoaded=51500,gravity=9.80665;
export const dispatchFuel=6450; // kg
export const detents=[0,1,2,5,10,15,25,30,40];
export const limits=[340,250,250,250,210,200,190,175,162];
export const vRotate=131,vRef=137;
// Angle of attack in radians at neutral trim and elevator.
export const neutralAlpha=.082;
export const rudderSlip=.123; // radians at full rudder
const gearLimit=270;
// Simulation assumptions. Full wheel braking uses 94% of the available
// tire force along the runway, leaving some authority for steering.
const tireFriction=.45, brakeFriction=.423;
// Estimated yaw radius of gyration (metres) and response time on the gear (seconds).
const yawRadius=10.6, groundYawTime=.105;
export type Start="hangar"|"stand"|"runway"|"departure"|"city"|"final"|"gannet"|"b2";
export type Controls={roll:number;pitch:number;yaw:number;rudderHeld:boolean;throttle:number;brakes:number;flareAssist:boolean};
export const sticks=():Controls=>({roll:0,pitch:0,yaw:0,rudderHeld:false,throttle:0,brakes:0,flareAssist:false});

// Leading-edge travel has three stops. The inboard flaps stop at 1.
// Outboard slats travel farther to open the slot beyond flaps 5.
export function leadingTarget(trailing:number):number{
  return trailing>5 ? 2:trailing>0 ? 1:0;
}

// First bending mode in simulation time. Natural frequency, damping
// and the redistribution of lift during roll are simulator estimates.
// Tick at the flight integrator cadence so camera changes and 4x cruise
// cannot introduce extra oscillations.
function wingState(flying:boolean){return {bend:flying ? 1:0,rate:0};}
function respond(wing:ReturnType<typeof wingState>,load:number,dt:number){
  const omega=2*Math.PI*1.65;
  wing.rate+=(omega*omega*(clamp(load,-.36,1.65)-wing.bend)-2*.53*omega*wing.rate)*dt;
  wing.bend+=wing.rate*dt;
  if(Math.abs(wing.rate)+Math.abs(wing.bend)<1e-6)wing.rate=wing.bend=0;
}

export function jetFlight(start:Start="hangar",previous?:{start:Start;engines:readonly Turbofan[];fd?:ReturnType<typeof flightDirectors>;standby?:ReturnType<typeof standbySettings>;dimmers?:Levels}){
  const b2=start==="b2",stand=b2 || start==="stand",final=start==="final",air=start==="city" || final;
  const speed=final ? vRef/knots:air ? 99:0;
  const height=final ? 139:air ? 480:0;
  const angle=final ? -slope:0;
  // Trim the practice preset for an immediate handoff at dispatch
  // weight. Neither taking control nor flying a circuit resets trim.
  const trim=final ? -.3:start==="city" ? 1.33:0;
  const pitch=final ? angle+neutralAlpha+trim*rad:air ? .106:0;
  const finalX=strip.start+height/Math.tan(slope)-aimPoint(false);
  const throttle=stand ? 0:final ? .337:air ? .3:start==="runway" ? 0:start==="hangar" ? .31:1;
  // A manual departure keeps the hangar switches. Leave the inspection
  // power setting behind so the jet always arrives on the runway at idle.
  const preflight=start==="runway" && previous?.start==="hangar" ? previous:undefined;
  const switches=preflight?.engines;
  const flaps=final ? 30:stand || air || start==="hangar" ? 0:5;
  const engines=[turbofan(throttle,stand ? false:switches?.[0]?.enabled),turbofan(throttle,stand ? false:switches?.[1]?.enabled)];
  return {
    wheels:[wheelState(),wheelState()],
    standby:{...(preflight?.standby??standbySettings()),until:0},
    dimmers:{...(previous?.start==="hangar" ? previous.dimmers??dimmerDefaults:dimmerDefaults)},
    lights:{} as Selection,wipers:{} as WiperSelection,flightPathVector:false,fd:flightDirectors(preflight?.fd?.on),mapRanges:[] as [RangeNM?,RangeNM?],
    leftWing:wingState(air),rightWing:wingState(air),
    referenceKnots:final ? vRef:circuitSpeed*knots,
    start,reading:0,cart:{out:false,progress:0},gannet:start==="gannet",returning:b2,tug:stand ? tugAtStand(b2):undefined,engines,throttle,gearDown:start!=="city",gear:start==="city"?0:1,
    flaps,flapAngle:flaps,leading:leadingTarget(flaps),
    spoiler:false,spoilers:0,speedBrakeMode:"manual" as SpeedBrakeMode,
    reverse:false,brake:stand || start==="hangar" || start==="runway",
    pedal:0,trim,aileron:0,elevator:0,rudder:0,steer:0,compression:0,
    speed,ias:speed*knots,mach:speed/340,climb:speed*Math.sin(angle),height,
    x:b2 ? bay.x+bay.stop+noseStation:stand ? jetStand.x:final ? finalX:air ? -1730:strip.start-30,
    z:b2 ? bay.z-bay.gate:stand ? standZ:start==="city" ? -895:0,
    heading:b2 ? Math.PI:stand ? Math.PI/2:start==="city" ? Math.PI:0,pitch,bank:0,slip:0,windZ:0,
    recoveryWind:false,missed:false,
    pitchRate:0,rollRate:0,yawRate:0,alpha:pitch-angle,load:1,fuel:dispatchFuel,
    groundRoll:0,groundYaw:0,noseRoll:0,grass:0,stopway:false,mainSpin:wheelSpin(),noseSpin:wheelSpin(),
    elapsed:0,lampTime:0,airborneTime:0,landingTime:-20,touchdown:0,flareActive:false,stalled:false,warning:false,
    auto:start==="departure" || start==="gannet" || final,leg:(final ? "Final":air ? "City":"Departure") as Leg,
    failed:"",turnBias:0,phase:0,overspeed:false,
  };
}
export type Jet=ReturnType<typeof jetFlight>;

export type Flyover = {x:number; z:number; heading:number};

/** Start on the inbound heading, about six seconds before the landmark.
 * The ridge route needs additional clearance above runway elevation. */
export function jetFlyover(target:Flyover) {
  const s=jetFlight("city");
  s.fd.flyover=true;
  s.heading=target.heading;
  s.x=target.x+595*Math.cos(s.heading);
  s.z=target.z+595*Math.sin(s.heading);
  if (target.z>2100) s.height=760;
  return s;
}

/** Surface unsafe gear selection during a low descent. Height in the
 * flight model is metres above the runway, climb is metres per second. */
export function jetAlert(s:Jet) {
  if (s.failed) return s.failed;
  if (towing(s)) return;
  if (s.stalled) return "Stall";
  if (s.warning) return "High angle of attack";
  if (s.overspeed) return "Overspeed";
  if (s.height>0 && s.height*feet<=500 && s.climb<-.5) {
    // Do not recommend extension above the simulated gear speed limit.
    if (!s.gearDown) return s.ias>gearLimit ? "Gear up" : "Lower gear";
    if (s.gear<1) return "Gear lowering";
  }
  // At the typical descent rate, 50 ft alone leaves too little time to
  // recover from a missed centerline. A normal approach can still be short
  // of the threshold at 100 ft, so only check that end nearer the flare.
  if (!s.auto && s.throttle<.75 && s.height*feet<=100 && descendingFinal(s) &&
      (!aligned(s) || (s.height*feet<=50 && distanceToThreshold(s)>100)) &&
      s.fuel>0 && s.engines.some(e=>e.enabled && e.lit)) return "Go around";
  if(speedBrakeCaution(s))return "Stow speed brakes";
  // Parked pilots already have the start prompt and live spool readings.
  // Once rolling, report lost power before offering a rotation target.
  if (s.auto || s.start==="hangar" || (!s.height && s.brake && s.speed<=.5)) return;
  if (s.fuel<=0) return "No fuel";
  const [left,right]=s.engines;
  if (!left.enabled && !right.enabled) return "Engines off";
  if (!left.enabled) return "Left engine off";
  if (!right.enabled) return "Right engine off";
  if (!left.lit || !right.lit || left.n1<19 || right.n1<19) return "Starting engines";
}

// Guard both the visible control and the actual command. A touch may
// finish after the aircraft has descended through the acceptance height.
export function canGoAround(s:Jet) {
  // A hand-flown final can have idle engines, a nose-down trim setting
  // and residual elevator deflection. Reserve more height for recovery.
  const minimum=s.auto ? 75:200;
  return !s.failed && s.start!=="hangar" && s.leg!=="Go-around" && s.landingTime<0 &&
    s.height*feet>=minimum && s.height*feet<=600 && s.climb<=0 && s.climb>=-5.5 &&
    distanceToThreshold(s)>=-120 && distanceToThreshold(s)<=4000 &&
    Math.abs(atBay(s) ? s.x-bay.x:s.z)<=40 &&
    (atBay(s) ? Math.sin(s.heading):Math.cos(s.heading))>=Math.cos(6*rad) && Math.abs(s.bank)<=15*rad && Math.abs(s.pitchRate)<.08 &&
    s.pitch>=-2*rad && s.pitch<=10*rad && s.ias>=128 && s.ias<=155 &&
    s.flapAngle>=25 && !s.warning && !s.stalled &&
    !s.spoiler && s.spoilers<.02 && s.fuel>300 && s.engines.every(e=>e.lit && e.enabled && e.n1>=20);
}

export function beginGoAround(s:Jet) {
  if(!canGoAround(s))return false;
  // The second final has a heading near 360 degrees. Keep the same
  // bearing, but let the outbound tracking loop steer toward zero.
  s.heading=Math.atan2(Math.sin(s.heading),Math.cos(s.heading));
  // Keep the air mass on a missed approach from hand flight. A guided
  // departure or a guided Final preset still starts in calm air.
  s.recoveryWind=s.windZ!==0;
  s.auto=true;
  s.gannet=atBay(s);s.returning=false;
  s.leg="Go-around";s.missed=true;
  // A manual input can disconnect guidance before its first physics step.
  // Discard the inbound commands even if that happens in the same frame.
  s.fd.leg=undefined;
  s.fd.next=0;
  s.fd.flyover=false;
  s.speedBrakeMode="manual";
  s.referenceKnots=circuitSpeed*knots;
  s.flareActive=false;
  s.throttle=1;
  s.flaps=15;
  s.brake=false;
  return true;
}

function descendingFinal(s:Jet) {
  return s.height>0 && (s.leg==="Final" || s.leg==="Flare") && s.climb<0 && s.landingTime<0;
}

// Apply the same track and runway limits to the pilot cue and the optional
// pitch assist. Keep both main wheels on the strip and 800 m for rollout.
function aligned(s:Jet) {
  const horizontal=Math.sqrt(Math.max(0,s.speed*s.speed-s.climb*s.climb));
  if(atBay(s))return Math.abs(s.x-bay.x)<bay.width/2-3.6 && s.z>bay.z-bay.length+800 &&
    Math.abs(runwayTrack(s,horizontal)-Math.PI/2)<5*rad;
  return Math.abs(s.z)<strip.halfWidth-3.6 && s.x>strip.end+800 &&
    Math.abs(runwayTrack(s,horizontal))<5*rad;
}

function inFlare(s:Jet) {
  return descendingFinal(s) && s.height<flareHeight && s.gearDown && s.gear===1 && aligned(s) && distanceToThreshold(s)<=100;
}

function canAssist(s:Jet,c:Controls) {
  return c.flareAssist && !s.auto && s.throttle<=.05 && c.throttle<=0 && !c.pitch && !c.roll &&
    !s.spoiler && s.spoilers<.02 && s.flapAngle>=25 && s.ias>=120 && s.ias<=155 &&
    !s.stalled && !s.warning && !s.overspeed && Math.abs(s.bank)<5*rad && inFlare(s);
}

/** Offer the same flare point on an established manual or guided approach
 * then show the measured sink rate for six simulator seconds. */
export function jetLandingCue(s:Jet) {
  if (s.auto || s.failed || s.throttle>=.75) return;
  if (!s.height) {
    if (s.landingTime>=0 && s.elapsed-s.landingTime<6) return Math.round(s.touchdown)+" fpm";
    return;
  }
  if (inFlare(s)) return s.flareActive ? "Flare assist":"Idle · Flare";
}

// An aborted departure has no touchdown time. Offer the same controls
// when the thrust lever returns near idle above taxi speed. Leave any
// deployed device accessible all the way to the separate Park and Stow row.
export function showRolloutControls(s:Jet) {
  if (s.height>0 || s.ias<3) return false;
  return s.spoiler || s.reverse || (s.landingTime>=0 && s.throttle<.75) ||
    (s.ias>20 && s.throttle<=.1);
}

/** A parked start uses the existing starter, fuel and spool dynamics.
 * The independent switches remain available in flight control settings. */
export function enginePrompt(s:Jet) {
  if(towing(s) || s.start==="hangar" || s.auto || s.failed || s.height>0 || s.speed>.5)return;
  if(!s.fuel)return {text:"No fuel"};
  const [left,right]=s.engines;
  if(!left.enabled || !right.enabled) {
    if(!s.brake)return {text:"Set Park"};
    if(s.reverse)return {text:"Exit reverse"};
    if(s.throttle>0)return {text:"Idle thrust"};
    return {text:left.enabled ? "Start right":right.enabled ? "Start left":"Start engines",start:true};
  }
  if(!left.lit || !right.lit)return {text:"Starting", spool:"n2" as const};
  if(left.n1<19 || right.n1<19)return {text:"Starting", spool:"n1" as const};
}

export function startParkedEngines(s:Jet) {
  if(!enginePrompt(s)?.start)return;
  for(const engine of s.engines)engine.enabled=true;
}

// Slats increase critical incidence; Fowler flaps add camber and drag.
// Smooth changes at the detents keep pitch response continuous in transit.
export function camber(flap:number){
  return .272+.336*clamp(flap/5)+.508*clamp((flap-5)/25)+.135*clamp((flap-30)/10);
}
export function polar(alpha:number,flap:number,gear:number,spoilers:number,height:number,beta=0,mach=0){
  const critical=(14.7+3.1*clamp(flap/5)-2.68*clamp((flap-10)/30))*rad;
  const a=clamp(alpha,-.245,critical);
  const breakaway=clamp(Math.abs(alpha-a)/.188);
  const unspoiled=(camber(flap)+a*5.08)*(1-.63*breakaway**1.24);
  const cl=unspoiled*(1-.72*spoilers);
  const ground=1-.39*Math.exp(-height/4);
  // Model the disturbed wake in flight. Without this term the fall in
  // induced drag at high flap settings can outweigh the drag of the blade.
  const wake=.041*(unspoiled*unspoiled-cl*cl)*clamp(height/8);
  const cd=.022+.017*gear+.00078*flap+.000054*flap**2+.077*spoilers+wake+
    .041*cl*cl*ground+.56*beta*beta+.395*breakaway+1.22*Math.max(mach-.754,0)**2;
  return {cl,cd,critical,unspoiled};
}

// Share the actuator with the pitch director. Looking ahead must never
// advance a second clock or move the surface ahead of the display.
export function flapAfter(s:Jet,seconds:number){
  return s.flapAngle+clamp(s.flaps-s.flapAngle,-seconds*1.92,seconds*1.78);
}

function step(s:Jet,c:Controls,dt:number,grip:number,rate:number,windEastKt:number){
  const ground=s.height<=0;
  const atm=atmosphere(s.height);
  s.elapsed+=dt;
  if(!ground)s.airborneTime+=dt;
  const mass=emptyLoaded+s.fuel;
  if(s.auto && (c.pitch || c.roll || c.yaw || c.brakes || c.throttle))s.auto=false;
  if(!s.auto || (ground && s.speed<.08))s.recoveryWind=false;
  const wind=windEastKt && (!s.auto || s.recoveryWind) ? -windEastKt/knots:0;
  // Introduce the practice wind progressively on liftoff, but retain
  // the full drift through flare. The director needs it this step.
  s.windZ=ground ? 0:wind;
  if(s.windZ && s.climb>0 && !s.recoveryWind && s.landingTime<0)
    s.windZ=windVelocityZ(windEastKt,s.height);
  // Wheel speed and airspeed separate at contact. Carry the wind in
  // dynamic pressure until taxi speed so a tailwind cannot add lift.
  let airspeed=s.speed;
  if(ground && s.landingTime>=0 && wind){
    const w=wind*clamp((s.speed*knots-5)/15),path=s.heading-s.slip;
    airspeed=Math.hypot(s.speed*Math.cos(path),s.speed*Math.sin(path)+w);
  }
  const q=.5*atm.rho*airspeed*airspeed*area;
  const gamma=Math.asin(clamp(s.climb/Math.max(1,s.speed),-.995,.995));
  s.alpha=s.pitch-gamma;
  s.ias=airspeed*knots*Math.sqrt(atm.sigma);
  s.mach=airspeed/atm.sound;
  const guidance=s.auto ? director(s,q,mass,dt):undefined;
  sampleCommands(s,guidance,q,mass);
  const tow=towing(s);
  const reverse=!tow && s.reverse && ground && s.gear>.96 && s.start!=="hangar";
  if(reverse || tow)s.throttle=0;
  else if(!guidance)s.throttle=clamp(s.throttle+dt*c.throttle*.312);
  s.rudder=follow(s.rudder,guidance?.rudder??rudderCommand(c.yaw,c.rudderHeld,c.roll,ground),.21,dt);
  s.aileron=follow(s.aileron,guidance?.stick??c.roll,.158,dt);
  if(establishedManually(s))s.leg="Final";
  s.flareActive=canAssist(s,c);
  const pull=s.flareActive ? flarePull(s,q,mass,gamma) : guidance?.pull??c.pitch;
  s.elevator=follow(s.elevator,pull,.209,dt);
  s.pedal=follow(s.pedal,s.brake ? 1:guidance?.brakes ?? clamp(c.brakes),.24,dt);
  // The hangar can cycle the gear on jacks. Weight on wheels still
  // prevents retraction on the apron, runway and after touchdown.
  const weightOnWheels=ground && s.start!=="hangar";
  s.gear=clamp(s.gear+(s.gearDown || weightOnWheels ? .135:-.14)*dt);
  s.flapAngle=flapAfter(s,dt);
  // Use simulated seconds, including accelerated flights and reversals.
  // This is visual actuator timing. The polar already includes slat lift.
  const leading=leadingTarget(s.flapAngle);
  s.leading+=clamp(leading-s.leading,-dt*leadingRate,dt*leadingRate);
  s.spoilers=follow(s.spoilers,s.spoiler ? ground ? 1:flightStop:0,.374,dt);
  let thrust=0;
  for(const e of s.engines){
    spool(e,s.throttle,s.fuel,reverse,atm,s.mach,dt);
    thrust+=e.thrust;
    s.fuel=Math.max(0,s.fuel-e.flow*dt/3600);
    spin(e,dt*rate);
  }
  // Tracer travel is deliberately slower than the gas velocity. The
  // rotor strobe must not turn a single visible pass into a 100 s wait.
  const traceRate=rate===0 ? 0:rate<1 ? .24:1;
  s.phase=(s.phase+dt*traceRate*(.38+s.engines[0].n1*.019))%1;
  if(s.start==="hangar")return;
  if(tow && s.tug){
    advanceTug(s,s.tug,dt,c.brakes>.1);
    return;
  }
  const panels=spoilerForces(s);
  const {cl,cd,critical,unspoiled}=polar(s.alpha,s.flapAngle,s.gear,panels.mean,s.height,s.slip,s.mach);
  const lift=q*cl+thrust*Math.sin(s.alpha);
  const normal=lift*Math.cos(s.bank);
  const supported=ground ? clamp(1-normal/(mass*gravity)):0;
  s.load=lift/(mass*gravity)+supported;
  // The struts support the airframe on the ground. Only the aerodynamic
  // part of the load bends the wings, including during the takeoff roll.
  const scale=q/((emptyLoaded+dispatchFuel)*gravity);
  const bending=scale*cl;
  const split=.078*s.aileron*clamp((s.ias/vRef)**2)+scale*unspoiled*.72*panels.imbalance;
  respond(s.leftWing,bending+split,dt);
  respond(s.rightWing,bending-split,dt);
  s.stalled=!ground && s.alpha>critical;
  s.warning=!ground && s.alpha>critical-.051;
  const notch=detents.findIndex(a=>a>=s.flapAngle-.01);
  s.overspeed=s.mach>.82 || s.ias>limits[notch] || (s.gear>.01 && s.ias>gearLimit);
  const authority=clamp((s.ias-34)/101,.08,1);
  const thrustDifference=s.engines[0].thrust-s.engines[1].thrust;
  // Aerodynamic pitch stiffness about a trimmable incidence. On the
  // runway the nose gear carries the pitching moment until rotation.
  const target=s.trim*rad+neutralAlpha+s.elevator*.219;
  const restoring=(target-s.alpha)*1.006-.334*clamp((s.alpha-critical)/.135);
  let moment=restoring*authority-s.pitchRate*1.79;
  if(ground)moment=moment*clamp((s.ias-81)/52)-
    (1-clamp((s.ias-91)/43))*(s.pitch*2.3+.26)-.101*supported-.126*s.spoilers-.065*clamp(1-s.elevator*5);
  s.pitchRate=clamp(s.pitchRate+moment*dt,-.29,ground ? .071:.26);
  s.pitch=clamp(s.pitch+s.pitchRate*dt,ground ? 0:-1.27,1.25);
  if(ground && s.pitch===0)s.pitchRate=0;
  if(ground && s.pitch>.189)s.failed="Tail strike";
  if(!ground){
    const rollCommand=(panels.roll+.236*s.slip)*authority*(s.stalled ? .39:1);
    s.rollRate=follow(s.rollRate,rollCommand,.462,dt);
    s.bank=clamp(s.bank+s.rollRate*dt,-1.48,1.48);
  }else{
    s.bank=follow(s.bank,0,.18,dt);
    s.rollRate=0;
  }
  const prevSlip=s.slip;
  s.slip=follow(s.slip,ground ? 0:s.rudder*rudderSlip+thrustDifference/116000*.098,.465,dt);
  // Left thrust turns the nose right. With yaw damping, a constant moment
  // adds (moment / inertia) * response time to the steady turn rate.
  // Blend out before stopping so the parked jet cannot pivot on its tires.
  const engineYaw=thrustDifference*engineOffset/(mass*yawRadius*yawRadius)*groundYawTime*clamp(s.speed/3);
  const turn=ground ? s.speed*Math.tan(s.steer)/wheelbase+engineYaw:
    (lift*Math.sin(s.bank)+q*.735*s.slip)/(mass*Math.max(20,s.speed*Math.cos(gamma)));
  s.steer=follow(s.steer,ground ? guidance?.steering ?? taxiSteering(s.rudder,s.speed):0,.24,dt);
  s.yawRate=follow(s.yawRate,turn,ground ? groundYawTime:.234,dt);
  const braking=s.pedal*brakeFriction;
  // Estimated soft-field rolling resistance and grip. Saturated turf
  // drags more, but the tires can transmit less brake and cornering force.
  const grass=ground ? s.grass:0;
  const rolling=.014+grass*(.032+.035*(1-grip));
  grip*=1-.36*grass;
  if(ground){
    // The tire force circle shrinks as the wings unload the wheels.
    // Rolling resistance and reverse thrust are independent of braking.
    const lateral=gravity*supported*grip*Math.sqrt(tireFriction**2-braking**2);
    const limit=Math.min(s.speed*maxCurvature,lateral/Math.max(1,s.speed));
    s.yawRate=clamp(s.yawRate,-limit,limit);
  }
  const previousHeading=s.heading;
  // Tire slip decays on the ground without yawing the nose back into
  // the airborne crab. Only wheel steering and engine yaw turn it.
  s.heading+=s.yawRate*dt+(ground ? 0:s.slip-prevSlip);
  const resistance=gravity*supported*(rolling+braking*grip);
  const accel=(thrust*Math.cos(s.alpha)-q*cd)/mass-gravity*Math.sin(gamma)-resistance;
  const old=s.speed;
  // Hold a parked jet at idle while residual takeoff thrust spools down
  // after a tow. Rolling brakes still use the surface friction limit.
  const parked=ground && !old && s.brake && !s.throttle;
  s.speed=parked ? 0:Math.max(0,s.speed+accel*dt);
  if(ground){
    const roll=(old+s.speed)*.5*dt,yaw=s.yawRate*dt;
    s.groundRoll+=roll;
    s.groundYaw+=yaw;
    const nose=Math.hypot(roll,wheelbase*yaw);
    s.noseRoll+=nose;
    spinWheels(s,dt,true,grip,roll,nose);
    if(!s.speed)s.yawRate=0;
  }else spinWheels(s,dt,false,grip,0,0);
  // Resolve lift perpendicular to the velocity, not the nose. This lets a
  // pull-up trade speed for height, and a bank cost altitude without back pressure.
  const angle=gamma+dt*(normal/mass-gravity*Math.cos(gamma))/Math.max(16,s.speed);
  s.climb=s.speed*Math.sin(clamp(angle,-1.46,1.46));
  s.height=Math.max(0,s.height+s.climb*dt);
  // Drop the ground-only command on wheel separation. The engine doors
  // stow at their normal rate, and the pilot regains the thrust lever.
  s.reverse=reverse && s.height===0;
  if(s.height===0){
    s.flareActive=false;
    if(!ground){
      s.touchdown=-s.climb*196.85;
      s.landingTime=s.elapsed;
      if(s.gear<.98)s.failed="Gear up landing";
      else if(s.touchdown>1010 || Math.abs(s.bank)>.213)s.failed="Hard landing";
      else if(s.pitch<-.02)s.failed="Nose gear impact";
    }
    s.climb=0;
  }
  s.compression=s.height===0 ? .157*clamp(s.touchdown/540)*Math.exp(-4*(s.elapsed-s.landingTime)):0;
  const distance=dt*Math.sqrt(Math.max(0,s.speed*s.speed-s.climb*s.climb));
  // On pavement the rear axle follows the tangent of the turn. Rotate
  // the model origin about that axle so the main tires don't slide sideways.
  const bearing=s.heading-s.slip-(ground ? .5*s.yawRate*dt:0);
  s.x-=Math.cos(bearing)*distance;
  s.z-=Math.sin(bearing)*distance;
  if(ground && s.heading!==previousHeading){
    s.x+=mainStation*(Math.cos(previousHeading)-Math.cos(s.heading));
    s.z+=mainStation*(Math.sin(previousHeading)-Math.sin(s.heading));
  }
  s.z+=s.windZ*dt;
  if(!ground && !s.height && s.windZ){
    // Preserve the velocity over the runway at wheel contact. Project
    // it into the aircraft axes to avoid a discontinuity at heading 360.
    const forward=s.speed*Math.cos(s.slip)-s.windZ*Math.sin(s.heading);
    const lateral=s.speed*Math.sin(s.slip)+s.windZ*Math.cos(s.heading);
    s.speed=Math.hypot(forward,lateral);
    s.slip=Math.atan2(lateral,forward);
    s.windZ=0;
  }
  wheelSurface(s);
  landingSpeedBrake(s);
}

export function advanceJet(s:Jet,c:Controls,delta:number,grip=1,rate=1,windEastKt=0,realTime=delta){
  if(!s.failed && s.start!=="hangar")s.lampTime+=realTime;
  while(delta>0 && !s.failed){
    const dt=Math.min(delta,1/120);
    advanceCart(s,dt);
    step(s,c,dt,grip,rate,windEastKt);
    delta-=dt;
  }
}
