import * as T from "three";
import {mirrorBit} from "./visibility";

type Cell={box:T.Box3;indices:Uint16Array|Uint32Array;mask:number};

// Batch static triangles by spatial cell without adding a draw per cell. Use
// the full triangle bounds, not the cell edges, to keep long boards intact.
function cellsFor(mesh:T.Mesh,cellAt:(v:T.Vector3)=>number,offset?:T.Vector3) {
  const g=mesh.geometry,p=g.attributes.position;
  const source=g.index?.array, count=source?.length ?? p.count;
  const cells=new Map<number,{box:T.Box3;indices:number[]}>();
  const v=new T.Vector3();
  for(let i=0;i<count;i+=3) {
    v.fromBufferAttribute(p,source?.[i] ?? i);
    const key=cellAt(v);
    let cell=cells.get(key);
    if(!cell)cells.set(key,cell={box:new T.Box3(),indices:[]});
    for(let j=i;j<i+3;j++){
      const vertex=source?.[j] ?? j;
      cell.indices.push(vertex);
      cell.box.expandByPoint(v.fromBufferAttribute(p,vertex));
    }
  }
  // Retain compact typed runs, especially for the large indexed field.
  const Indices=p.count<65535 ? Uint16Array:Uint32Array;
  return Array.from(cells.values(),({box,indices})=>({
    box:offset ? box.translate(offset):box,indices:new Indices(indices),mask:1
  }));
}

// The original range must hold all groups at full detail. Coarser views
// reuse that allocation, including the shared part of the two lenses.
function packed(mesh:T.Mesh,groups:Cell[]){
  const g=mesh.geometry,p=g.attributes.position;
  const count=g.index?.count ?? p.count;
  const Indices=p.count<65535 ? Uint16Array:Uint32Array;
  const index=new T.BufferAttribute(new Indices(count),1);
  index.setUsage(T.DynamicDrawUsage);
  g.setIndex(index);
  function upload(mask:number) {
    let offset=0;
    for(const cell of groups)if(cell.mask&mask) {
      index.array.set(cell.indices,offset);
      offset+=cell.indices.length;
    }
    g.setDrawRange(0,offset);
    if(!offset)return;
    index.clearUpdateRanges();
    index.addUpdateRange(0,offset);
    index.needsUpdate=true;
  }
  upload(1);
  return {index,upload};
}

export function partition(mesh:T.Mesh,cellAt:(v:T.Vector3)=>number,offset?:T.Vector3) {
  const groups=cellsFor(mesh,cellAt,offset);
  const {upload}=packed(mesh,groups);
  return (visible:(box:T.Box3)=>boolean)=>{
    let dirty=false;
    for(const cell of groups){
      const mask=visible(cell.box) ? 1:0;
      if(cell.mask!==mask){dirty=true;cell.mask=mask;}
    }
    if(dirty)upload(1);
    mesh.visible=mesh.geometry.drawRange.count>0;
  };
}

// Static terrain and ground cover can span both sides of the car. Share
// positions, normals, material and one index buffer. Store the triangles
// visible to both lenses between the two exclusive runs, so each camera
// can draw one contiguous range without submitting the opposite shoulder.
export function cameraPartition(mesh:T.Mesh,cellAt:(v:T.Vector3)=>number,offset?:T.Vector3){
  return cameraGroups(mesh,cellsFor(mesh,cellAt,offset));
}

export function cameraGroups(mesh:T.Mesh,groups:Cell[]){
  const {index,upload}=packed(mesh,groups);
  const g=mesh.geometry;
  let rear:T.Mesh|undefined;
  function reverse(){
    const geometry=new T.BufferGeometry().setIndex(index);
    for(const [name,attribute] of Object.entries(g.attributes))geometry.setAttribute(name,attribute);
    const copy=new T.Mesh(geometry,mesh.material);
    copy.name=mesh.name+" / mirror";
    copy.receiveShadow=mesh.receiveShadow;
    copy.layers.mask=mirrorBit;
    mesh.add(copy);
    copy.updateWorldMatrix(true,false);
    return copy;
  }
  return (passes?:(box:T.Box3)=>number,select?:(i:number,mask:number)=>Cell["indices"])=>{
    if(!passes){
      mesh.visible=false;
      if(rear)rear.visible=false;
      return;
    }
    let dirty=false,all=0;
    for(let i=0;i<groups.length;i++){
      const cell=groups[i],mask=passes(cell.box);
      if(select && mask){
        const indices=select(i,mask);
        if(cell.indices!==indices){cell.indices=indices;dirty=true;}
      }
      if(cell.mask!==mask){dirty=true;cell.mask=mask;}
      all|=mask;
    }
    const front=all&~mirrorBit,split=!!(front && (all&mirrorBit));
    mesh.visible=!!all;
    if(rear)rear.visible=split;
    if(!dirty)return;
    mesh.layers.mask=front || all;
    if(!split){
      upload(all);
      return;
    }
    rear??=reverse();
    let end=0;
    function append(mask:number){
      for(const cell of groups)if(cell.mask===mask){
        index.array.set(cell.indices,end);
        end+=cell.indices.length;
      }
      return end;
    }
    const middle=append(front);
    g.setDrawRange(0,append(all));
    rear.geometry.setDrawRange(middle,append(mirrorBit)-middle);
    index.clearUpdateRanges();
    index.addUpdateRange(0,end);
    index.needsUpdate=true;
  };
}
