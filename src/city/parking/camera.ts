import * as T from "three";
import {vehicleLayout,unitsPerMetre as scale} from "../../components/powertrain/layout";
import {floorY,lane,local,parkingY,progress,turn,run,siteAt} from "./sites";
import {perimeter} from "./layout";
import {hotelAt} from "./hotels";
import type {Entrance} from "../architecture/homeAccess";

const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;

// Constrain the render pose, not the orbit controls. A different angle or
// zoom selected outside comes back intact as soon as the car clears the roof.
export function garageCamera(camera:T.PerspectiveCamera,target:T.Vector3) {
  const saved=new T.Vector3(),rotation=new T.Quaternion(),offset=new T.Vector3();
  let adjusted=false;
  function frame(rig:T.Group,bay?:Entrance) {
    const x=rig.position.x/scale,z=rig.position.z/scale,y=rig.position.y/scale;
    const g=siteAt(x,z);
    if(bay && Math.abs(x-bay.x)<2.6 && (z-bay.z)*bay.side<2.8){
      saved.copy(camera.position);rotation.copy(camera.quaternion);
      adjusted=true;
      // Keep the chase lens under the tracks, looking down the parking aisle
      // rather than through a solid roof. Shut doors bring it inside.
      const v=(z-bay.z)*bay.side;
      const reach=bay.travel>.96 ? Math.max(3.1,v+6.5):-.31;
      const fromRear=v>-.4 && bay.travel<=.96;
      camera.position.set(bay.x*scale,ground+2.61*scale,
        (bay.z+bay.side*(fromRear ? v+6.3:reach))*scale);
      camera.lookAt(target.x,ground+1.14*scale,target.z);
      camera.updateMatrixWorld();
      return;
    }
    if(!g){
      const hotel=hotelAt(x,z);
      if(!hotel || Math.abs(y)>.32)return;
      saved.copy(camera.position);rotation.copy(camera.quaternion);
      adjusted=true;
      offset.copy(camera.position).sub(target).divideScalar(scale);
      const length=Math.max(.01,Math.hypot(offset.x,offset.z));
      const slope=offset.x/length;
      const atWall=(hotel.x+Math.sign(slope)*3.546-target.x/scale)/slope;
      const reach=Math.max(.34,Math.min(length,7.9,slope ? atWall:Infinity));
      camera.position.set(target.x+scale*reach*slope,ground+scale*Math.min(3.18,Math.max(2.07,offset.y+1.19)),
        target.z+scale*reach*offset.z/length);
      camera.lookAt(target.x,ground+1.19*scale,target.z);
      camera.updateMatrixWorld();
      return;
    }
    const {u,v}=local(g,x,z);
    if(g.above && y>=floorY(g,g.levels)-.41)return;
    const portal=progress(g,y)<=.12;
    if(portal && (Math.abs(v)>lane || u>run || u< -14))return;
    saved.copy(camera.position);rotation.copy(camera.quaternion);
    adjusted=true;
    offset.copy(camera.position).sub(target).divideScalar(scale);
    const requested=Math.sqrt(offset.x**2+offset.z**2);
    const distance=Math.min(7.9,requested);
    const dx=offset.x/Math.max(.01,requested),dz=offset.z/Math.max(.01,requested);
    let length=distance,reference=y;
    for(let d=.25;d<=distance+.25;d+=.25) {
      const px=target.x/scale+d*dx,pz=target.z/scale+d*dz;
      const q=local(g,px,pz);
      const floor=parkingY(px,pz,reference)??g.base;
      const ramp=q.u>-.34 && q.u<run+.34;
      const bottom=Math.abs(floor-floorY(g,g.levels))<.34;
      if(Math.abs(floor-reference)>.56 || (!portal && perimeter(g,q.u,q.v,.24)) ||
        (ramp && ((!bottom || g.levels%2===1) && Math.abs(Math.abs(q.v)-lane)<.36 ||
          (!portal && (!bottom || g.levels%2===0) && Math.abs(Math.abs(q.v-turn)-lane)<.36)))) {
        length=Math.max(.28,d-.39);break;
      }
      reference=floor;
    }
    const focus=parkingY(x,z,y)??g.base;
    const high=progress(g,reference)>.12 ? 3.31:2.69;
    const eye=Math.min(high,Math.max(2.18,1.56+offset.y*.65));
    camera.position.set(target.x+scale*length*dx,ground+scale*(reference+eye),target.z+scale*length*dz);
    camera.lookAt(target.x,ground+(focus+1.19)*scale,target.z);
    camera.updateMatrixWorld();
  }
  function restore(){
    if(!adjusted)return;
    camera.position.copy(saved);camera.quaternion.copy(rotation);camera.updateMatrixWorld();
    adjusted=false;
  }
  return {frame,restore};
}
