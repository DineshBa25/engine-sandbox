import * as T from "three";
import { createPickup } from "./index";
import { assemble } from "../integra/assembly";
import { vehicleLayout as layout, unitsPerMetre } from "../layout";
import { createRoadWheel } from "../roadWheel";

// The driving rig adds its own drivetrain and hubs. Other scenes need
// the complete rolling body, grounded in metres without a running engine.
export function completeSierra() {
  return rollingSierra().truck;
}

export function rollingSierra() {
  const pickup=createPickup();
  const {truck}=pickup;
  const wheels:T.Group[]=[],calipers:T.Group[]=[];
  const tire=new T.MeshStandardMaterial({name:"Tires",color:0x181b20});
  const alloy=new T.MeshStandardMaterial({name:"Alloy",color:0x858c96,metalness:.65});
  const disc=new T.MeshStandardMaterial({name:"Brakes",color:0x505356,metalness:.44});
  for(const side of [-1,1]) for(const x of [layout.frontAxleX,layout.rearAxleX]) {
    const {wheel,caliper}=createRoadWheel(side,tire,alloy,disc,tire,disc);
    wheel.name="wheel";
    wheel.position.set(x,layout.wheelCenterY,layout.wheelCenterZ*side);
    caliper.position.copy(wheel.position);
    assemble(wheel);
    wheels.push(wheel);
    calipers.push(caliper);
    truck.add(wheel,caliper);
  }
  truck.scale.setScalar(1/unitsPerMetre);
  truck.position.y=(layout.rollingRadius-layout.wheelCenterY)/unitsPerMetre;
  return {...pickup,wheels,calipers};
}
