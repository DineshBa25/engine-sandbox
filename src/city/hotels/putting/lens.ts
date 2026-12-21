import type {PerspectiveCamera} from "three";
import {unitsPerMetre as scale,vehicleLayout} from "../../../components/powertrain/layout";
import {hotels} from "../../parking/hotels";
import {green,type Round} from "./round";

const h=hotels.find(h=>h.style===3)!;
const eye=4.932,drop=eye-green.y;
function frame(aspect:number){
  const portrait=aspect<.988;
  const half=portrait ? Math.max(7.57,2.259/aspect):Math.max(3.22,5.14/aspect);
  const shift=(portrait ? .165:.147)*half;
  return {portrait,half,shift};
}
export function puttingLens(aspect:number){
  return 2*Math.atan(frame(aspect).half/drop)*180/Math.PI;
}
export function overGreen(camera:PerspectiveCamera){
  const {portrait,shift}=frame(camera.aspect);
  const x=h.x-9+green.x-(portrait ? shift:0);
  const z=h.z-32+green.z+(portrait ? 0:shift);
  camera.position.set(x*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+(h.floor+eye)*scale,z*scale);
  camera.rotation.set(-Math.PI/2,portrait ? -Math.PI/2:0,0,"YXZ");
}
export function aimPutt(game:Round,aspect:number,x:number,y:number){
  const {portrait,half,shift}=frame(aspect);
  const across=x*half*aspect,down=y*half+shift;
  if(portrait)game.aim(-down,across);
  else game.aim(across,down);
}
