import {circuit,floorY,villa,worldPoint} from "../sites";

export const table={x:6.17,y:.932,halfWidth:1.872,halfDepth:1.142};
export const seat=table.x-2.084;
export const height=floorY(villa,1);
export const raceStop={u:circuit.entry+seat-1.019,v:circuit.centre};
export const point=(x:number,z:number)=>worldPoint(villa,x+circuit.entry,z+circuit.centre);

export function circuitBlocked(u:number,v:number,r:number){
  const x=u-circuit.entry,z=Math.abs(v-circuit.centre);
  if(x<.73+r && z>circuit.door-.14-r)return true;
  if(x>11.557-r || z>4.57-r)return true;
  if(z>3.53-r && (x<2.611+r || x>10.18-r))return true;
  if(Math.abs(x-seat)<.498+r && z<.492+r)return true;
  return Math.abs(x-table.x)<table.halfDepth+.038+r && z<table.halfWidth+.036+r;
}
