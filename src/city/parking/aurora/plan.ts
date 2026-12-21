import {aurora,dome,floorY,worldPoint} from "../sites";

export const height=floorY(aurora,aurora.levels);
export const skyStop={u:dome.entry+4.62,v:dome.centre};
export const centre=7.497,radius=7.032,plinth=10.782;
export const spot=(x:number,z:number)=>worldPoint(aurora,x+dome.entry,z+dome.centre);
export const recliners=[4.62,7.62].flatMap(x=>[-3.28,-1.611,1.611,3.28].map(z=>({x,z})));

export function domeBlocked(u:number,v:number,r:number) {
  const x=u-dome.entry,z=v-dome.centre;
  if(x<2 && Math.abs(z)>1.964-r)return true;
  if(x>=2 && Math.hypot(x-centre,z)>radius-.337-r)return true;
  if(Math.hypot(x-plinth,z)<1.12+r)return true;
  return recliners.some(a=>Math.abs(a.x-x)<1.02+r && Math.abs(a.z-z)<.679+r);
}
