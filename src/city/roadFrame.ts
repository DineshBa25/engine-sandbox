import type * as T from "three";
import type { DrivetrainTelemetry } from "../engine";
import type { RoadMotion } from "../components/powertrain/roadMotion";
import { roadBodies, type RoadModel } from "./fleet/specs";
import { isLatch, type Latch } from "../components/powertrain/integra/latches";
import type { StreetSession } from "./walk";
import { deckHeight, type Point } from "./plan";
import { service, validDrink, type Drink, type Service } from "./coffee";
import { insideCafe, room } from "./cafe/plan";
import { insideBooks, store } from "./books/plan";
import { locals, railSpeaker } from "./rail/talk";
import { busSpeaker } from "./bus/ride";
import { ferrySpeaker } from "./ferry/ride";
import { mae } from "./ferry/passengers";
import { validPassenger } from "./bus/line";

type Pedestrian=Point & {height:number;facing:number;walking:boolean;running:boolean;coffee:boolean;drink?:Drink;seated?:boolean;book?:boolean};
export type RoadFrame={
  kind:RoadModel; paint:string; seated:boolean; walker?:Pedestrian; open?:Latch;
  beam?:import("./fleet/lamps").BeamMode;
  velocity:number; wipe?:number; glassWater?:number; order?:Service; speaker?:number; roofOpen?:boolean;
  spin:number[]; leftSteer:number; rightSteer:number; steer:number;
  brake:boolean; reverse:boolean; left:boolean; right:boolean; phase:number;
};

export function roadVelocity(state:DrivetrainTelemetry) {
  return state.vehicleSpeed*(state.rollingGear==="R" ? -1:1);
}

// Across the channel the order is always FL, FR, RL, RR. Full drivetrain
// wheels rotate around a separate steering pivot; fleet hubs do both.
export function corner(p:Pick<T.Vector3,"x"|"z">) {
  return (p.x<0 ? 0:2)+(p.z>0 ? 0:1);
}

export function captureRoad(kind:RoadModel,paint:string,wheels:T.Object3D[],motion:RoadMotion,street:StreetSession) {
  const ordered:T.Object3D[]=[];
  for(const wheel of wheels) {
    const hub=kind==="integra" || kind==="sierra" ? wheel.parent!:wheel;
    ordered[corner(hub.position)]=wheel;
  }
  let last:Pedestrian|undefined;
  return (state:DrivetrainTelemetry,wipe?:number,glassWater?:number):RoadFrame=>{
    const eye=street.spotter?.returnTo??street.pose;
    let walker:Pedestrian|undefined;
    if(eye && !street.trip && !street.cycle && !street.bus && !street.transit && !street.ride?.boarded && !street.match) {
      const {x,z,heading}=eye;
      const height=eye.height || (insideCafe(eye) ? room.floor:insideBooks(eye) ? store.floor:deckHeight(x,z) || .02);
      const seated=!!street.seat;
      const can=street.market.basket?.till===undefined ? street.market.held:undefined;
      const walking=street.sailing?.walking ?? (!!last && !seated && !street.loan.reading && Math.hypot(last.x-x,last.z-z)>.001);
      walker={x,z,height,seated,facing:(street.seat?.heading??heading)+Math.PI,walking,running:walking && street.keys.has("shift"),
        book:street.loan.reading || undefined,coffee:(street.carrying || !!can) && !street.loan.reading,drink:street.carrying ? street.drink:can};
    }
    last=walker;
    const {left,right,phase}=street.indicators;
    return {kind,paint,beam:street.headlights.mode(kind,state.running),seated:!eye,walker,open:walker && street.inspection.open,velocity:eye ? 0:roadVelocity(state),wipe,
      glassWater,order:service(street.pending),speaker:railSpeaker(street.transit)??busSpeaker(street.bus)??ferrySpeaker(street.sailing),
      roofOpen:kind==="integra" && street.roofOpen || undefined,
      spin:ordered.map(w=>w.rotation.z),leftSteer:motion.left.steer,rightSteer:motion.right.steer,steer:motion.steer,
      brake:!eye && state.brake>2,reverse:!eye && state.transmission==="R",left,right,phase};
  };
}

export function validRoad(s:RoadFrame) {
  if(!s || typeof s.kind!=="string" || !Object.prototype.hasOwnProperty.call(roadBodies,s.kind) ||
      typeof s.paint!=="string" || !/^(?:[0-9a-f]{6})?$/i.test(s.paint) ||
      !Array.isArray(s.spin) || s.spin.length!==4 || ![...s.spin,s.leftSteer,s.rightSteer,s.steer,s.velocity].every(Number.isFinite) ||
      ![0,1,2,3].includes(s.phase) || ![s.seated,s.brake,s.reverse,s.left,s.right].every(b=>typeof b==="boolean")) return false;
  if(s.beam!==undefined && !["auto","low","high","fog"].includes(s.beam))return false;
  if(s.open!==undefined && (!s.walker || !isLatch(s.open) ||
    s.kind!=="integra" && !(s.kind==="sierra" && s.open.endsWith("Door")))) return false;
  if(s.wipe!==undefined && (!Number.isFinite(s.wipe) || s.wipe<0 || s.wipe>=1)) return false;
  if(s.glassWater!==undefined && (!Number.isFinite(s.glassWater) || s.glassWater<0 || s.glassWater>1))return false;
  if(s.speaker!==undefined && s.speaker!==mae && !locals.some(r=>r.id===s.speaker) && !validPassenger(s.speaker)) return false;
  if(s.roofOpen!==undefined && (s.kind!=="integra" || typeof s.roofOpen!=="boolean")) return false;
  const o=s.order;
  if(o!==undefined && (!o || !validDrink(o.drink) || ![o.x,o.z,o.progress].every(Number.isFinite) ||
    o.progress<0 || o.progress>1)) return false;
  const w=s.walker;
  return w===undefined || (!!w && !s.seated && (w.drink===undefined || validDrink(w.drink)) && [w.x,w.z,w.height,w.facing].every(Number.isFinite)
    && (w.seated===undefined || typeof w.seated==="boolean" && !(w.seated && (w.walking || w.running)))
    && (w.book===undefined || typeof w.book==="boolean" && !(w.book && (w.walking || w.running || w.coffee)))
    && [w.walking,w.running,w.coffee].every(b=>typeof b==="boolean"));
}
