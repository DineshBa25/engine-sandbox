import { atStreetLevel } from "../paving";
import type { Pose } from "../plan";
import type { StreetSession } from "../walk";
import { exchange, trail } from "./trail";

export type Album={
  photos:Map<number,string>;
  shutter:boolean;
  last?:number;
  reviewing?:number;
  start:boolean;
  error?:string;
};
export const newAlbum=():Album=>({photos:new Map(),shutter:false,start:false});

// On a portrait screen, ease into a wider lens when looking at a print.
// Keep the normal walk lens when looking down the street or away from it.
export function streetLens(p:Pose,aspect:number) {
  if(aspect>=1.39 || !atStreetLevel(p.height) || Math.abs(p.x-exchange-10)>5.6) return 72;
  const clamp=(v:number)=>Math.max(0,Math.min(v,1));
  const look=clamp((-Math.cos(p.heading)-.5)*2);
  const distance=Math.min(...trail.map(t=>Math.abs(p.z-t.z)));
  const near=clamp((7-distance)/4);
  const edge=clamp((5.6-Math.abs(p.x-exchange-10))/3);
  const angle=Math.min(134,2*Math.atan(1.01/aspect)*180/Math.PI);
  return 72+(angle-72)*look*near*edge;
}

export function viewfinder(p:Pose) {
  if(!atStreetLevel(p.height) || p.x<exchange+7.9 || p.x>exchange+12.7 || p.z>-331 || p.z< -604) return;
  const piece=trail.find(t=>Math.abs(p.z-t.z)<3.81);
  if(!piece) return;
  const depth=exchange+13.6-p.x;
  const offset=piece.z-p.z;
  const bearing=Math.atan2(offset,depth);
  const aim=p.heading+Math.PI-bearing;
  // Require the subject, rather than the road or the wall around the corner.
  const framed=depth>=2.44 && Math.abs(offset)<2.15 && Math.cos(aim)>.951 && Math.abs(p.pitch)<.28;
  const guide=depth<2.44 ? "Step back toward the curb":
    Math.abs(offset)>=2.15 ? "Centre yourself on the mural":!framed ? "Drag to face the mural":"";
  return {piece,framed,guide};
}

export function photoWalk(s:StreetSession) {
  const p=s.pose;
  if(!p || s.chat || s.loan.quiz || s.loan.reading || s.taxiMenu || s.trip || s.cycle || s.bus || s.transit ||
     s.inspection.reach || s.waitBus || s.tower || s.spectator || s.spotter || s.fetch || s.match || s.ride || s.seat) return;
  const v=viewfinder(p);
  const {photos}=s.album;
  if(!v && (!photos.size || p.x<exchange+7.65 || p.x>exchange+12.81 || p.z< -604 || p.z> -331)) return;
  const next=trail.find(t=>!photos.has(t.index));
  const distance=next ? Math.ceil(Math.abs(p.z-next.z)):0;
  const heading=next && p.z<next.z ? "west":"east";
  const hint=next ? next.name+" / "+distance+" m "+heading:"All six photographed";
  return {v,hint};
}

export function shoot(s:StreetSession,source:HTMLCanvasElement) {
  const album=s.album;
  album.shutter=false;
  const view=photoWalk(s)?.v;
  if(!view?.framed || !source.width || !source.height || album.reviewing!==undefined) return;
  // Read the just-rendered WebGL frame, not the React overlay. Downsample just
  // this one frame instead of preserving the full drawing buffer while driving.
  const film=document.createElement("canvas");
  const scale=Math.min(1,1440/Math.max(source.width,source.height));
  film.width=Math.round(source.width*scale);
  film.height=Math.round(source.height*scale);
  const ctx=film.getContext("2d");
  if(!ctx) {album.error="Camera unavailable";return;}
  try {
    ctx.drawImage(source,0,0,film.width,film.height);
    const data=film.toDataURL("image/jpeg",.91);
    if(data==="data:,") throw new Error();
    album.photos.set(view.piece.index,data);
    album.last=view.piece.index;
    album.error=undefined;
  } catch {
    album.error="Couldn't take this shot. Try again.";
  }
}
