import {club,floorY,regent,worldPoint} from "../sites";

export const songbook={u:club.entry+2,v:club.centre-1};
export const height=floorY(regent,regent.levels);
export const spot=(x:number,z:number)=>worldPoint(regent,club.entry+x,club.centre+z);
export const stage=11.18;
export const jukebox={x:1.54,z:-2.74};
export const booths=[4.66,8.34];
export const barSeats=[2.11,3.36,4.61,7.1,8.35,9.6];

export function clubBlocked(u:number,v:number,r:number) {
  const x=u-club.entry,z=v-club.centre;
  if(x<.56+r && Math.abs(z)>club.door-.14-r)return true;
  if(x>stage-r || Math.abs(z)>club.half-.29-r)return true;
  if(Math.abs(x-jukebox.x)<.64+r && Math.abs(z-jukebox.z)<.425+r)return true;
  if(z>4.04-r || barSeats.some(s=>Math.hypot(s-x,3.31-z)<.29+r))return true;
  if(z< -5.64+r || Math.hypot(x-1.54,z+4.96)<.65+r)return true;
  return booths.some(a=>Math.abs(x-a)<1.38+r && z< -2.45+r ||
    Math.hypot(x-a,z+2.72)<.518+r);
}
