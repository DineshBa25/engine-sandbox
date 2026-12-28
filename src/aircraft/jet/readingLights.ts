import {cabinFrame} from "./cabinFrame";
import * as T from "three";
import {seatRows,type V} from "./shape";
import type {Jet} from "./flight";
import type {Seat} from "./views";

// One three-lamp passenger service unit per half row. Local X goes
// left to right when looking up from a window, local Z toward the wall.
export const panel={x:-.12,y:4.545,z:1.038,width:.628,depth:.368,pitch:.14,light:-.099,key:-.004};
export const lightRows=[10,24];
export const letters=(side:number)=>side>0 ? "ABC":"DEF";
export const lampX=(column:number)=>(column-1)*panel.pitch;
export const lampBank=(row:number,side:number)=>{
  const pair=lightRows.indexOf(row);
  return pair<0 ? -1:2*pair+Number(side<0);
};
export const seatBank=(seat:Seat)=>lampBank(parseInt(seat),seat.endsWith("A") ? 1:-1);
export const lampBit=(bank:number,column:number)=>bank<0 || column<0 || column>2 ? 0:1<<(3*bank+column);
export const windowColumn=(seat:Seat)=>seat.endsWith("A") ? 0:2;

export function changeLamp(s:Jet,seat:Seat,column=windowColumn(seat)){
  const bit=lampBit(seatBank(seat),column);
  if(!bit || s.failed)return false;
  s.reading^=bit;
  return true;
}

// Sight the panel from the seated passenger, slightly forward of the
// headrest. Fit its nearest corners around the flight and camera bars.
export function readingView(seat:Seat,aspect:number,h:number,hangar:boolean,narrow:boolean){
  const side=seat.endsWith("A") ? 1:-1;
  const eye:V=[seatRows[parseInt(seat)-1]+panel.x,4.066,side*1.55];
  const rise=panel.y-eye[1],reach=Math.abs(eye[2])-panel.z;
  const front=reach-panel.depth/2,back=reach+panel.depth/2;
  const top=Math.atan2(rise+.009,front),bottom=Math.atan2(rise-.043,back);
  const above=hangar ? 5:narrow ? 93:54,below=hangar ? (h<540 ? 106:150):93;
  const {pitch,fov}=cabinFrame(h,above,below,top,bottom,.346/(aspect*Math.hypot(front,rise-.04)));
  const angles:V=[-side*Math.PI/2,pitch,fov];
  return {eye,angles};
}

// The key and its lens are a single target. Transform the ray once into
// aircraft coordinates so a bank or pitch change cannot move the hit zone.
export function hitLamp(ray:T.Ray,seat:Seat){
  if(seatBank(seat)<0 || ray.direction.y<=0)return;
  const t=(panel.y-.008-ray.origin.y)/ray.direction.y;
  if(t<0)return;
  const p=ray.at(t,new T.Vector3());
  const side=seat.endsWith("A") ? 1:-1;
  const u=side*(p.x-seatRows[parseInt(seat)-1]-panel.x),v=side*p.z-panel.z;
  const column=Math.round(u/panel.pitch)+1;
  if(column>=0 && column<=2 && Math.abs(lampX(column)-u)<.066 && v>=panel.light-.068 && v<=panel.key+.052)
    return column;
}
