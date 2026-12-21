import {hearth,floorY,ember,worldPoint} from "../sites";

export const height=floorY(ember,ember.levels);
export const seats=[-2.16,0,2.16],chair=8.1,plate=8.996,grill=9.693,chef=10.384;
export const spot=(x:number,z:number)=>worldPoint(ember,x+hearth.entry,z+hearth.centre);
export const grillStop={u:hearth.entry+7,v:hearth.centre};

export function grillBlocked(u:number,v:number,r:number){
  const x=u-hearth.entry,z=Math.abs(v-hearth.centre);
  if(x<.422+r && z>hearth.door-.14-r)return true;
  if(z>4.4-r || x>8.597-r)return true;
  if(z>2.628-r && (x<2.36+r || Math.abs(x-5.553)<1.318+r || x>7.51-r))return true;
  return seats.some(d=>Math.abs(x-chair)<.375+r && Math.abs(z-d)<.37+r);
}
