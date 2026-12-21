import { pier, type Point } from "../plan";

export const wheel = { radius:39, hub:39+3+pier.deck, floorDrop:2.67, cabins:28, period:112 };
export const boarding = { x:pier.x, z:pier.wheelZ+8.5 };
export const interval = wheel.period/wheel.cabins;

export function atGate(p:Point) {
  return Math.abs(p.x-boarding.x)<3.2 && Math.abs(p.z-boarding.z)<4.3;
}

// The camera and the rendered cabins sample the same clock in both city views.
// Positive angles carry a cabin to the right as seen from the entrance.
export function wheelAngle(time:number) {
  return (time%wheel.period)*2*Math.PI/wheel.period;
}
export function suspension(time:number,index:number) {
  const angle=wheelAngle(time+index*interval);
  return { x:pier.x+Math.sin(angle)*wheel.radius, y:wheel.hub-Math.cos(angle)*wheel.radius, z:pier.wheelZ };
}
export function nextCabin(time:number) {
  const step=Math.ceil(time/interval);
  return { index:(wheel.cabins-step%wheel.cabins)%wheel.cabins, departure:step*interval };
}

export type Ride = ReturnType<typeof nextCabin> & { returnTo:Point; boarded:boolean };
export function rideStatus(ride:Ride,time:number) {
  const elapsed=time-ride.departure;
  if (elapsed<0) return {phase:"waiting",seconds:Math.ceil(-elapsed)} as const;
  if (elapsed>=wheel.period) return {phase:"done"} as const;
  const at=suspension(time,ride.index);
  return {phase:"riding",seconds:Math.ceil(wheel.period-elapsed), x:at.x,z:at.z,height:at.y-wheel.floorDrop} as const;
}
