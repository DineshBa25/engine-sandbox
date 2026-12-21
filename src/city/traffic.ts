import { home, type Pose } from "./plan";
import { validRoad, type RoadFrame } from "./roadFrame";
import type { CitySnapshot } from "./world";
import type { Jet } from "../aircraft/jet/flight";

export type Vehicle = keyof typeof home;
export const cityEntry = new URLSearchParams(location.search).has("city");
const channelName = "port-alder.v1";
type TrafficFrame = Pick<CitySnapshot,"seconds"|"data"> & Partial<CitySnapshot>;
function valid(p: Pose) {
  return p && [p.x,p.z,p.heading,p.height,p.pitch,p.bank].every(Number.isFinite);
}

function read(vehicle: Vehicle): Pose {
  try {
    const p = JSON.parse(localStorage.getItem(channelName + "." + vehicle) || "null");
    if (valid(p)) return p;
  } catch { /* Private browsing can disable storage. */ }
  return home[vehicle];
}

export const positions = { truck: read("truck"), plane: read("plane") };
export const lastSeen = { truck: 0, plane: 0 };

// Share live poses across same-origin simulator tabs; retain the last pose
// across full page navigations, without sending any flight data off-device.
export function connect(vehicle: Vehicle) {
  const other = vehicle === "truck" ? "plane" : "truck";
  const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(channelName) : null;
  let lastSend = -Infinity;
  let lastTraffic = -Infinity;
  let frame:TrafficFrame|undefined;
  let road:RoadFrame|undefined;
  let lastSave = -Infinity;
  let active = false;
  let remoteJet:Jet|undefined;
  let flyingJet=false;
  function save() {
    if (!active || flyingJet) return;
    try {
      localStorage.setItem(channelName + "." + vehicle,JSON.stringify(positions[vehicle]));
    } catch { /* The live channel works independently. */ }
  }
  if (channel) channel.onmessage = ({data}) => {
    if (data?.vehicle === other && valid(data.pose)) {
      positions[other] = data.pose;
      lastSeen[other] = Date.now();
      if(other==="plane"){
        const j=data.jet as Jet|undefined;
        remoteJet=j && valid(j) && Array.isArray(j.engines) && j.engines.length===2 &&
          j.engines.every(e=>e && Number.isFinite(e.n1+e.n2)) && Number.isFinite(j.speed+j.climb) ? j:undefined;
      }
      if (other==="truck") road=validRoad(data.road) ? data.road:undefined;
      if (other==="truck" && Number.isFinite(data.frame?.seconds) && data.frame.data instanceof Float32Array) {
        frame=data.frame;
      }
    }
  };
  window.addEventListener("pagehide",save);
  function takeFrame() {
    const pending=frame;
    frame=undefined;
    return pending;
  }
  function publish(p: Pose, snapshot:()=>TrafficFrame, capture?:()=>RoadFrame,jet?:Jet) {
    flyingJet=!!jet;
    const {x,z,height,heading,bank,pitch} = p;
    positions[vehicle] = {x,z,height,heading,bank,pitch};
    active = true;
    const now = performance.now();
    if (now-lastSend >= 50) {
      const live=vehicle==="truck" && Date.now()-lastSeen.plane<1800;
      const shared=live && now-lastTraffic>=140;
      const frame=shared ? snapshot():undefined;
      if (shared) lastTraffic=now;
      channel?.postMessage({vehicle,pose:positions[vehicle],frame,jet,road:live ? capture?.():undefined});
      lastSend = now;
    }
    if (now-lastSave > 1000) {
      save();
      lastSave = now;
    }
  }
  function pause() {
    save();
    active = false;
  }
  function dispose() {
    pause();
    channel?.close();
    window.removeEventListener("pagehide",save);
  }
  // Poses persist for the parked vehicle. Occupants and moving parts do not.
  return { publish, takeFrame, pause, dispose,
    get jet(){
      if(remoteJet && Date.now()-lastSeen.plane>3000){
        positions.plane=read("plane");
        remoteJet=undefined;
      }
      return remoteJet;
    },
    get road(){ return Date.now()-lastSeen.truck<3000 ? road:undefined; } };
}
