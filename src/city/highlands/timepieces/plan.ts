import type {PerspectiveCamera} from "three";
import {vehicleLayout,unitsPerMetre as scale} from "../../../components/powertrain/layout";
import {lodge} from "../route";

export const table={x:23.12,z:-11.62};
export const stool={x:22.286,z:table.z};
export const seat={x:lodge.x+stool.x,z:lodge.z+stool.z};
export const tray={x:table.x-.094,y:1.11,z:table.z,tilt:.81};
export const pieces=[
  {title:"Regatta",detail:"Marine steel / 200 m",strap:"#162a33",metal:"#bfcacd",dial:"#006a76",type:"diver"},
  {title:"Solstice",detail:"Rose gold / Moon phase",strap:"#74311f",metal:"#e5a373",dial:"#142343",type:"moon"},
  {title:"Hillclimb",detail:"Panda dial / Tachymeter",strap:"#2b2525",metal:"#b1b9bc",dial:"#f7ead0",type:"race"},
] as const;
export type Piece=typeof pieces[number];
export const offset=(i:number)=>(i-1)*.154;

// Centre a physical watch, not a second scene or a replacement illustration.
// The portrait crop must leave room for the crown, and the top and bottom HUD.
export function lens(i:number,aspect:number){
  if(i<0)return Math.max(55,2*Math.atan(.453/aspect)*180/Math.PI);
  return 2*Math.atan(Math.max(.058,.041/aspect)/.366)*180/Math.PI;
}
export function inspect(camera:PerspectiveCamera,level:number,i:number){
  const z=tray.z+offset(i);
  const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+level*scale;
  const dx=.381*Math.cos(tray.tilt),dy=.381*Math.sin(tray.tilt);
  camera.position.set((lodge.x+tray.x-dx)*scale,ground+(tray.y+dy)*scale,(lodge.z+z)*scale);
  camera.rotation.set(-tray.tilt,-Math.PI/2,0,"YXZ");
}
