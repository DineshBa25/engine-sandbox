import {Vector3} from "three";

export type BlockedTravel="D"|"R"|"both";

// The scene rolls back a failed move. Probe the rejected pose on later
// frames so a stopped car can wait for crossing traffic without repeatedly
// resetting the transmission or clearing the driver's inputs.
export function roadContact(blocked:(position:Vector3,yaw:number)=>boolean,release:()=>void) {
  const rejected=new Vector3();
  let angle=0,waiting=false;
  function clear() {
    if(!waiting)return;
    waiting=false;
    release();
  }
  function hit(position:Vector3,yaw:number,speed:number):BlockedTravel|null {
    if(waiting && !speed && blocked(rejected,angle))return null;
    if(!blocked(position,yaw)) {
      clear();
      return null;
    }
    rejected.copy(position);
    angle=yaw;
    waiting=true;
    return speed>0 ? "D":speed<0 ? "R":"both";
  }
  return {hit,clear};
}
