import * as T from "three";
import {flight,skyFlight,roofEdge,rooftop} from "../floors";

const partitions=[
  // Opaque partitions, with the door openings left out. Each rectangle
  // is laid out in local metres, not camera coordinates.
  ...[-5.1,5.1].flatMap(z=>[[z,0,10,0,3.97],[z,14,24,0,3.97]]),
  ...[-5.12,5.12].flatMap(z=>[[z,1.5,10.5,4.48,8.31],[z,14.8,20.8,4.48,8.31]]),
];
const floors=[
  {height:4.19,opening:flight,left:-1.4,right:25.4,back:-16,front:16},
  {height:rooftop-.128,opening:skyFlight,left:roofEdge.left,right:roofEdge.right,back:roofEdge.near,front:roofEdge.far},
];
const boxCorners=Array.from({length:8},(_,i)=>[i&1,(i>>1)&1,i>>2]);
export const vanity={x:17.616,z:-5.346};

export function occluded(eye:T.Vector3,box:T.Box3) {
  const {min,max}=box;
  // The stairwell is a hole in the floor. Keep a conservative envelope
  // around it: the upper salon is visible as you come up the flight.
  for(const {height:floor,opening,left:l,right:r,back,front} of floors){
    if(!((eye.y<floor && min.y>floor)||(eye.y>floor && max.y<floor)))continue;
    let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity;
    for(const [i,j,k] of boxCorners){
      const f=(floor-eye.y)/((j ? max.y:min.y)-eye.y);
      const x=eye.x+f*((i ? max.x:min.x)-eye.x);
      const z=eye.z+f*((k ? max.z:min.z)-eye.z);
      left=Math.min(left,x);right=Math.max(right,x);
      near=Math.min(near,z);far=Math.max(far,z);
    }
    if(left>l && right<r && far<front && near>back &&
      (right<opening.start || left>opening.end || far<opening.z-opening.width/2 || near>opening.z+opening.width/2))
      return true;
  }
  for(const [z,l,r,base,top] of partitions) {
    if(!(eye.z<z && min.z>z || eye.z>z && max.z<z))continue;
    const f=(z-eye.z)/(min.z-eye.z),g=(z-eye.z)/(max.z-eye.z);
    const inside=(t:number)=>eye.x+t*(min.x-eye.x)>l && eye.x+t*(max.x-eye.x)<r &&
      eye.y+t*(min.y-eye.y)>base && eye.y+t*(max.y-eye.y)<top;
    if(inside(f)&&inside(g))return true;
  }
  return false;
}

// Batch small objects by spatial cell without adding a draw per cell. Use
// the full triangle bounds, not the cell edges, to keep long boards intact.
function partition(mesh:T.Mesh) {
  const g=mesh.geometry,p=g.attributes.position;
  const source=g.index?.array, count=source?.length ?? p.count;
  const cells=new Map<number,{box:T.Box3;indices:number[];shown:boolean}>();
  const v=new T.Vector3();
  for(let i=0;i<count;i+=3) {
    v.fromBufferAttribute(p,source?.[i] ?? i);
    const key=Math.floor(v.x/2.6)+128*Math.floor(v.z/2.6)+16384*Math.floor(v.y/2.18);
    let cell=cells.get(key);
    if(!cell)cells.set(key,cell={box:new T.Box3(),indices:[],shown:true});
    for(let j=i;j<i+3;j++){
      const vertex=source?.[j] ?? j;
      cell.indices.push(vertex);
      cell.box.expandByPoint(v.fromBufferAttribute(p,vertex));
    }
  }
  const groups=Array.from(cells.values());
  const index=new T.BufferAttribute(p.count<65535 ? new Uint16Array(count):new Uint32Array(count),1);
  index.setUsage(T.DynamicDrawUsage);
  g.setIndex(index);
  function upload() {
    let offset=0;
    for(const cell of groups)if(cell.shown) {
      index.array.set(cell.indices,offset);
      offset+=cell.indices.length;
    }
    g.setDrawRange(0,offset);
    if(!offset)return;
    index.clearUpdateRanges();
    index.addUpdateRange(0,offset);
    index.needsUpdate=true;
  }
  upload();
  return (visible:(box:T.Box3)=>boolean)=>{
    let dirty=false;
    for(const cell of groups){
      const shown=visible(cell.box);
      if(cell.shown!==shown){dirty=true;cell.shown=shown;}
    }
    if(dirty)upload();
    mesh.visible=g.drawRange.count>0;
  };
}

// Only static, non-shadow-casting decor is eligible. Switches, sound,
// collisions and simulation keep running even behind closed walls.
export function roomView(root:T.Group) {
  const clip=new T.Matrix4(),eye=new T.Vector3(),frustum=new T.Frustum();
  const entries:ReturnType<typeof partition>[]=[];
  function track(mesh:T.Mesh) {
    entries.push(partition(mesh));
    return mesh;
  }
  const suite=new T.Box3(new T.Vector3(12,0,-15.3),new T.Vector3(24.4,3.98,-5));
  const glass=new T.Box3(new T.Vector3(vanity.x-1.7,1.43,vanity.z-.02),new T.Vector3(vanity.x+1.7,2.98,vanity.z+.02));
  let reflector:T.Mesh|undefined;
  function mirror(mesh:T.Mesh) {
    reflector=mesh;
    mesh.visible=false;
  }
  // Keep furniture behind the observer in the index buffer while it is
  // in the mirrors. The reflection camera culls the rest of the scene.
  const visible=(box:T.Box3)=>reflector?.visible && suite.intersectsBox(box) ||
    frustum.intersectsBox(box) && !occluded(eye,box);
  function prepare(camera?:T.Camera) {
    if(!camera) {
      if(reflector)reflector.visible=false;
      for(const update of entries)update(()=>true);
      return;
    }
    root.updateWorldMatrix(true,false);
    camera.updateWorldMatrix(true,false);
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(clip.copy(root.matrixWorld).invert());
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld);
    frustum.setFromProjectionMatrix(clip);
    if(reflector)reflector.visible=suite.containsPoint(eye) && eye.z<vanity.z && frustum.intersectsBox(glass);
    for(const update of entries)update(visible);
  }
  return {track,prepare,mirror};
}
