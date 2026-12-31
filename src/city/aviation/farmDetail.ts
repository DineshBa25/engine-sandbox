import * as T from "three";
import {partition} from "../partition";
import type {cityView} from "../visibility";

export type FarmDetail=(mesh:T.Mesh,frame?:T.Object3D,sway?:number)=>void;

// The garden, stand and occupied house use one index buffer per batch.
// Keep every intersecting triangle in the same draw, including the view
// behind the car. Only register meshes that own their geometry here.
export function farmDetail(view:ReturnType<typeof cityView>,queue:(()=>void)[]):FarmDetail{
  const box=new T.Box3();
  return (mesh,frame=mesh,sway=0)=>{
    // Builders emit neighboring boards, beds and furnishings in runs.
    // Preserve the original order where overlapping edges tie in depth.
    let triangle=0;
    const trim=partition(mesh,()=>Math.floor(triangle++/96));
    const inside=(local:T.Box3)=>{
      box.copy(local);
      // The rooms move between eight sites. Some face the opposite road.
      if(frame.scale.z<0){
        box.min.z=-local.max.z;
        box.max.z=-local.min.z;
      }
      if(sway)box.expandByScalar(sway);
      return view.intersects(box.translate(frame.position));
    };
    // The distance pass sets frame.visible afresh before each camera pass.
    queue.push(()=>{if(frame.visible)trim(inside);});
  };
}
