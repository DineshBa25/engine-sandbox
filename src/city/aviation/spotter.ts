import { atStreetLevel } from "../paving";
import type { PerspectiveCamera } from "three";
import { unitsPerMetre as scale, vehicleLayout } from "../../components/powertrain/layout";
import type { StreetSession } from "../walk";
import type { Pose } from "../plan";
import { byScope, flightLine, lookout, type Track } from "./pattern";

export type Spotter={track:Track; scope:boolean; returnTo:Pose};

function lens(camera:PerspectiveCamera,fov:number,near=.09) {
  if(camera.fov===fov && camera.near===near) return;
  camera.near=near;
  camera.fov=fov;
  camera.updateProjectionMatrix();
}

export function followFlight(street:StreetSession,camera:PerspectiveCamera,tracks:Track[]) {
  const p=street.pose!;
  if(!street.spotter) {
    if(!street.action || !street.encounter?.spotting || street.brewing || street.carrying || street.chat ||
      !atStreetLevel(p.height) || !byScope(p) || !tracks?.length) return false;
    const range=(t:Track)=>Math.hypot(t.x-lookout.x,t.z-lookout.z);
    const track=tracks.reduce((a,b)=>range(a)<range(b) ? a:b);
    street.spotter={track,scope:false,returnTo:{...p}};
    street.action=street.changeSeat=false;
    street.rank=street.reply=undefined;
    street.keys.clear();
  }
  const visit=street.spotter;
  if(street.action) {
    Object.assign(p,visit.returnTo);
    street.spotter=undefined;
    street.action=street.changeSeat=false;
    street.keys.clear();
    lens(camera,72);
    return false;
  }
  visit.track=tracks[(visit.track.id+Number(street.changeSeat))%tracks.length];
  street.changeSeat=false;
  street.encounter=undefined;
  const target=visit.track;
  const jet=target.id===flightLine.length;
  const pivot=jet ? 3.46:1.37;
  const a=target.heading-.89;
  const distance=visit.scope ? 0:(jet ? 4:1)*Math.max(15,11/camera.aspect);
  const x=visit.scope ? lookout.x-1.6:target.x+distance*Math.cos(a);
  const z=visit.scope ? lookout.z+.41:target.z+distance*Math.sin(a);
  const y=visit.scope ? 2.72:target.height+pivot+distance*.26;
  const d=Math.hypot(x-target.x,z-target.z);
  p.x=x;
  p.z=z;
  p.height=y;
  p.heading=Math.atan2(z-target.z,x-target.x);
  p.pitch=Math.atan2(target.height+pivot-y,d);
  const width=jet ? 33:visit.scope ? 8.9:8;
  // A walking near plane wastes depth precision on the street grid
  // hundreds of metres below us, especially at telescope magnification.
  lens(camera,Math.atan2(width,Math.hypot(d,y-target.height-pivot)*Math.min(1.72,camera.aspect))*360/Math.PI,
    Math.min(d*.24,30)*scale);
  camera.position.set(x*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+y*scale,z*scale);
  camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
  return true;
}
