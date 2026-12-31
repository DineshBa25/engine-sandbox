import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {computeTileBox, InstanceBatch} from "../src/city/instanceBatch";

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

test("affine tile bounds match Three for rotated, reflected and off-center instances",()=>{
  const geometry = new T.BoxGeometry(1.1,2.3,4.5).translate(-17.75,4,11.125);
  const mesh = new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),520);
  for (let i=0;i<520;i++) {
    const rotation=new T.Euler(i*.43,i*.073,-i*.219);
    const m=new T.Matrix4().makeRotationFromEuler(rotation);
    m.scale(new T.Vector3(i%2 ? -3 : 7, .075*i-2, i%7-4));
    m.setPosition(i*9.22,-i*13.23,i*.269);
    mesh.setMatrixAt(i,m);
  }
  for (const count of [520,257,1,2,3,0]) {
    mesh.count=count;
    mesh.computeBoundingBox();
    const expected=mesh.boundingBox!.clone();
    mesh.boundingBox=null;
    computeTileBox(mesh);
    assert.deepEqual(mesh.boundingBox,expected);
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

test("a garage door can move while its tile only draws the house",()=>{
  const shells=new InstanceBatch(),trim=new InstanceBatch();
  let move!:(m:T.Matrix4)=>void;
  shells.add(new T.Matrix4(),new T.Color());
  trim.add(new T.Matrix4().makeTranslation(4,1,0),new T.Color(),set=>move=set);
  const mesh=shells.finish(new T.BoxGeometry(),new T.MeshBasicMaterial(),trim);
  mesh.count=shells.length;
  const raised=new T.Matrix4().makeTranslation(4,3,1);
  move(raised);
  assert.ok(mesh.boundingBox!.containsPoint(new T.Vector3(4,3,1)));
  mesh.count=mesh.instanceMatrix.count;
  const actual=new T.Matrix4();
  mesh.getMatrixAt(0,actual);
  assert.deepEqual(actual,new T.Matrix4());
  mesh.getMatrixAt(1,actual);
  assert.deepEqual(actual,raised);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:16,count:16}]);
});
