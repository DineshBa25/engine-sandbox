import { atStreetLevel } from "../paving";
import type { PerspectiveCamera } from "three";
import { unitsPerMetre as scale, vehicleLayout } from "../../components/powertrain/layout";
import type { Point } from "../plan";
import type { StreetSession } from "../walk";
import type { createCity } from "../world";
import { arrival, doors, doorX, dwell, nearestBus, neighborId, slide, stops, type Bus, type BusStop } from "./line";
import { weather } from "../weather/conditions";
import { cart, library } from "../books/plan";

export type Journey={
  bus:Bus; view:number; heading:number; requested?:BusStop;
  talk?:boolean; words?:string; until?:number; greeted?:boolean;
};
const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
export function stopAt(p:Point) {
  return stops.find(stop=>{
    const {dx,dz}=stop.lane,x=p.x-stop.x,z=p.z-stop.z;
    const u=x*dx+z*dz,v=z*dx-x*dz;
    return u>=-6.4 && u<=1.5 && v> -1.34 && v<3.62;
  });
}

export function stopNotice(buses:Bus[],p:Point) {
  const stop=stopAt(p);
  if(!stop) return;
  const bus=nearestBus(buses,p,stop);
  if(!bus) return;
  const {metres,here}=arrival(bus,stop);
  const open=here && doors(bus.bus.elapsed)===1;
  const text=here ? open ? "Doors open":bus.bus.elapsed<slide ? "Opening":"Closing":
    Math.ceil(metres)+" m away";
  return {x:stop.x,z:stop.z,name:"7 / "+stop.name,line:"Market Loop / "+text,
    action:open ? "Board bus":"Wait for bus",reply:"",busStop:stop};
}

function chat(t:Journey,coffee:boolean) {
  const b=t.bus;
  if(coffee && !t.greeted) return "Good call on the lid. I wore half my latte the last time we crossed the bridge.";
  if(b.x< -642 && b.x> -768) return weather()==="Fog" ?
    "I can hear the coxswain counting, but I can't see a single boat.":
    "See the crews down there? They race each other to the red bridge.";
  if(b.wait>12) return "Another long light. The train usually beats us across the river.";
  if(weather()==="Rain" && !t.greeted) return "I'm glad I caught this one. I left my umbrella at the bookstore.";
  const {stop}=arrival(b);
  return [
    "Maple Square is my stop for the shops. The good dumplings are around the corner.",
    "Grand Avenue goes straight across the river. Look to the left for the bay.",
    "The north bank has the best view of the crews. I can hear them calling the stroke from here.",
    "You can see the Crown tower from the library. Have you been up to the sky bar?",
    "The elevated train stops across the street at Market. The lift is under the tracks.",
  ][stops.indexOf(stop)];
}

export const busSpeaker=(t?:Journey)=>t?.words ? neighborId(t.bus):undefined;
export function rideBus(street:StreetSession,camera:PerspectiveCamera,city:ReturnType<typeof createCity>) {
  const p=street.pose!;
  const waiting=street.waitBus;
  const stop=street.encounter?.busStop;
  if(!street.bus && !street.boardLoop && !waiting && !(stop && street.action)) return false;
  const buses=city.taxis.buses;
  if(!street.bus) {
    const quick=street.boardLoop;
    street.boardLoop=false;
    if(!quick && (street.chat || street.brewing || street.seat || !atStreetLevel(p.height) ||
      stopAt(p)!==(waiting??stop))) { street.waitBus=undefined; return false; }
    const cancel=waiting && street.action;
    street.action=false;
    street.reply=street.rank=undefined;
    street.changeSeat=street.taxiMenu=false;
    street.keys.clear();
    if(cancel) {street.waitBus=undefined;return false;}
    const at=quick ? undefined:waiting??stop;
    const bus=nearestBus(buses,p,at);
    if(!bus) return false;
    if(at && (!arrival(bus,at).here || doors(bus.bus.elapsed)!==1)) {
      if(!waiting) {
        Object.assign(p,at.point(-1.097,11.423),{pitch:-.08,heading:at.heading+1.06});
        street.waitBus=at;
      }
      street.encounter=stopNotice(buses,p);
      if(street.encounter) street.encounter.action="Stop waiting";
      camera.position.set(p.x*scale,ground+1.77*scale,p.z*scale);
      camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
      return true;
    }
    street.waitBus=undefined;
    street.bus={bus,view:0,heading:bus.heading};
    if(street.loan.borrowed && !arrival(bus,library).here) street.bus.requested=library;
    Object.assign(p,{heading:bus.heading+Math.PI,pitch:-.098});
    city.ding();
  }
  const t=street.bus,b=t.bus;
  const {here,stop:next}=arrival(b);
  const {action,changeSeat}=street;
  street.action=street.changeSeat=false;
  street.encounter=street.rank=undefined;
  p.heading+=b.heading-t.heading;
  t.heading=b.heading;
  const open=here && doors(b.bus.elapsed)===1;
  if(action && !open) {
    const target=here && b.bus.elapsed>dwell-slide ? stops[(stops.indexOf(next)+1)%stops.length]:next;
    t.requested=t.requested ? undefined:target;
    if(t.requested) city.ding();
  }
  if(open && (action || t.requested===next)) {
    const clear=[0,-1.12,1.12,-2.1,-3.14].map(d=>next.point(doorX+d,9.53))
      .find(a=>!city.blocked(a.x,a.z,0,.36));
    if(clear) {
      Object.assign(p,clear,{heading:b.heading+.851,pitch:-.097,height:0});
      if(next===library && street.loan.borrowed) {
        p.heading=Math.atan2(clear.z-cart.z,clear.x-cart.x);
        street.loan.reading=false;
      }
      street.bus=undefined;
      street.keys.clear();
      city.ding();
      return false;
    }
    t.requested=next;
  }
  if(t.talk && !t.words) {
    t.words=street.loan.borrowed && !t.greeted ?
      "Tess? Watch for the striped canopy just past Library Street. Her dog's called Olive.":chat(t,street.carrying);
    t.greeted=true;
    t.until=city.seconds+5;
  }
  t.talk=false;
  if(t.until && city.seconds>t.until) t.words=undefined;
  if(changeSeat) {
    t.view=(t.view+1)%3;
    p.heading=b.heading+[Math.PI,Math.PI*1.406,Math.PI-.61][t.view];
    p.pitch=[-.098,-.142,.266][t.view];
  }
  const c=Math.cos(b.heading),s=Math.sin(b.heading);
  Object.assign(p,{x:b.x,z:b.z,height:1.664});
  if(t.view===2) {
    p.pitch=Math.max(.064,Math.min(1.19,p.pitch));
    const r=Math.max(10,6.15/camera.aspect);
    camera.position.set((b.x+r*Math.cos(p.pitch)*Math.cos(p.heading))*scale,
      ground+(1.49+r*Math.sin(p.pitch))*scale,(b.z+r*Math.cos(p.pitch)*Math.sin(p.heading))*scale);
    camera.lookAt(b.x*scale,ground+1.49*scale,b.z*scale);
  } else {
    const [u,v,h]=t.view===0 ? [-2.86,0,1.837]:[-.473,.768,1.584];
    camera.position.set((b.x+c*u-s*v)*scale,ground+h*scale,(b.z+s*u+c*v)*scale);
    camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
  }
  return true;
}
