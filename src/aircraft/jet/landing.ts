import {island,pierZ} from "./causeway";

// Same B2 frame as the terminal, road and market. Y is height above apron.
export const soundZ=island-1830;
export const wheel={x:-896,z:soundZ,hub:59.5,r:55.5,count:32,period:1344};
export const turn=Math.PI*2;
export const rimAngle=(t:number)=>turn*(t%wheel.period)/wheel.period;
export const wheelGate={x:wheel.x+5.7,z:soundZ};
export const marketSlip={x:-779,z:pierZ-26};
export const soundSlip={x:-795,z:soundZ+26};
export const marketGate={x:marketSlip.x,z:pierZ-15};
export const soundGate={x:soundSlip.x,z:soundZ+15};
export const lawn=[-58,-43,43,58];
export const lanterns=[-868,-849,-830,-811,-776];
export const arcades=[-868,-849,-830];

// A cabin reaches the platform every 42 seconds. Take the next one
// without resetting the axle when someone walks up to the gate.
export function nextPod(time:number){
  const n=Math.ceil(time*wheel.count/wheel.period);
  const start=n*wheel.period/wheel.count;
  return {start,slot:(wheel.count-n%wheel.count)%wheel.count,
    fast:true,city:false,elapsed:time-start,floor:1.8};
}
export type WheelRide=ReturnType<typeof nextPod>;
export function podPosition(slot:number,time:number){
  const a=rimAngle(time)+slot*turn/wheel.count;
  return {z:wheel.z-wheel.r*Math.sin(a),pivot:wheel.hub-wheel.r*Math.cos(a)};
}
