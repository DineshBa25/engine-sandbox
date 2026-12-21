import type {PerspectiveCamera} from "three";
import {unitsPerMetre as scale,vehicleLayout} from "../../../components/powertrain/layout";
import {point,table} from "./plan";

const eye=3.656,drop=eye-table.y;
const portrait=(aspect:number)=>aspect<.863;
export function raceLens(aspect:number){
  const half=portrait(aspect) ? Math.max(3.254,1.31/aspect):Math.max(1.945,2.15/aspect);
  return 2*Math.atan(half/drop)*180/Math.PI;
}
export function raceCamera(camera:PerspectiveCamera,y:number){
  const tall=portrait(camera.aspect);
  const shift=.061*drop*Math.tan(camera.fov*Math.PI/360);
  const centre=point(table.x-(tall ? 0:shift),tall ? shift:0);
  camera.position.set(centre.x*scale,(y+eye)*scale+vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius,centre.z*scale);
  camera.rotation.set(-Math.PI/2,tall ? 0:-Math.PI/2,0,"YXZ");
}
