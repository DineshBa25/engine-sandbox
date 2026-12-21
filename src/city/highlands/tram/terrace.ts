import type * as T from "three";
import type {Pose} from "../../plan";
import {lodge} from "../route";
import {bearing,at,run,cable,platformClearance} from "./line";

export const scope={u:-8.118,v:-5.953};
export const tables=[-1.45,3.81,9.14];
const origin=at(run+scope.u,scope.v);
export const peakLens={
  ...origin,height:cable(run)-platformClearance,heading:Math.atan2(origin.z-lodge.z,origin.x-lodge.x),
  pitch:-.204,name:"Summit / brass telescope",line:"Find the Glasshouse beyond the lake."
};

export type Deck={u:number;v:number};
export function canStand(u:number,v:number){
  const side=Math.abs(v);
  if(u< -8.027 || u>13.64 || side>9.971 || u<6.377 && side<4.765)return false;
  if(Math.hypot(u-scope.u,v-scope.v)<.633)return false;
  if(Math.hypot(u-12.3,side-6.92)<.472)return false;
  if((Math.abs(Math.abs(u)-4.52)<.663 || Math.abs(u)<1.542) && side<5.486)return false;
  if(side>5.874 && side<8.474 && tables.some(t=>Math.abs(t-u)<1.83))return false;
  return true;
}

// Move in the station frame. Resolve the two directions independently
// to slide along the safety rails instead of sticking to the edge.
export function walkDeck(deck:Deck,p:Pose,keys:Set<string>,dt:number){
  const down=(k:string)=>Number(keys.has(k));
  const f=down("w")+down("arrowup")-down("s")-down("arrowdown"),r=down("d")-down("a");
  const speed=(keys.has("shift") ? 4.6:2.35)/Math.max(1,Math.hypot(f,r));
  const a=p.heading-bearing;
  const u=deck.u+dt*speed*(-f*Math.cos(a)+r*Math.sin(a));
  const v=deck.v+dt*speed*(-f*Math.sin(a)-r*Math.cos(a));
  if(canStand(u,deck.v))deck.u=u;
  if(canStand(deck.u,v))deck.v=v;
  Object.assign(p,at(run+deck.u,deck.v),{height:peakLens.height});
}

export function survey(camera:T.PerspectiveCamera,p:Pose,scale:number,ground:number){
  camera.position.set(p.x*scale,ground+(p.height+1.732)*scale,p.z*scale);
  camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
}
