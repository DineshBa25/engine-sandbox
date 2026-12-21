import type {Model} from "../../fleet/specs";
import {atelier,beacon,floorY,worldPoint,turn} from "../sites";

export const height=floorY(beacon,beacon.levels);
export const spot=(x:number,z:number)=>worldPoint(beacon,atelier.entry+x,atelier.centre+z);
export const consoleStop={u:atelier.entry+2.5,v:atelier.centre};
export const pickup={...worldPoint(beacon,-7,turn+1.68),height,heading:-Math.PI/2};
export const stage={x:7.66,radius:3.19,height:.177};
export const models:Model[]=["carrera","mustang","bronco","miata","mini","runner","camry","prius","sienna"];
export const swatches=[
  ["Paprika","#f55526"],["Port","#940e39"],["Orchid","#985dcb"],["Riviera","#1768ce"],
  ["Glacier","#7bd5db"],["Malachite","#127553"],["Citron","#fbd241"],["Porcelain","#f8f3e8"],
  ["Titanium","#92979c"],["Ink","#20232d"],
] as const;

export function atelierBlocked(u:number,v:number,r:number){
  const x=u-atelier.entry,z=Math.abs(v-atelier.centre);
  if(x<.53+r && z>atelier.door-.15-r)return true;
  if(x>14.06-r || z>6.29-r)return true;
  if(x>2.09-r && x<13.28+r && z>5.87-r)return true;
  if(x>12.99-r && z<3.33+r)return true;
  if((x<2.28+r || x>12.95-r) && z>5.2-r)return true;
  return Math.hypot(x-stage.x,z)<stage.radius+r;
}
