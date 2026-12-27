import { atStreetLevel } from "../paving";
import type { PerspectiveCamera } from "three";
import { unitsPerMetre as scale, vehicleLayout } from "../../components/powertrain/layout";
import { pier } from "../plan";
import type { StreetSession } from "../walk";
import type { createCity } from "../world";
import { weather } from "../weather/conditions";
import { atPort, dwell, notice, passage, ports, type Passage, type Port } from "./line";
import { columns } from "./vessel";
import { mae } from "./passengers";

type World=ReturnType<typeof createCity>;
export type Sailing={
  u:number; v:number; view:number; walking:boolean; boat:Passage;
  talk?:boolean; words?:string; until?:number; greeted?:boolean; request?:Port;
};

export function sailingNotice(port:Port,time:number) {
  const boat=passage(time);
  const dest=ports.find(p=>p!==port)!;
  return {...port,port,name:"F1 / "+dest.name,line:notice(port,boat),
    action:boat.from===port && boat.open ? "Board ferry":"Wait for ferry",reply:""};
}

export function onDeck(x:number,z:number) {
  const u=Math.abs(x),v=Math.abs(z);
  if(v>4.89 || u>18.24 || v>4.89-Math.max(0,u-13.57)*.53) return false;
  if(u<12.18 && v<2.01) return false;
  if(u>12.76 && u<15.64 && v>2.22 && v<3.5) return false;
  if(u>16.54 && u<18.18 && v>1.22 && v<2.56) return false;
  return !columns.some(a=>Math.abs(x-a)<.39 && Math.abs(v-3.58)<.49);
}

function move(t:Sailing,street:StreetSession,dt:number,city:World) {
  const down=(key:string)=>Number(street.keys.has(key));
  const f=down("w")+down("arrowup")-down("s")-down("arrowdown"),r=down("d")-down("a");
  const c=Math.cos(street.pose!.heading),s=Math.sin(street.pose!.heading);
  const distance=Math.min(dt,.1)*(down("shift") ? 4:2.32)/Math.max(1,Math.hypot(f,r));
  const u=t.u+distance*(-f*c+r*s),v=t.v+distance*(-f*s-r*c);
  const clear=(x:number,z:number)=>onDeck(x,z) && !city.deckBlocked(t.boat.x+x,t.boat.z+z,.29);
  const oldU=t.u,oldV=t.v;
  if(clear(u,t.v)) t.u=u;
  if(clear(t.u,v)) t.v=v;
  t.walking=t.u!==oldU || t.v!==oldV;
}

function chat(t:Sailing,coffee:boolean,song:string) {
  if(!t.greeted && coffee) return "Keep a hand on that cup when we pull in. I lost a whole cold brew yesterday.";
  if(!t.greeted && weather()==="Rain") return "Come under the canopy! We'll both be drenched by the time we dock.";
  if(weather()==="Fog") return "Hear that low note? Our pilot sounds the horn before we leave the pier.";
  if(t.boat.x> -790 && t.boat.x< -621) return "That's the river mouth. My sister rows for the Ospreys, up by the red bridge.";
  if(t.boat.to===ports[1]) return "The band's playing "+song+". Ask at the mixing desk if you want an encore.";
  return "Look for the wheel. I counted twelve boats from the top before I had to close my eyes.";
}

export const ferrySpeaker=(s?:Sailing)=>s?.words ? mae:undefined;
const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;

function view(t:Sailing,street:StreetSession,camera:PerspectiveCamera,city:World,dt:number) {
  const p=street.pose!,b=t.boat;
  if(street.changeSeat) {
    street.changeSeat=false;
    t.view=(t.view+1)%3;
    p.heading=[Math.PI-.16,-Math.PI*.78,-1.08][t.view];
    p.pitch=[-.09,-.08,.32][t.view];
    street.keys.clear();
  }
  t.walking=false;
  if(!t.view) move(t,street,dt,city);
  Object.assign(p,{x:b.x+t.u,z:b.z+t.v,height:b.y});
  if(t.view===2) {
    p.pitch=Math.max(.18,Math.min(1.19,p.pitch));
    const r=Math.max(30,31.5/camera.aspect);
    camera.position.set((b.x+r*Math.cos(p.pitch)*Math.cos(p.heading))*scale,
      ground+(2.98+r*Math.sin(p.pitch))*scale,(b.z+r*Math.cos(p.pitch)*Math.sin(p.heading))*scale);
    camera.lookAt(b.x*scale,ground+(b.y+2.23)*scale,b.z*scale);
  } else {
    const x=t.view ? b.x+10.12:p.x;
    const z=t.view ? b.z+2.45:p.z;
    camera.position.set(x*scale,ground+(p.height+(t.view ? 7.57:1.72))*scale,z*scale);
    camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
  }
}

export function rideFerry(street:StreetSession,camera:PerspectiveCamera,city:World,dt:number) {
  const p=street.pose!,waiting=street.waitFerry,port=waiting??street.encounter?.port;
  if(!street.sailing && !street.joinFerry && !waiting && !(port && street.action)) return false;
  const boat=passage(city.seconds);
  if(!street.sailing) {
    const quick=street.joinFerry;
    street.joinFerry=false;
    if(!quick && (!port || street.chat || street.brewing || !atStreetLevel(p.height) || atPort(p)!==port)) {
      street.waitFerry=undefined;
      return false;
    }
    const cancel=waiting && street.action;
    street.action=street.changeSeat=street.taxiMenu=false;
    street.rank=street.reply=street.waitFerry=undefined;
    street.keys.clear();
    if(cancel) return false;
    if(!quick && port && (boat.from!==port || !boat.open)) {
      if(!waiting) Object.assign(p,{x:port.x,z:port.z+1.67,heading:Math.PI/2,pitch:.092});
      street.waitFerry=port;
      street.encounter={...sailingNotice(port,city.seconds),action:"Stop waiting"};
      camera.position.set(p.x*scale,ground+(pier.deck+1.77)*scale,p.z*scale);
      camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
      return true;
    }
    street.sailing={u:-3.1,v:3.09,view:quick ? 2:0,walking:false,boat};
    p.heading=quick ? -1.08:Math.PI-.16;
    p.pitch=quick ? .32:-.09;
    city.ding();
  }
  const t=street.sailing;
  t.boat=boat;
  street.encounter=street.rank=undefined;
  const action=street.action;
  street.action=false;
  if(action && !boat.open) {
    t.request=t.request ? undefined:boat.t<dwell/2 ? boat.from:boat.to;
    if(t.request) city.ding();
  }
  if(boat.open && (action || t.request===boat.from)) {
    const {x,z}=boat.from;
    const spot=[0,.95,-.95,1.95,-1.95].find(u=>!city.blocked(x+u,z,0,.35));
    if(spot!==undefined) {
      Object.assign(p,{x:x+spot,z,height:0,heading:-Math.PI/2,pitch:.02});
      street.sailing=undefined;
      street.changeSeat=false;
      street.keys.clear();
      city.ding();
      return false;
    }
    t.request=boat.from;
  }
  if(t.until && city.seconds>t.until) t.words=undefined;
  if(t.talk && !t.words) {
    t.words=chat(t,street.carrying,city.broadcast.track.title);
    t.greeted=true;
    t.until=city.seconds+6;
    if(t.view!==0) {
      t.view=0; t.u=-3.1; t.v=3.09;
    }
    p.heading=Math.atan2(t.v-2.42,t.u-1.97);
    p.pitch=-.062;
  }
  t.talk=false;
  view(t,street,camera,city,dt);
  return true;
}
