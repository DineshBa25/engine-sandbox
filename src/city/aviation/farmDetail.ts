import * as T from "three";
import {cameraPartition,partition} from "../partition";
import type {cityView} from "../visibility";

export type FarmDetail=(mesh:T.Mesh,frame?:T.Object3D,sway?:number,cell?:number|"shared")=>void;

// The garden, stand and occupied house use one index buffer per batch.
// Keep every intersecting triangle in the same draw, including the view
// behind the car. Repeated buildings need a private index per site.
export function farmDetail(view:ReturnType<typeof cityView>,queue:(()=>void)[]):FarmDetail{
  const box=new T.Box3();
  return (mesh,frame=mesh,sway=0,cell=0)=>{
    // Builders emit neighboring boards, beds and furnishings in runs.
    // Preserve the original order where overlapping edges tie in depth.
    let triangle=0;
    const run=()=>Math.floor(triangle++/96);
    const bounds=(local:T.Box3)=>{
      box.copy(local);
      // The rooms move between eight sites. Some face the opposite road.
      if(frame.scale.z<0){
        box.min.z=-local.max.z;
        box.max.z=-local.min.z;
      }
      if(sway)box.expandByScalar(sway);
      return box.translate(frame.position);
    };
    // The distance pass resets visibility before each camera pass.
    if(cell==="shared"){
      // Only the triangle selection differs between these sites. Share
      // all vertex data, including the local coordinates used for wind.
      const pattern=mesh.geometry;
      const own=new T.BufferGeometry().setIndex(pattern.index);
      for(const [name,data] of Object.entries(pattern.attributes))own.setAttribute(name,data);
      mesh.geometry=own;
      const trim=cameraPartition(mesh,run);
      const mask=(local:T.Box3)=>view.boxMask(bounds(local));
      queue.push(()=>{if(frame.visible)trim(mask);});
      return;
    }
    // Scattered hedges and bridge furniture have no spatial build order.
    const trim=partition(mesh,cell ? v=>Math.floor(v.x/cell)+256*Math.floor(v.z/cell):run);
    const inside=(local:T.Box3)=>view.intersects(bounds(local));
    queue.push(()=>{if(frame.visible)trim(inside);});
  };
}

type Windows={wall:number,centres:number[],half:number,sill:number,head:number};

// Project a box onto an opaque wall from an eye outside it. Min and max
// depth can differ at each corner, so use the wider interval. If the box
// straddles the wall, always retain it (sills, floor lip, etc.).
function through(w:Windows,eye:number,along:number,y:number,far:number,near:number,
  left:number,right:number,low:number,high:number){
  if(near>=w.wall-.01)return true;
  const a=(eye-w.wall)/(eye-far),b=(eye-w.wall)/(eye-near);
  if(y+(high-y)*(high>y ? b:a)<w.sill || y+(low-y)*(low<y ? b:a)>w.head)return false;
  const u=along+(left-along)*(left<along ? b:a)-w.half;
  const v=along+(right-along)*(right>along ? b:a)+w.half;
  for(const centre of w.centres)if(centre>=u && centre<=v)return true;
  return false;
}

// Only static equipment is eligible. Keep the doors, moving fruit and
// lamps independent, including while either camera looks into a room.
export function throughGlass(mesh:T.Mesh,view:ReturnType<typeof cityView>,
  site:{x:number;z:number;level:number},side:Windows,front?:Windows){
  let k=0;
  const trim=partition(mesh,()=>Math.floor(k++/96));
  const offset=new T.Vector3(site.x,site.level,site.z),world=new T.Box3();
  let box:T.Box3,open=false;
  function visible(eye:T.Vector3){
    const x=eye.x-site.x,y=eye.y-site.level,z=eye.z-site.z;
    const {min,max}=box;
    const edge=Math.abs(z);
    if(edge>side.wall+.01 && through(side,edge,x,y,z>0 ? min.z:-max.z,z>0 ? max.z:-min.z,
      min.x,max.x,min.y,max.y))return true;
    if(front && x>front.wall+.01)
      return through(front,x,z,y,min.x,max.x,min.z,max.z,min.y,max.y);
    return edge<=side.wall+.01;
  }
  function include(local:T.Box3){
    if(!view.intersects(world.copy(local).translate(offset)))return false;
    // Keep the slab, full-height posts and trusses at the wall joints.
    // They share edge samples with the outside cladding at grazing angles.
    if(local.min.y<0 || local.max.y>side.head)return true;
    box=local;
    return open || view.fromCamera(visible);
  }
  return (doorOpen:boolean)=>{open=doorOpen;trim(include);};
}
