import * as T from "three";

// The final instance count isn't known until all districts have contributed.
// Pack each tile into fixed blocks to avoid retaining a Matrix4 and Color per prop.
const capacity = 256;
type Block = {matrices:Float32Array; colors:Float32Array};
export type Binding = (set:(m:T.Matrix4)=>void)=>void;

export class InstanceBatch {
  private blocks:Block[] = [];
  private count = 0;
  private moving?:Map<number,Binding>;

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

  finish(geometry:T.BufferGeometry, material:T.Material) {
    const mesh = new T.InstancedMesh(geometry,material,this.count);
    const colors = new Float32Array(this.count*3);
    let index = 0;
    for (const block of this.blocks) {
      const length = Math.min(capacity,this.count-index);
      mesh.instanceMatrix.array.set(block.matrices.subarray(0,length*16),index*16);
      colors.set(block.colors.subarray(0,length*3),index*3);
      index += length;
    }
    mesh.instanceColor = new T.InstancedBufferAttribute(colors,3);
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    if (this.moving) {
      mesh.boundingBox!.expandByScalar(3);
      mesh.boundingSphere!.radius += 3;
      for (const [i,bind] of this.moving) bind(m => {
        mesh.setMatrixAt(i,m);
        mesh.instanceMatrix.addUpdateRange(i*16,16);
        mesh.instanceMatrix.needsUpdate = true;
      });
    }
    return mesh;
  }
}
