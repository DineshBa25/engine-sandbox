import type { PerspectiveCamera } from "three";
import { unitsPerMetre as scale, vehicleLayout } from "../../components/powertrain/layout";
import type { StreetSession } from "../walk";
import type { createCity } from "../world";
import { pedalAngle, type Rider } from "./dispatch";
import { exchange, firstJob, navigate, stopped, type Job } from "./orders";

export type CycleTrip={rider:Rider;start:number;heading:number;bars:boolean;job:Job};
const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));

export function followBike(street:StreetSession,camera:PerspectiveCamera,city:ReturnType<typeof createCity>) {
  if(!street.cycle && !street.joinRide) return false;
  const p=street.pose!;
  if(street.joinRide) {
    street.joinRide=false;
    const riders=city.taxis.riders;
    // Join an actual cyclist, not a second copy spawned on top of traffic.
    const distance=(r:Rider)=>Math.hypot(r.x-p.x,r.z-p.z)+(r.admitted ? 65:0)+(r.speed<2 ? 46:0);
    const rider=riders.filter(r=>!r.bike.drop).reduce((a,b)=>distance(a)<distance(b) ? a:b);
    street.cycle={rider,start:rider.odometer,heading:rider.heading,bars:false,job:firstJob()};
    p.heading=rider.heading+Math.PI+.38;
    p.pitch=.289;
  }
  const trip=street.cycle!,b=trip.rider;
  street.encounter=street.reply=street.rank=undefined;
  street.keys.clear();
  if(street.action) {
    if(stopped(b)) b.bike.drop!.elapsed=exchange;
    city.bell();
  }
  navigate(trip.job,b);
  if(street.changeSeat) {
    trip.bars=!trip.bars;
    p.heading=b.heading+Math.PI;
    p.pitch=trip.bars ? -.416:.296;
  } else {
    p.heading=wrap(p.heading+wrap(b.heading-trip.heading));
  }
  trip.heading=b.heading;
  street.changeSeat=street.action=false;
  p.x=b.x;
  p.z=b.z;
  p.height=1.661;
  if(trip.bars) {
    const angle=wrap(p.heading-Math.PI-b.heading);
    p.heading=Math.PI+b.heading+Math.max(-1.39,Math.min(1.39,angle));
    p.pitch=Math.max(-.77,Math.min(.73,p.pitch));
    const bounce=.011*Math.sin(2*pedalAngle(b.odometer));
    camera.position.set((b.x-.197*Math.cos(b.heading))*scale,ground+(p.height+bounce)*scale,
      (b.z-.197*Math.sin(b.heading))*scale);
    camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
  } else {
    p.pitch=Math.max(.11,Math.min(1.21,p.pitch));
    const radius=Math.max(3.75,1.86/camera.aspect);
    const along=radius*Math.cos(p.pitch);
    camera.position.set((b.x+along*Math.cos(p.heading))*scale,ground+(1.06+radius*Math.sin(p.pitch))*scale,
      (b.z+along*Math.sin(p.heading))*scale);
    camera.lookAt(b.x*scale,ground+1.06*scale,b.z*scale);
  }
  return true;
}
