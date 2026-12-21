import type {PerspectiveCamera} from "three";
import {unitsPerMetre as scale,vehicleLayout} from "../../../components/powertrain/layout";
import {lodge} from "../route";
import {tableX,tableZ,ballY,type Match} from "./match";

// Mount at ceiling height. Rotate with portrait phones to keep
// both corner pockets reachable and leave room for the power bar.
const height=3.66,drop=height-ballY;
const offset=.088;
const portrait=(aspect:number)=>aspect<.88;
export function lens(aspect:number){
  const half=portrait(aspect) ? Math.max(3.24,1.208/aspect):Math.max(1.719,2.115/aspect);
  return 2*Math.atan(half/drop)*180/Math.PI;
}
export function lookDown(camera:PerspectiveCamera,floor:number){
  const shift=drop*Math.tan(lens(camera.aspect)*Math.PI/360)*offset;
  const x=tableX-(portrait(camera.aspect) ? shift:0);
  const z=tableZ+(portrait(camera.aspect) ? 0:shift);
  camera.position.set((lodge.x+x)*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+(floor+height)*scale,
    (lodge.z+z)*scale);
  camera.rotation.set(-Math.PI/2,portrait(camera.aspect) ? -Math.PI/2:0,0,"YXZ");
}
export function pointCue(pool:Match,aspect:number,x:number,y:number){
  const dy=drop*Math.tan(lens(aspect)*Math.PI/360);
  if(portrait(aspect))pool.aim(-(y+offset)*dy,x*dy*aspect);
  else pool.aim(x*dy*aspect,(y+offset)*dy);
}
