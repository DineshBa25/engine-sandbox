import {abyss,floorY,tidewater,worldPoint} from "../sites";

export const height=floorY(tidewater,tidewater.levels);
export const spot=(x:number,z:number)=>worldPoint(tidewater,x+abyss.entry,z+abyss.centre);
export const seats=[-3.14,0,3.14],chair=10.64,consoleX=chair+.979;
export const diveStop={u:abyss.entry+chair-1.19,v:abyss.centre};
export const booths=[2.86,7.2];

export function diveBlocked(u:number,v:number,r:number){
  const x=u-abyss.entry,z=Math.abs(v-abyss.centre);
  if(x<.61+r && z>abyss.door-.1-r)return true;
  if(x>13.95-r || z>6.89-r)return true;
  if(z>4.55-r && (x<9.57+r || x>12.67-r))return true;
  if(x<.93+r && z>1.92-r)return true;
  return seats.some(d=>Math.abs(z-d)<.876+r && x>chair-.553-r && x<consoleX+.284+r);
}
