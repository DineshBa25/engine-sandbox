import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {sharedShapes, type Point} from "../src/aircraft/geometry";

test("a Skyhawk shares matching surfaces but not their positions, finishes or moving controls",()=>{
  const first=sharedShapes();
  const fuselage=new T.Group(), pedal=new T.Group();
  const metal=new T.MeshStandardMaterial(), rubber=new T.MeshStandardMaterial();
  const size:Point=[.08,.025,.4];
  const left=first.box(fuselage,metal,[0,1,-.22],size,.004);
  const right=first.box(pedal,rubber,[0,1,.22],[...size],.004);
  assert.notEqual(left,right);
  assert.equal(left.geometry,right.geometry);
  assert.notEqual(left.material,right.material);
  right.rotation.x=.7;
  right.position.z+=.2;
  assert.equal(left.rotation.x,0);
  assert.deepEqual(left.position.toArray(),[0,1,-.22]);
  for(const other of [
    first.box(fuselage,metal,[0,0,0],size),
    first.box(fuselage,metal,[0,0,0],size,.005),
    first.box(fuselage,metal,[0,0,0],[.08,.025,.401],.004),
    sharedShapes().box(fuselage,metal,[0,0,0],size,.004),
  ]) assert.notEqual(other.geometry,left.geometry);
  const a=first.oval(pedal,rubber,[0,0,0],[.08,.03,.014]);
  const b=first.oval(fuselage,metal,[1,0,0],[.11,.13,.21]);
  assert.equal(a.geometry,b.geometry);
  assert.deepEqual(a.scale.toArray(),[.08,.03,.014]);
  assert.deepEqual(b.scale.toArray(),[.11,.13,.21]);
});

test("shafts retain their exact diameter, length, direction and endpoints",()=>{
  const {rod}=sharedShapes();
  const parent=new T.Group(),material=new T.MeshStandardMaterial();
  const horizontal=rod(parent,material,[3,2,1],[6,6,1],.03);
  const vertical=rod(parent,material,[2,1,3],[2,1,8],.03);
  assert.equal(horizontal.geometry,vertical.geometry);
  assert.notEqual(horizontal.geometry,rod(parent,material,[2,1,3],[2,1,8],.031).geometry);
  assert.notEqual(vertical.geometry,rod(parent,material,[2,1,3],[2,1,8.001],.03).geometry);
  for(const [mesh,start,end] of [[horizontal,[3,2,1],[6,6,1]],[vertical,[2,1,3],[2,1,8]]] as const) {
    mesh.updateMatrix();
    for(const [y,point] of [[-2.5,start],[2.5,end]] as const) {
      const tip=new T.Vector3(0,y,0).applyMatrix4(mesh.matrix);
      assert.ok(tip.distanceTo(new T.Vector3(...point))<1e-12);
    }
  }
});
