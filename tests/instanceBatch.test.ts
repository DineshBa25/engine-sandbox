import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {InstanceBatch} from "../src/city/instanceBatch";

test("packed tiles copy transforms and linear colors across full and partial blocks",()=>{
  const matrix=new T.Matrix4(), color=new T.Color();
  for (const count of [1,256,519]) {
    const batch=new InstanceBatch();
    const geometry=new T.BoxGeometry(), material=new T.MeshStandardMaterial();
    const reference=new T.InstancedMesh(geometry,material,count);
    for(let i=0;i<count;i++) {
      matrix.makeRotationY(i*.043).setPosition(i*.77,12.82,-i);
      color.setHSL(i/count,.7,.48);
      batch.add(matrix,color);
      reference.setMatrixAt(i,matrix);
      reference.setColorAt(i,color);
    }
    const mesh=batch.finish(geometry,material);
    assert.equal(mesh.count,count);
    assert.equal(mesh.geometry,geometry);
    assert.equal(mesh.material,material);
    assert.deepEqual(mesh.instanceMatrix.array,reference.instanceMatrix.array);
    assert.deepEqual(mesh.instanceColor?.array,reference.instanceColor?.array);
    reference.computeBoundingSphere();
    reference.computeBoundingBox();
    assert.deepEqual(mesh.boundingSphere,reference.boundingSphere);
    assert.deepEqual(mesh.boundingBox,reference.boundingBox);
  }
});

test("moving city fixtures keep their instance index, bounds margin and partial GPU uploads",()=>{
  const batch=new InstanceBatch();
  let move!:(m:T.Matrix4)=>void;
  for (let i=0;i<300;i++) {
    batch.add(new T.Matrix4().makeTranslation(i,0,0), new T.Color(), i===257 ? set=>{move=set;} : undefined);
  }
  const mesh=batch.finish(new T.BoxGeometry(),new T.MeshBasicMaterial());
  assert.equal(mesh.boundingBox!.max.y,3.5);
  const next=new T.Matrix4().makeTranslation(257,2,1);
  move(next);
  const actual=new T.Matrix4();
  mesh.getMatrixAt(257,actual);
  assert.deepEqual(actual,next);
  mesh.getMatrixAt(256,actual);
  assert.equal(actual.elements[13],0);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:257*16,count:16}]);
  assert.equal(mesh.instanceMatrix.version,1);
});
