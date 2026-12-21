import {lobbyFace} from "../parking/cabPlan";
import type {Pose} from "../plan";

export type Tower={x:number;face:number;side:number;floor:number;half:number;style:number};
export const headroom=5.6,depth=29,upFace=24.331;
export const studios=["Alder Architects","Maritime Works","Cassia Design","Aria Research"];
export const subjects=["City model","Research vessel","Ceramic garden","Flight lab"];
export const conferenceSeat={x:-10.472,z:20.863+1.663};
export const deskX=10.467,deskPitch=2.182,chairOffset=1.627;
export const deskZ=(wing:number)=>depth*.5+wing*6.716;
export function point(o:Tower,x:number,z:number){
  return {x:o.x-o.side*x,z:o.face-o.side*z};
}
export function landing(o:Tower,up:boolean){
  return {...point(o,0,(up ? upFace:lobbyFace)-1.234),height:up ? o.floor:0,heading:-o.side*Math.PI/2,pitch:0};
}
export function inside(o:Tower,x:number,z:number,y:number){
  const d=(o.face-z)*o.side;
  return Math.abs(y-o.floor)<.33 && Math.abs(o.x-x)<o.half && d>0 && d<depth;
}
export function officeGuide(o:Tower,p:Pose){
  const q=landing(o,true),d=Math.hypot(q.x-p.x,q.z-p.z);
  return studios[o.style]+" / Lobby lift / "+Math.round(d)+" m";
}
