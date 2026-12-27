import { roadBodies, type RoadModel } from "./fleet/specs";
import type { Pose } from "./plan";
import { unitsPerMetre, vehicleLayout } from "../components/powertrain/layout";
import { handles, type Latch } from "../components/powertrain/integra/latches";
import { truckHandles } from "../components/powertrain/pickup/doors";

export type Walkaround={open?:Latch;reach?:Latch;blocked?:string};
type Handle=typeof handles[number] | typeof truckHandles[number];
const hinges=(kind:RoadModel):Handle[]=>kind==="sierra" ? truckHandles:handles;
type Obstruction=(x:number,z:number,height:number,radius:number)=>boolean;

function local(driver:Pose,x:number,z:number) {
  const dx=x-driver.x,dz=z-driver.z;
  const c=Math.cos(driver.heading),s=Math.sin(driver.heading);
  return {x:dx*c+dz*s,z:dz*c-dx*s};
}

// Fleet origins lie between their axles. Only the Sierra uses an engine
// origin, so its rear bumper extends farther behind the driver transform.
const truckCenter=(vehicleLayout.frontAxleX+vehicleLayout.rearAxleX)/(2*unitsPerMetre);
export const bodyOffset=(kind:RoadModel)=>kind==="sierra" ? truckCenter:0;
export function overlapsBody(kind:RoadModel,driver:Pose,x:number,z:number,open?:Latch,radius=.31) {
  const p=local(driver,x,z),size=roadBodies[kind];
  const door=open && hinges(kind).find(h=>h.name===open);
  if(door && inSwing(door,p)) return true;
  const dx=Math.max(0,Math.abs(p.x-bodyOffset(kind))-size.length/2);
  const dz=Math.max(0,Math.abs(p.z)-size.width/2);
  return dx*dx+dz*dz<radius*radius;
}

// Keep a pedestrian's radius clear of the full arc, including the edge
// nearest the mirror. This leaves room to shut the door again.
function inSwing(door:Handle,p:{x:number;z:number}) {
  const dx=p.x-door.x,dz=door.side*p.z-door.z;
  const a=Math.min(door.angle,Math.max(0,Math.atan2(dz,dx)));
  const c=Math.cos(a),s=Math.sin(a);
  const r=Math.max(0,Math.min(door.span,dx*c+dz*s));
  return Math.hypot(dx-r*c,dz-r*s)<.39;
}

function obstructed(door:Handle,driver:Pose,blocked:Obstruction) {
  for(let i=1;i<=5;i++) {
    const a=i*door.angle/5;
    for(const r of [.35,.65,.95]) {
      const u=door.x+r*door.span*Math.cos(a),v=door.side*(door.z+r*door.span*Math.sin(a));
      const c=Math.cos(driver.heading),s=Math.sin(driver.heading);
      if(blocked(driver.x+c*u-s*v,driver.z+s*u+c*v,driver.height,.22)) return true;
    }
  }
  return false;
}

// At a pump the sidewalk may be on the other side of the island. Look
// for a stance beside the driver's handle, then try the passenger side.
export function frontDoorExit(driver:Pose,kind:RoadModel,blocked:Obstruction) {
  const c=Math.cos(driver.heading),s=Math.sin(driver.heading);
  const half=roadBodies[kind].width/2;
  for(const side of [1,-1]) {
    const door=hinges(kind).find(h=>h.row==="Front" && h.side===side)!;
    if(obstructed(door,driver,blocked))continue;
    for(const gap of [1.51,1.19,.94,.71,.55]) {
      const along=door.handle+.56,lateral=side*(half+gap);
      const x=driver.x+c*along-s*lateral,z=driver.z+s*along+c*lateral;
      if(overlapsBody(kind,driver,x,z,door.name,.39) || blocked(x,z,driver.height,.39))continue;
      // Do not step over a low separator to reach a clear point beyond it.
      const mid=side*(half+gap/2);
      if(blocked(driver.x+c*along-s*mid,driver.z+s*along+c*mid,driver.height,.39))continue;
      return {x,z,heading:driver.heading+Math.atan2(side*gap,along-door.handle),pitch:-.27};
    }
  }
}

export function walkaround(state:Walkaround,driver:Pose,eye:Pose|undefined,blocked?:Obstruction,kind:RoadModel="integra") {
  state.reach=state.blocked=undefined;
  if(!eye || Math.abs(eye.height-driver.height)>.26 || Math.hypot(driver.x-eye.x,driver.z-eye.z)>7) {
    state.open=undefined;
    return;
  }
  const p=local(driver,eye.x,eye.z);
  const overhang=roadBodies.integra.length/2;
  const angle=eye.heading-driver.heading;
  const side=Math.sign(p.z);
  if(Math.abs(p.z)>1 && side*Math.sin(angle)>.5) {
    let best=Infinity;
    for(const door of hinges(kind)) {
      if(door.side!==side) continue;
      const dx=p.x-door.handle,dz=p.z-side*(roadBodies[kind].width/2);
      const miss=Math.abs(dx*Math.sin(angle)-dz*Math.cos(angle));
      const d=Math.hypot(dx,dz);
      if(d>2.25 || miss>.62 || dx*Math.cos(angle)+dz*Math.sin(angle)<.58*d) continue;
      const cost=miss+.2*d;
      if(cost>=best) continue;
      best=cost;
      state.reach=door.name;
      state.blocked=state.open===door.name ? undefined : inSwing(door,p) ? "Step back to open" :
        blocked && obstructed(door,driver,blocked) ? "Door obstructed":undefined;
    }
    if(state.reach) return;
  }
  if(kind!=="integra" || Math.abs(p.x)<overhang+.23) return;
  const dx=p.x-Math.sign(p.x)*overhang;
  const d=Math.hypot(dx,p.z);
  const toward=(dx*Math.cos(angle)+p.z*Math.sin(angle))/d;
  if(d<2.5 && toward>.64) state.reach=p.x>0 ? "Hatch":"Hood";
}

export function operateLatch(state:Walkaround,eye:Pose,driver?:Pose,kind:RoadModel="integra") {
  if(!state.reach || state.blocked) return;
  state.open=state.open===state.reach ? undefined:state.reach;
  // Center the compartment on opening. The camera remains free to turn.
  if(!state.open) return;
  const door=hinges(kind).find(h=>h.name===state.open);
  eye.pitch=door ? -.46:state.open==="Hood" ? -.49:-.29;
  if(driver) {
    const p=local(driver,eye.x,eye.z);
    const x=door ? door.handle-.09:state.open==="Hood" ? -1.62:1.92;
    eye.heading=driver.heading+Math.atan2(p.z-(door ? door.side*.56:0),p.x-x);
  }
}
