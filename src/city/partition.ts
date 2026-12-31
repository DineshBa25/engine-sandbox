import * as T from "three";

// Batch static triangles by spatial cell without adding a draw per cell. Use
// the full triangle bounds, not the cell edges, to keep long boards intact.
export function partition(mesh:T.Mesh,cellAt:(v:T.Vector3)=>number,offset?:T.Vector3) {
  const g=mesh.geometry,p=g.attributes.position;
  const source=g.index?.array, count=source?.length ?? p.count;
  const cells=new Map<number,{box:T.Box3;indices:number[];shown:boolean}>();
  const v=new T.Vector3();
  for(let i=0;i<count;i+=3) {
    v.fromBufferAttribute(p,source?.[i] ?? i);
    const key=cellAt(v);
    let cell=cells.get(key);
    if(!cell)cells.set(key,cell={box:new T.Box3(),indices:[],shown:true});
    for(let j=i;j<i+3;j++){
      const vertex=source?.[j] ?? j;
      cell.indices.push(vertex);
      cell.box.expandByPoint(v.fromBufferAttribute(p,vertex));
    }
  }
  // Retain compact typed runs, especially for the large indexed field.
  const Indices=p.count<65535 ? Uint16Array:Uint32Array;
  const groups=Array.from(cells.values(),({box,indices,shown})=>({
    box:offset ? box.translate(offset):box,indices:new Indices(indices),shown
  }));
  const index=new T.BufferAttribute(new Indices(count),1);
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
