import {endWall,type Garage} from "./sites";

export const cab=(g:Garage)=>({u:g.private ? 27.52:13,v:endWall(g)-2});
export const throat=.78;
export const doorTrack=.094;
export const lobbyFace=11.283;
export const parkadeFace=-14.18;
// Private landings are measured from the foyer entrance, thermal suite
// centre and front of the penthouse respectively.
export const foyerFace={x:1.594,z:3.042},spaFace=10.405,suiteFace=24.986;

export function landingBlocked(u:number,d:number,r:number){
  return r>.61 || d>1.086-r || Math.abs(u)+r>(d<doorTrack+.178+r ? throat:1.011);
}

export function inLanding(x:number,d:number){
  return Math.abs(x)<1.14 && d>-.94 && d<1.321;
}

export function cabWallBlocked(g:Garage,u:number,v:number,r:number) {
  const centre=cab(g),x=Math.abs(u-centre.u),d=v-centre.v;
  if(x>(g.private ? 4.725:1.61)+r || d<-.085-r)return false;
  if(r>.61 || d>1.408-r)return true;
  return x+r>(d<.24+r ? throat:1.027);
}

export function inCab(g:Garage,u:number,v:number) {
  const centre=cab(g);
  return Math.abs(u-centre.u)<1.09 && v>centre.v-.38 && v<centre.v+1.424;
}
