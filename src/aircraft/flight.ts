export type View = "exterior" | "side" | "engine" | "chase" | "cockpit" | "nose";
export type Control = "left" | "right" | "up" | "down" | "more" | "less" | "yawLeft" | "yawRight" | "fine" | "brakes";
export const knots = 1.94384;
export const feet = 3.28084;
export const degrees = 180 / Math.PI;
// Keep the 36 threshold and glide path fixed. The reciprocal threshold
// leaves 70 m to Depot Road. A paved shoulder is outside each white edge.
export const strip = { start: 60, end: -1680, halfWidth: 30, shoulder: 7.5 };
export const pavedHalfWidth=strip.halfWidth+strip.shoulder;
// The chevrons support an overrun. They do not move either threshold.
export const stopway={north:strip.end-48,south:strip.start+60};
export function onRunwaySurface(x:number,z:number,margin=0){
  return Math.abs(z)<=strip.halfWidth-margin && x>=stopway.north+margin && x<=stopway.south-margin;
}
export function onStopway(x:number,z:number){
  return (x<strip.end || x>strip.start) && onRunwaySurface(x,z);
}

export function overRunway({x,z}:Pick<Flight,"x"|"z">) {
  return Math.abs(z)<strip.halfWidth && x>strip.end && x<strip.start;
}

/** North is −X on runway 36, east is −Z. A steady air mass changes
 * ground track without changing airspeed. Blend out over the last 3 m
 * as a simple transition to wheel steering. */
export function windVelocityZ(eastKt:number,height:number) {
  return -eastKt/knots*Math.min(1,height/3);
}

// Positive track is east of north. Resolve the same velocity as the
// position integrator so landing cues also account for sideslip and drift.
export function runwayTrack(s:Pick<Flight,"heading"|"slip"|"windZ">,horizontal:number) {
  const bearing=s.heading-s.slip;
  return Math.atan2(Math.sin(bearing)*horizontal-s.windZ,Math.cos(bearing)*horizontal);
}

export const released = {stickX:0, stickY:0, yawInput:0, rudderHeld:false, brakeInput:0};

/** On the ground a held, centered pedal explicitly requests straight wheels. */
export function rudderCommand(yaw:number, held:boolean, roll:number, ground:boolean) {
  return ground && !held && yaw === 0 ? roll : yaw;
}
export function newFlight() {
  return {
    runway: false, autoClimb: false, landingPractice:false, ignition: false, brake: true, throttle: 0, mixture: 100,
    flaps: 0, flapAngle: 0, trim: 0, rpm: 0, power: 0, groundRoll: 0,
    // Park the blade clear of the pilot's forward view. Shutdown keeps the actual crank phase.
    propAngle: Math.PI / 2,
    fuel: 53, flow: 0, flowPhase: 0, elapsed: 0, touchdown: 0, landingTime: -10, landedOffRunway: false,
    x: 0, z: 0, windZ: 0, height: 0, speed: 0, climb: 0, pitch: 0, bank: 0, heading: 0,
    elevator: 0, aileron: 0, rudder: 0, stalled: false, ias: 0, alpha: 0,
    ...released, pitchRate:0, rollRate:0, yawRate:0, slip:0,
    keyRoll:0, keyPitch:0, keyYaw:0, keyBrake:0, pedal:0, noseWheel:0, stallWarning:false, load:1,
  };
}

export type Flight = ReturnType<typeof newFlight>;

export const mixtureCutoff = 5;

// A stopped engine can still need Park. Keep the full-width starter when
// already parked and leave the brake out of airborne restarts.
export function showParkingBrake(s:Pick<Flight,"height"|"ias"|"brake"|"ignition">) {
  return !s.height && s.ias<3 && (s.ignition || !s.brake);
}

// Moving the mixture out of cutoff and cranking are separate pilot actions.
export function engineAction({ignition, fuel, mixture}: Pick<Flight,"ignition"|"fuel"|"mixture">) {
  if (ignition) return {label:"Stop engine", change:{ignition:false}};
  if (!fuel) return {label:"Empty tank", change:undefined};
  if (mixture <= mixtureCutoff) return {label:"Set full rich", change:{mixture:100}};
  return {label:"Start engine", change:{ignition:true}};
}

export function depart() {
  return { ...newFlight(), propAngle: 0, runway: true, autoClimb: true, ignition: true, throttle: 100, brake: false };
}

export function flyover(x: number, z: number, heading = 0, height = 325): Flight {
  return {
    ...depart(), autoClimb: false, x, z, heading, height, throttle: 76,
    speed: 48.8, ias: 93, rpm: 2220, power: 107, pitch: .046, trim: -2.5,
  };
}

/** A manual short final a quarter nautical mile before the 36 threshold.
 * The slight heading offset accounts for propeller yaw at approach speed.
 * No guidance or position corrections run after this initial pose. */
export function shortFinal():Flight {
  const x=strip.start+1852/4;
  const slope=3/degrees;
  const height=(x-strip.start+280)*Math.tan(slope);
  const v=65/knots;
  return {
    ...flyover(x,3,2/degrees,height), landingPractice:true,
    ias:65, speed:v*Math.cos(slope), climb:-v*Math.sin(slope),
    pitch:1.7/degrees, alpha:4.7, trim:1.25, flaps:20, flapAngle:20,
    throttle:46, rpm:1574, power:48,
  };
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const follow = (value: number, target: number, rate: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-rate * dt));
const g = 9.81;
const wingArea = 16.2;

function engine(s: Flight, densityRatio: number, dt: number, animationRate: number) {
  if (s.mixture <= mixtureCutoff || !s.fuel) s.ignition = false;
  const best = 80 * densityRatio;
  const mixture = clamp((s.mixture - mixtureCutoff) / (best - mixtureCutoff), 0, 1) *
    clamp(1 - Math.max(0, s.mixture - best - 20) * 0.009, 0.4, 1);
  const demand = s.throttle / 100;
  const target = s.ignition ? mixture * (700 + demand * Math.min(2000, 1700 + s.speed * 6)) : 0;
  s.rpm = follow(s.rpm, target, s.ignition ? 2.7 : 1.9, dt);
  if (s.rpm < 1) s.rpm = 0;
  s.propAngle = (s.propAngle + s.rpm * dt * animationRate * Math.PI / 30) % (4 * Math.PI);
  s.flowPhase = (s.flowPhase + s.rpm * dt * animationRate / 2400) % 1;
  s.power = s.ignition ? 180 * demand * (s.rpm / 2700) * densityRatio : 0;
  s.flow = s.ignition ? (1.5 + s.power * 0.064) * s.mixture / 100 : 0;
  s.fuel = Math.max(0, s.fuel - s.flow * dt / 3600);
}

// A key moves a virtual yoke progressively; short corrections stay close
// to centre. Analog stick deflections bypass this ramp.
function keyTravel(value:number,input:number,dt:number) {
  const rate=input && value*input>=0 ? 1.75:3.8;
  return value+clamp(input-value,-dt*rate,dt*rate);
}
function deflection(x:number) {return x*(.43+.57*x*x);}

// The pedal shows what the pilot requested. Automatic nosewheel steering
// and the parking brake remain independent of the rudder and toe brake.
function pilotYaw(s:Flight) {return deflection(s.keyYaw) || s.yawInput;}
function pilotBrake(s:Flight) {return Math.max(s.brakeInput,s.keyBrake);}
export function skyhawkPedals(s:Flight) {
  return {yaw:pilotYaw(s),brake:pilotBrake(s),held:s.rudderHeld,
    yawInput:s.yawInput,brakeInput:s.brakeInput};
}

function attitude(s:Flight,dt:number) {
  const ground=s.height===0;
  const authority=clamp((s.ias-18)/38,0,1);
  const power=s.power/180;
  const range=clamp((s.height-2)/12,0,1);
  const flap=s.flapAngle;
  const path=Math.atan2(s.climb,Math.max(5,s.speed));
  const alpha=(s.pitch-path)*degrees;
  // Elevator changes the stable angle of attack, not a world attitude.
  // Pitch damping and a small flight-path feedback tame the long oscillation.
  const trim=6.25-1.05*power+1.55*s.trim-.17*flap;
  const elevator=s.elevator*(s.elevator>0 ? 4+10*range:12);
  const balance=trim+elevator-alpha+.4*(10.5*power-5-path*degrees);
  const moment=ground ? clamp(s.elevator*15,0,14-flap*.13)*authority-s.pitch*degrees :
    balance*clamp(.35+.65*authority,.35,1)-(s.stalled ? 16:0);
  const rateLimit=ground ? 12:21;
  const rate=clamp(moment*(ground ? 3.6:1.65),-rateLimit,rateLimit)/degrees;
  s.pitchRate=follow(s.pitchRate,rate,ground ? 7:4.5,dt);
  s.pitch=clamp(s.pitch+s.pitchRate*dt,ground ? 0:-1,1);
  if(ground && !s.pitch) s.pitchRate=0;

  const bank=s.bank*degrees;
  const authorityRoll=authority*(s.stalled ? .24:1);
  const roll=(s.aileron*39+s.slip*45)*authorityRoll;
  const centering=(ground ? 6:.38)*bank;
  const stop=Math.sign(bank)*Math.max(0,Math.abs(bank)-53)*2.2;
  s.rollRate=follow(s.rollRate,(roll-centering-stop)/degrees,ground ? 12:5,dt);
  s.bank=clamp(s.bank+s.rollRate*dt,-1.25,1.25);
}

export function aero(alpha:number,flap:number,height:number,slip:number) {
  const critical=15.5-flap*.08;
  const severity=clamp((alpha-critical+1)/6,0,1);
  const separation=severity*severity*(3-2*severity);
  const cl=clamp(.25+4.8*alpha/degrees+flap*.016,-1,1.53+flap*.01)*(1-.56*separation);
  // A high wing is still about two metres above the runway at touchdown.
  const ground=1-.38*Math.exp(-height/2.6);
  const cd=.031+.052*cl*cl*ground+.000061*flap*flap+.21*separation+.65*slip*slip;
  return {critical,cl,cd};
}

function motion(s: Flight, density: number, dt: number, grip:number, windEastKt:number) {
  const grounded = s.height === 0;
  const mass = 945 + s.fuel * 2.72;
  const v = Math.hypot(s.speed, s.climb);
  const path = Math.atan2(s.climb, Math.max(5, s.speed));
  s.alpha = (s.pitch - path) * degrees;
  const {cl,cd,critical}=aero(s.alpha,s.flapAngle,s.height,s.slip);
  s.stalled=!grounded && s.alpha>critical-(s.stalled ? 3:0);
  s.stallWarning=!grounded && s.alpha>critical-2.6;

  const qS = 0.5 * density * v * v * wingArea;
  const lift=qS*cl;
  const drag=qS*(cd+(s.ignition ? 0:.007));
  const thrust = s.power * 746 * .78 / Math.hypot(32,v);
  const verticalLift = lift * Math.cos(s.bank);
  const forward = thrust * Math.cos(s.pitch) - drag * Math.cos(path) - verticalLift * Math.sin(path);
  const upward = thrust * Math.sin(s.pitch) + verticalLift * Math.cos(path) - drag * Math.sin(path);
  const onStrip = overRunway(s);
  const firm=onRunwaySurface(s.x,s.z);
  const weight=clamp(1-upward/(mass*g),0,1);
  const friction=grounded ? weight*((firm ? .16:.65)+s.pedal*(firm ? 5.4:3.3)*grip):0;
  s.load=grounded ? 1:lift/(mass*g);
  s.speed = Math.max(0,s.speed+(forward/mass-friction)*dt);
  s.climb += (upward / mass - g) * dt;
  s.height = Math.max(0, s.height + s.climb * dt);
  if (!s.height) {
    if (!grounded && (s.climb < -.2 || s.landingPractice) && s.elapsed - s.landingTime > 6) {
      s.touchdown = -s.climb * feet * 60;
      s.landingTime = s.elapsed;
      s.landedOffRunway = !onStrip;
    }
    s.climb = 0;
    s.stalled = s.stallWarning = false;
    s.groundRoll += s.speed * dt;
  }
  const previousSlip=s.slip;
  if(grounded) {
    s.slip=0;
    // Link steering to the nose strut and constrain the turn to the
    // lateral grip remaining after braking and wing unloading.
    s.noseWheel=.32*s.rudder/(1+(s.speed/10)**2);
    const maxTurn=4.2*grip*Math.sqrt(1-.82*s.pedal**2)*weight/Math.max(1,s.speed);
    const command=s.speed*Math.tan(s.noseWheel)/1.65;
    s.yawRate=clamp(follow(s.yawRate,command,8,dt),-maxTurn,maxTurn);
    if(!s.speed) s.yawRate=0;
  } else {
    s.noseWheel=0;
    // Nose deflection relative to the track: adverse yaw, rudder and
    // propeller effects. The fin generates side force and drag in a slip.
    const prop=s.autoClimb ? 0:.025*(s.power/180)*clamp((80-s.ias)/25,0,1);
    const beta=.18*s.rudder-.046*s.aileron-prop;
    s.slip=follow(s.slip,beta,3.6,dt);
    const turn=(lift*Math.sin(s.bank)+qS*.65*s.slip)/(mass*Math.max(10,s.speed));
    s.yawRate=follow(s.yawRate,turn,5,dt);
  }
  s.heading=(s.heading+s.yawRate*dt+s.slip-previousSlip+Math.PI*2)%(Math.PI*2);
  s.x -= Math.cos(s.heading-s.slip) * s.speed * dt;
  s.z -= Math.sin(s.heading-s.slip) * s.speed * dt;
  s.windZ = windEastKt && !s.autoClimb ? windVelocityZ(windEastKt,s.height) : 0;
  s.z += s.windZ*dt;
  s.ias = Math.hypot(s.speed, s.climb) * Math.sqrt(density / 1.225) * knots;
}

export function advance(s: Flight, controls: Set<Control>, dt: number, animationRate = 1, grip=1, windEastKt=0) {
  const axis = (positive: Control, negative: Control) =>
    Number(controls.has(positive)) - Number(controls.has(negative));
  const fine=controls.has("fine");
  const throwLimit=fine ? .44:1;
  s.elapsed += dt;
  s.throttle = clamp(s.throttle + axis("more", "less") * (fine ? 10:40) * dt, 0, 100);
  if (s.landingPractice && s.throttle>=75) s.landingPractice=false;
  const densityRatio = Math.exp(-s.height / 9500);
  engine(s, densityRatio, dt, animationRate);
  const roll=axis("right","left"),pull=axis("up","down"),pedal=axis("yawRight","yawLeft");
  s.keyRoll=keyTravel(s.keyRoll,roll*throwLimit,dt);
  s.keyPitch=keyTravel(s.keyPitch,pull*throwLimit,dt);
  s.keyYaw=keyTravel(s.keyYaw,pedal*throwLimit,dt);
  const bank=deflection(s.keyRoll) || s.stickX;
  const manual=deflection(s.keyPitch) || s.stickY;
  const yaw=rudderCommand(pilotYaw(s), s.rudderHeld, bank, !s.height);
  s.keyBrake=controls.has("brakes") ? fine ? .3:1:0;
  if (manual || s.height >= 35 || !s.ignition || s.throttle < 70 || s.brake ||
      (!s.height && pilotBrake(s)>0)) s.autoClimb = false;
  const assist=s.ias<53 ? 0:!s.height ? .94:clamp((70-s.ias)/16,0,.86);
  s.aileron=follow(s.aileron,bank,11,dt);
  s.elevator=follow(s.elevator,s.autoClimb ? assist:manual,10,dt);
  s.rudder=follow(s.rudder,yaw,10,dt);
  s.pedal=s.brake ? 1:follow(s.pedal,pilotBrake(s),9,dt);
  s.flapAngle += clamp(s.flaps - s.flapAngle, -5 * dt, 5 * dt);
  if (!s.runway) return;
  attitude(s, dt);
  motion(s, densityRatio * 1.225, dt,grip,windEastKt);
}
