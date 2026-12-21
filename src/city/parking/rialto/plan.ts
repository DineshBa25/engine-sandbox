import {alley,floorY,rialto,worldPoint} from "../sites";

export const height=floorY(rialto,rialto.levels);
export const lanes=[-3.92,0,3.92];
export const spot=(x:number,z:number)=>worldPoint(rialto,x+alley.entry,z+alley.centre);
export const seat=3.29,rail=4.87,head=12.78;
export const bowlStop={u:alley.entry+2,v:alley.centre};

export function alleyBlocked(u:number,v:number,r:number){
  const x=u-alley.entry,z=v-alley.centre;
  if(x<.32+r && Math.abs(z)>alley.door-.102-r)return true;
  if(x>rail-r || Math.abs(z)>6.248-r)return true;
  if(x<1.21+r && Math.abs(z)>2.632-r)return true;
  return lanes.some(d=>Math.abs(x-seat)<.46+r && Math.abs(z-d)<.562+r ||
    Math.abs(x-3.754)<.93+r && Math.abs(z-d-1.453)<.364+r);
}
