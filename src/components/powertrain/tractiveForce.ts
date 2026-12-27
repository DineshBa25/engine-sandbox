import type { Chassis } from "./dynamics";
import type {serviceBrake} from "./serviceBrake";

export const roadDefaults={grip:1,grade:0,lateral:0,launchGain:1,brakeForce:1,coastDecay:.72,creep:.38,speedLimit:36};
type RoadTuning=typeof roadDefaults;
const sat=(x:number)=>Math.max(0,Math.min(x,1));

// Approximate 2.7 high output envelope: 583 Nm plateau, then ~231 kW.
// NA is the sandbox's unboosted version of the same engine.
export function truckTorque(rpm:number,turbo:boolean) {
  const rise=sat((rpm-750)/1350);
  return turbo ? Math.min(220+363*rise,2205000/Math.max(1,rpm)) :
    185+92*Math.sin(Math.PI*sat(rpm/6900));
}

export function converterTarget(idle:number,turbine:number,load:number,lock:number) {
  const stall=idle+1750*load;
  const slip=load*(70+260*(1-lock));
  const unlocked=Math.max(Math.hypot(stall,turbine),turbine+slip);
  return Math.max(idle,unlocked+(turbine-unlocked)*lock);
}

// terrainRide reports sin(incline). Tire loads scale with cos(incline).
export function normalLoad(grade:number) {
  return Math.sqrt(1-grade*grade);
}

// Longitudinal acceleration in the vehicle frame. Positive is forward.
// The axle can turn against the selected gear during a hill start.
export function acceleration(c:Chassis,t:RoadTuning,velocity:number,gear:"D"|"N"|"R",
  thrust:number,brake:number,overrun:number,allowRollback:boolean,parkingBrake=false,
  hydraulic?:ReturnType<typeof serviceBrake>,dt=0) {
  const speed=Math.abs(velocity);
  const reverse=gear==="R";
  const normal=9.81*normalLoad(t.grade);
  const cap=c.mu*t.grip*normal;
  const grip=Math.sqrt(Math.max(0,cap**2-Math.min(.98*cap,t.lateral)**2));
  const staticLoad=c.frontDrive ? c.front:1-c.front;
  // Solve F = mu * (static load +/- F*h/L) for the driven axle.
  const transfer=grip*c.cg/(normal*c.wheelbase);
  const traction=grip*staticLoad/(1+(reverse===c.frontDrive ? -transfer:transfer));
  const driveSign=reverse ? -1:1;
  const limit=reverse && velocity<=0 ? Math.min(9,t.speedLimit):t.speedLimit;
  const governor=sat((limit-velocity*driveSign)/1.2);
  const drive=driveSign*Math.min(traction,thrust*governor*t.launchGain/c.mass);
  const gravity=9.81*t.grade;
  // Brakes and drag oppose motion. At rest they can hold the car but
  // cannot determine which way it starts moving.
  const direction=Math.sign(velocity) || (gear==="N" || allowRollback ? Math.sign(drive-gravity):driveSign);
  // A rear brake resisting forward motion unloads its tires. Resisting
  // rollback loads them. The service brake already includes the rear axle.
  const rearBrake=parkingBrake ? grip*(1-c.front)/(1+direction*transfer) : 0;
  const retard=overrun*t.coastDecay/c.mass+Math.min(2,Math.max(0,speed-limit));
  const full=10.4*t.brakeForce;
  const service=hydraulic?.step(dt,speed,brake,full,grip,retard-drive*direction)??brake*full;
  const brakes=Math.max(service,rearBrake);
  const loss=c.drag*speed*speed/c.mass+.012*normal*Math.min(1,speed*3);
  const along=Math.max(-grip,drive*direction-brakes-retard)-loss-gravity*direction;
  return direction*(speed ? along:Math.max(0,along));
}

export function planetSpeeds(sun:number,carrier:number,sunTeeth:number,planetTeeth:number) {
  const ringTeeth=sunTeeth+2*planetTeeth;
  const relative=(carrier-sun)*sunTeeth;
  return {ring:carrier+relative/ringTeeth,planet:relative/planetTeeth};
}
