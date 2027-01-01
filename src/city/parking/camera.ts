import * as T from "three";
import {vehicleLayout,unitsPerMetre as scale} from "../../components/powertrain/layout";
import {floorY,lane,local,parkingY,progress,turn,run,siteAt} from "./sites";
import {perimeter} from "./layout";
import {hotelAt} from "./hotels";
import {inPackingHouse,inWorkshop,packingHouse} from "../aviation/farmGround";
import type {obstacles} from "../plan";
import type {Entrance} from "../architecture/homeAccess";

const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;

// Constrain the render pose, not the orbit controls. A different angle or
// zoom selected outside comes back intact as soon as the car clears the roof.
export function garageCamera(camera:T.PerspectiveCamera,target:T.Vector3,body:{length:number;width:number;height:number}) {
  const saved=new T.Vector3(),rotation=new T.Quaternion(),offset=new T.Vector3();
  let adjusted=false;
  const radius=Math.hypot(body.length,body.width)*scale/2;
  let zoom:number|undefined,near:number|undefined;
  function shorten(rig:T.Group,t:number,ceiling=Infinity) {
    saved.copy(camera.position);rotation.copy(camera.quaternion);
    adjusted=true;
    const requested=Math.hypot(saved.x-target.x,saved.z-target.z);
    const distance=requested*t;
    camera.position.lerpVectors(target,saved,t);
    camera.position.y=Math.min(ceiling,saved.y+Math.min((requested-distance)*.56,3.8*scale));
    camera.lookAt(target);
    camera.updateMatrixWorld();

    // In the vertical plane of the lens the lowest nearby corner is at
    // (radius,-drop) relative to the orbit target. Its slope after pitching
    // down is the cross product over the dot product of the two sight lines.
    // Keep it in the lower 24% reserved by fitChase. Ease in the correction
    // as the boom shortens so a manual close zoom never jumps at the wall.
    const height=camera.position.y-target.y;
    const drop=target.y-rig.position.y-ground;
    const rise=radius*height+distance*drop;
    if(rise<=0)return;
    const depth=distance*(distance-radius)+height*(height+drop);
    const fit=.24*camera.getFilmHeight()/camera.getFocalLength()*depth/rise;
    const limit=Math.max(camera.zoom*Math.max(.43,1-1.6*(1-t)),fit);
    if(limit<camera.zoom){
      zoom=camera.zoom;
      camera.zoom=limit;
    }
    // Straight above a car parked under a canopy, the roof is closer to
    // the lens than the entire vehicle. Project its nearest possible body
    // corner onto the view axis and leave 25 cm above it for roof fittings.
    if(height>0 && distance<2.5*scale){
      const top=height+drop-body.height*scale;
      const closest=(distance*(distance-radius)+height*top)/Math.hypot(height,distance);
      const cut=(closest-.25*scale)*T.MathUtils.smoothstep(2.5-distance/scale,0,1.5);
      if(cut>camera.near){
        near=camera.near;
        camera.near=cut;
      }
    }
    if(zoom!==undefined || near!==undefined)camera.updateProjectionMatrix();
  }
  function frame(rig:T.Group,bay?:Entrance,clearance?:ReturnType<typeof obstacles>["cameraReach"]) {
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
    if(bay){
      // When driving out, the chase lens can be inside the lintel long
      // after the car has left. Clip the orbit at the front of the trim,
      // trading some distance for height so the tail stays in view.
      const face=.65;
      const from=(target.z/scale-bay.z)*bay.side;
      const eye=(camera.position.z/scale-bay.z)*bay.side;
      if(from>face && eye<face){
        const t=(from-face)/(from-eye);
        const crossing=T.MathUtils.lerp(target.x,camera.position.x,t);
        if(Math.abs(crossing/scale-bay.x)<3.2){
          return shorten(rig,t);
        }
      }
    }
    if(!g){
      const hotel=hotelAt(x,z);
      if(!hotel || Math.abs(y)>.32){
        if(clearance){
          const eye=camera.position;
          const tx=target.x/scale,tz=target.z/scale,ex=eye.x/scale,ez=eye.z/scale;
          // Both sheds share a slab. Keep the boom below the lower
          // lintel while driving through a door or backing up inside.
          const underRoof=inPackingHouse(x,z)||inWorkshop(x,z)||inPackingHouse(ex,ez)||inWorkshop(ex,ez);
          const ceiling=underRoof ? ground+(packingHouse.level+3.7)*scale:Infinity;
          const t=clearance(tx,(target.y-ground)/scale,tz,ex,(Math.min(eye.y,ceiling)-ground)/scale,ez);
          const u=T.MathUtils.lerp(tx,ex,t),v=T.MathUtils.lerp(tz,ez,t);
          const cap=underRoof && (inPackingHouse(x,z)||inWorkshop(x,z)||inPackingHouse(u,v)||inWorkshop(u,v));
          if(t<1 || cap && eye.y>ceiling)shorten(rig,t,cap ? ceiling:Infinity);
        }
        return;
      }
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
    if(zoom!==undefined || near!==undefined){
      camera.zoom=zoom??camera.zoom;
      camera.near=near??camera.near;
      camera.updateProjectionMatrix();
      zoom=near=undefined;
    }
    adjusted=false;
  }
  return {frame,restore};
}
