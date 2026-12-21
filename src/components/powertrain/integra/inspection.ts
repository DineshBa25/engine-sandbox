import type * as T from "three";
import { frameHood, hoodMotion } from "./hood";
import { frameDoors, doorMotion } from "./hinges";
import { frameHatch, hatchMotion } from "./hatch";
import { frameRoof, roofMotion } from "./moonroof";

export const panelViews={ Doors:frameDoors, Hatch:frameHatch, Hood:frameHood, Roof:frameRoof };
export function isPanelView(view:string):view is keyof typeof panelViews {
  return Object.prototype.hasOwnProperty.call(panelViews,view);
}

export function inspection(body:T.Object3D,clips:T.AnimationClip[] = []) {
  const hood=hoodMotion(body,clips.find(a=>a.name==="OpenHood"));
  const doors=doorMotion(body,clips.find(a=>a.name==="OpenDoors"));
  const hatch=hatchMotion(body,clips.find(a=>a.name==="OpenHatch"));
  const roof=roofMotion(body,clips.find(a=>a.name==="OpenRoof"));
  if(!hood && !doors && !hatch && !roof) return;
  return (view:string,dt:number,roofOpen=view==="Roof")=>{
    const a=hood?.(view==="Hood",dt);
    const b=doors?.(view==="Doors" ? true:view,dt);
    const c=hatch?.(view==="Hatch",dt);
    const d=roof?.(roofOpen,dt);
    return a || b || c || d;
  };
}
