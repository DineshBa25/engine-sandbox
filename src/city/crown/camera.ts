import type { PerspectiveCamera } from "three";
import type { StreetSession } from "../walk";
import type { createCity } from "../world";
import { unitsPerMetre as scale, vehicleLayout } from "../../components/powertrain/layout";
import { arrival, atCrown, crown, liftAt, scope } from "./visit";

const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;

export function towerCamera(street:StreetSession,camera:PerspectiveCamera) {
  let release:(()=>void)|undefined;
  function fov(angle:number,near=.09) {
    if(camera.fov===angle && camera.near===near) return;
    camera.fov=angle;
    camera.near=near;
    camera.updateProjectionMatrix();
  }
  function exit() {
    if(!street.tower) return;
    Object.assign(street.pose!,street.tower.origin);
    street.tower=undefined;
    release?.();
    release=undefined;
    fov(72);
  }
  function update(city:ReturnType<typeof createCity>) {
    const p=street.pose!;
    if(!street.tower) {
      if(!street.action || !street.encounter?.tower || !atCrown(p) || street.carrying || street.brewing) return false;
      street.tower={origin:{...p},run:{down:false,started:city.seconds},deck:false,zoom:false};
      city.lift.set(street.tower.run);
      release=()=>city.lift.set();
      street.rank=street.reply=street.encounter=undefined;
      street.taxiMenu=street.action=street.changeSeat=false;
      street.keys.clear();
      p.heading=-Math.PI/2;
      p.pitch=.065;
    }
    const visit=street.tower;
    if(visit.descend && !street.brewing) {
      visit.descend=visit.deck=false;
      visit.lens=visit.returnTo=visit.pan=undefined;
      visit.run={down:true,started:city.seconds};
      street.reply=street.encounter=undefined;
      city.lift.set(visit.run);
      street.keys.clear();
      p.heading=-Math.PI/2;
      p.pitch=.065;
      fov(72);
    }
    if(!visit.deck) {
      const {height,done}=liftAt(visit.run,city.seconds);
      street.action=false;
      if(done) {
        city.ding();
        if(visit.run.down) exit();
        else {
          visit.deck=true;
          arrival(p);
        }
        return false;
      }
      Object.assign(p,{height,x:crown.x,z:crown.z+crown.lift});
      camera.position.set(p.x*scale,ground+(height+1.64)*scale,p.z*scale);
      camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
      return true;
    }
    if(street.action && visit.lens!==undefined) {
      Object.assign(p,visit.returnTo);
      visit.lens=visit.pan=visit.returnTo=undefined;
      visit.zoom=street.changeSeat=street.action=false;
      fov(72);
      return false;
    }
    if(street.action && !street.carrying && street.encounter?.lens!==undefined) {
      visit.lens=street.encounter.lens;
      street.action=false;
    }
    if(visit.lens===undefined) return false;
    visit.returnTo??={...p};
    visit.pan??={heading:0,pitch:0};
    const aim=scope(visit.lens,city.ferryPosition);
    if(street.changeSeat) visit.zoom=!visit.zoom;
    street.changeSeat=false;
    visit.distance=aim.distance;
    // At harbour distances a walking near plane loses metres of depth
    // precision. The lens sits outside the rail and only sees distant scenery.
    fov(aim.fov*(visit.zoom ? .52:1)*Math.max(1,.85/camera.aspect),5*scale);
    camera.position.set(aim.x*scale,ground+(crown.level+1.64)*scale,aim.z*scale);
    camera.rotation.set(aim.pitch+visit.pan.pitch,Math.PI/2-aim.heading-visit.pan.heading,0,"YXZ");
    return true;
  }
  return {update,exit};
}
