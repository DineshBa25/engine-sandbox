import * as T from "three";

// The final instance count isn't known until all districts have contributed.
// Pack each tile into fixed blocks to avoid retaining a Matrix4 and Color per prop.
const capacity = 256;
// Include the full travel of overhead shutters and sliding gates.
const travel = 3;
type Block = {matrices:Float32Array; colors:Float32Array};
type Mask = (bounds:T.Box3,depth:number)=>number;
type Run = {bounds:T.Box3;source:number;start:number;count:number;matrices:T.TypedArray;tints:T.TypedArray};
export type Binding = (set:(m:T.Matrix4)=>void)=>void;

// Matrices and tints move as a pair. A view update can run without a
// render in between, so keep any changes still waiting on the GPU.
export function updateInstances(mesh:T.InstancedMesh,first:number,end:number){
  for(const pending of mesh.instanceMatrix.updateRanges){
    first=Math.min(first,pending.start/16);
    end=Math.max(end,(pending.start+pending.count)/16);
  }
  for(const attribute of [mesh.instanceMatrix,mesh.instanceColor!]){
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(first*attribute.itemSize,(end-first)*attribute.itemSize);
    attribute.needsUpdate=true;
  }
}

// Scenery uses affine transforms. For each output axis the sign of each
// coefficient selects the corner that attains its minimum (or maximum).
// Keep Three's operation order and the packed float32 transform for exact bounds.
export function computeTileBox(mesh:T.InstancedMesh) {
  const box = mesh.boundingBox ??= new T.Box3();
  box.makeEmpty();
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const local = mesh.geometry.boundingBox!;
  if (local.isEmpty()) return;
  const {min,max} = local;
  const data = mesh.instanceMatrix.array;
  const extreme = (offset:number, low:T.Vector3, high:T.Vector3) => {
    const x = data[offset], y = data[offset+4], z = data[offset+8];
    return x*(x<0 ? high.x : low.x) + y*(y<0 ? high.y : low.y)
      + z*(z<0 ? high.z : low.z) + data[offset+12];
  };
  for (let i=0; i<mesh.count*16; i+=16) {
    box.min.x = Math.min(box.min.x, extreme(i,min,max));
    box.min.y = Math.min(box.min.y, extreme(i+1,min,max));
    box.min.z = Math.min(box.min.z, extreme(i+2,min,max));
    box.max.x = Math.max(box.max.x, extreme(i,max,min));
    box.max.y = Math.max(box.max.y, extreme(i+1,max,min));
    box.max.z = Math.max(box.max.z, extreme(i+2,max,min));
  }
}

export class InstanceBatch {
  private blocks:Block[] = [];
  private count = 0;
  private moving?:Map<number,Binding>;
  get length(){return this.count;}

  // A city-wide batch can graze one camera at an empty corner while
  // the mirror sees a whole district. Keep the original order and full
  // bounds, but submit only consecutive runs visible to either camera.
  private districts(mesh:T.InstancedMesh,mask:Mask,runs:Run[],fittings?:InstanceBatch){
    const matrix=new T.Matrix4(),box=new T.Box3(),local=mesh.geometry.boundingBox!;
    const transforms=mesh.instanceMatrix,colors=mesh.instanceColor!;
    transforms.setUsage(T.DynamicDrawUsage);
    colors.setUsage(T.DynamicDrawUsage);
    const structural=this.count;
    for(let start=0;start<transforms.count;){
      // Never mix the skyline with the fittings that go away at distance.
      const limit=start<structural ? structural:transforms.count;
      const moving=start<structural ? this.moving:fittings?.moving;
      const offset=start<structural ? 0:structural;
      const bounds=new T.Box3();
      let end=start;
      while(end<limit && end-start<48){
        mesh.getMatrixAt(end,matrix);
        box.copy(local).applyMatrix4(matrix);
        if(moving?.has(end-offset))box.expandByScalar(travel);
        if(end>start && (Math.max(bounds.max.x,box.max.x)-Math.min(bounds.min.x,box.min.x)>192 ||
          Math.max(bounds.max.z,box.max.z)-Math.min(bounds.min.z,box.min.z)>192))break;
        bounds.union(box);
        end++;
      }
      runs.push({bounds,source:start,start,count:end-start,matrices:transforms.array.slice(16*start,16*end),
        tints:colors.array.slice(3*start,3*end)});
      start=end;
    }
    return (depth:number,near:boolean)=>{
      let count=0,first=Infinity,end=0,passes=0;
      for(const run of runs){
        const visible=near || run.source<structural ? mask(run.bounds,depth):0;
        if(!visible){run.start=-1;continue;}
        passes|=visible;
        if(run.start!==count){
          transforms.array.set(run.matrices,16*count);
          colors.array.set(run.tints,3*count);
          run.start=count;
          first=Math.min(first,count);
          end=count+run.count;
        }
        count+=run.count;
      }
      mesh.count=count;
      if(end)updateInstances(mesh,first,end);
      return passes;
    };
  }

  add(matrix:T.Matrix4, color:T.Color, bind?:Binding) {
    const index = this.count++;
    const offset = index % capacity;
    if (offset === 0) {
      this.blocks.push({
        matrices:new Float32Array(capacity*16),
        colors:new Float32Array(capacity*3),
      });
    }
    const block = this.blocks[this.blocks.length-1];
    matrix.toArray(block.matrices, offset*16);
    color.toArray(block.colors, offset*3);
    if (bind) (this.moving ??= new Map()).set(index,bind);
  }

  private write(mesh:T.InstancedMesh,colors:Float32Array,base:number){
    let index=0;
    for (const block of this.blocks) {
      const length = Math.min(capacity,this.count-index);
      mesh.instanceMatrix.array.set(block.matrices.subarray(0,length*16),(base+index)*16);
      colors.set(block.colors.subarray(0,length*3),(base+index)*3);
      index += length;
    }
  }

  private connect(mesh:T.InstancedMesh,base:number,runs:Run[]){
    if(!this.moving)return;
    // Bindings are in insertion order. Locate the owning run once. Only
    // its draw offset changes as the main and rear cameras turn.
    let cursor=0;
    for(const [i,bind] of this.moving){
      const index=base+i;
      while(cursor+1<runs.length && runs[cursor+1].source<=index)cursor++;
      const run=runs[cursor],offset=run ? index-run.source:index;
      bind(m=>{
        // A door can keep moving when another block occupies its old slot.
        if(run){
          m.toArray(run.matrices,offset*16);
          if(run.start<0)return;
        }
        const dest=(run?.start??0)+offset;
        mesh.setMatrixAt(dest,m);
        mesh.instanceMatrix.addUpdateRange(dest*16,16);
        mesh.instanceMatrix.needsUpdate=true;
      });
    }
  }

  finish(geometry:T.BufferGeometry, material:T.Material, fittings?:InstanceBatch) {
    return this.tile(geometry,material,fittings).mesh;
  }

  tile(geometry:T.BufferGeometry,material:T.Material,fittings?:InstanceBatch,mask?:Mask) {
    const count=this.count+(fittings?.count??0);
    const mesh = new T.InstancedMesh(geometry,material,count);
    const colors = new Float32Array(count*3);
    this.write(mesh,colors,0);
    fittings?.write(mesh,colors,this.count);
    mesh.instanceColor = new T.InstancedBufferAttribute(colors,3);
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    computeTileBox(mesh);
    const runs:Run[]=[];
    const districts=mask && this.districts(mesh,mask,runs,fittings);
    if (this.moving || fittings?.moving) {
      mesh.boundingBox!.expandByScalar(travel);
      mesh.boundingSphere!.radius += travel;
      this.connect(mesh,0,runs);
      fittings?.connect(mesh,this.count,runs);
    }
    return {mesh,districts};
  }
}
