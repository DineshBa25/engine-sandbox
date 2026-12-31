import * as T from "three";

// The final instance count isn't known until all districts have contributed.
// Pack each tile into fixed blocks to avoid retaining a Matrix4 and Color per prop.
const capacity = 256;
type Block = {matrices:Float32Array; colors:Float32Array};
export type Binding = (set:(m:T.Matrix4)=>void)=>void;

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

  private connect(mesh:T.InstancedMesh,base:number){
    if(!this.moving)return;
    for(const [i,bind] of this.moving){
      const index=base+i;
      bind(m=>{
        mesh.setMatrixAt(index,m);
        mesh.instanceMatrix.addUpdateRange(index*16,16);
        mesh.instanceMatrix.needsUpdate=true;
      });
    }
  }

  // Fittings occupy the tail of the same draw as the larger structures.
  // Hidden doors still receive updates in their original buffer slots.
  finish(geometry:T.BufferGeometry, material:T.Material, fittings?:InstanceBatch) {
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
    if (this.moving || fittings?.moving) {
      mesh.boundingBox!.expandByScalar(3);
      mesh.boundingSphere!.radius += 3;
      this.connect(mesh,0);
      fittings?.connect(mesh,this.count);
    }
    return mesh;
  }
}
