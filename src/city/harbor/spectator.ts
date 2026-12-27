import { atStreetLevel } from "../paving";
import type { PerspectiveCamera } from "three";
import { unitsPerMetre as scale, vehicleLayout } from "../../components/powertrain/layout";
import type { StreetSession } from "../walk";
import { river, type Pose } from "../plan";
import { atClub, crews, row, type Crew } from "./course";

export type Spectator={crews:Crew[]; index:number; returnTo:Pose};

function focus(camera:PerspectiveCamera,fov:number) {
  if(camera.fov===fov) return;
  camera.fov=fov;
  camera.updateProjectionMatrix();
}

export function watch(street:StreetSession,camera:PerspectiveCamera,time:number) {
  const p=street.pose!;
  if(!street.spectator) {
    if(!street.action || !street.encounter?.rowing || street.brewing || street.carrying ||
       street.chat || !atStreetLevel(p.height) || !atClub(p)) return false;
    const range=(c:Crew)=>{
      const q=row(c,time);
      return Math.hypot(p.x-q.x,p.z-q.z);
    };
    street.spectator={crews:crews.filter(c=>c.byClub).sort((a,b)=>range(a)-range(b)),index:0,returnTo:{...p}};
    street.changeSeat=street.action=false;
    street.reply=street.rank=undefined;
    street.keys.clear();
  }
  const visit=street.spectator;
  if(street.action) {
    Object.assign(p,visit.returnTo);
    street.spectator=undefined;
    street.action=street.changeSeat=false;
    street.keys.clear();
    focus(camera,72);
    return false;
  }
  if(street.changeSeat) {
    visit.index=(visit.index+1)%visit.crews.length;
    street.changeSeat=false;
  }
  street.encounter=undefined;
  const crew=visit.crews[visit.index];
  const target=row(crew,time);
  // The scope is mounted at the water's edge, clear of both club signs.
  const x=river.south-.19,eye=1.76;
  const d=Math.hypot(x-target.x,p.z-target.z);
  p.heading=Math.atan2(p.z-target.z,x-target.x);
  p.pitch=Math.atan2(-1.62-eye,d);
  const width=crew.seats===2 ? 5.38:7.45;
  focus(camera,Math.min(72,Math.atan2(width,d*Math.min(camera.aspect,2.15))*360/Math.PI));
  camera.position.set(x*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+eye*scale,p.z*scale);
  camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
  return true;
}
