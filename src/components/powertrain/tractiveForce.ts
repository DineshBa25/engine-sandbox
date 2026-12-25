import type { Chassis } from "./dynamics";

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

// Force at the contact patch in SI units. Speed is a magnitude; in reverse
// the sign of longitudinal load transfer changes, not the sign of drag.
export function acceleration(c:Chassis,t:RoadTuning,speed:number,reverse:boolean,
  thrust:number,brake:number,overrun:number,inGear:boolean) {
  const cap=c.mu*t.grip*9.81;
  const grip=Math.sqrt(Math.max(0,cap**2-Math.min(.98*cap,t.lateral)**2));
  const staticLoad=c.frontDrive ? c.front:1-c.front;
  // Solve F = mu * (static load +/- F*h/L) for the driven axle.
  const transfer=(reverse===c.frontDrive ? 1:-1)*c.cg/c.wheelbase;
  const traction=grip*staticLoad/(1-grip*transfer/9.81);
  // Rolling backward in neutral does not engage the reverse gear governor.
  const limit=reverse && inGear ? Math.min(9,t.speedLimit):t.speedLimit;
  const governor=sat((limit-speed)/1.2);
  const drive=Math.min(traction,thrust*governor*t.launchGain/c.mass);
  const brakes=brake*10.4*t.brakeForce;
  const retard=overrun*t.coastDecay/c.mass+Math.min(2,Math.max(0,speed-limit));
  const loss=c.drag*speed*speed/c.mass+.012*9.81*Math.min(1,speed*3);
  const gravity=9.81*t.grade*(reverse ? -1:1);
  return Math.max(-grip,drive-brakes-retard)-loss-gravity;
}

export function planetSpeeds(sun:number,carrier:number,sunTeeth:number,planetTeeth:number) {
  const ringTeeth=sunTeeth+2*planetTeeth;
  const relative=(carrier-sun)*sunTeeth;
  return {ring:carrier+relative/ringTeeth,planet:relative/planetTeeth};
}
