import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildFleet } from "../src/city/fleet";
import { copyPart, mergeParts } from "../src/city/fleet/geometry";

test("traffic construction yields before attaching the first car and between models",()=>{
  const world=new T.Group();
  const steps=buildFleet(world,[]);
  assert.equal(steps.next().done,false);
  assert.equal(world.children.length,0);
  assert.equal(steps.next().done,false);
  const first=world.children.length;
  assert.ok(first>0);
  assert.ok(world.children.some(m=>m instanceof T.InstancedMesh && m.geometry.index));
  assert.equal(steps.next().done,false);
  assert.equal(world.children.length,first);
  assert.ok(world.children.every(m=>!m.visible));
});

test("traffic keeps the triangle order of mixed glass, trim and indexed bodywork",()=>{
  const body=new T.BoxGeometry(4,2,3);
  const trim=new T.PlaneGeometry().toNonIndexed();
  const sources=[body,trim,body];
  const original=body.attributes.position.array.slice();
  const transform=new T.Matrix4().makeRotationY(-.29).scale(new T.Vector3(.9,1.15,1));
  const parts=sources.map((source,i)=>{
    const part=copyPart(source).applyMatrix4(transform).translate(i,2,-1);
    part.setAttribute("lens",new T.BufferAttribute(new Float32Array(part.attributes.position.count).fill(i),1));
    return part;
  });
  const joined=mergeParts(parts);
  assert.equal(joined.attributes.position.count,54);
  assert.ok(joined.index?.array instanceof Uint16Array);
  assert.equal(joined.index.count,78);
  const expanded=joined.toNonIndexed();
  for (const name of ["position","normal","lens"]) {
    const expected=sources.flatMap((source,i)=>{
      const flat=source.index ? source.toNonIndexed() : source.clone();
      flat.applyMatrix4(transform).translate(i,2,-1);
      return name==="lens" ? Array(flat.attributes.position.count).fill(i) : Array.from(flat.attributes[name].array);
    });
    assert.deepEqual(Array.from(expanded.attributes[name].array),expected);
  }
  assert.deepEqual(body.attributes.position.array,original);
  assert.equal(body.index?.count,36);
  assert.ok(!joined.attributes.uv && body.attributes.uv);
});

test("an indexed panel missing normals keeps separate faces at a crease",()=>{
  const source=new T.BufferGeometry();
  source.setAttribute("position",new T.Float32BufferAttribute([0,0,0, 1,0,0, 0,1,0, 0,0,1],3));
  source.setIndex([0,1,2, 0,3,1]);
  const copy=copyPart(source);
  copy.computeVertexNormals();
  const part=mergeParts([copy]);
  assert.equal(part.index,null);
  assert.equal(part.attributes.position.count,6);
  assert.equal(part.attributes.normal.getZ(0),1);
  assert.equal(part.attributes.normal.getY(3),1);
});

test("large vehicle batches keep indices above the 16-bit primitive restart value",()=>{
  const trim=new T.BufferGeometry().setAttribute("position",new T.BufferAttribute(new Float32Array(65535*3),3));
  const panel=new T.BufferGeometry().setAttribute("position",new T.BufferAttribute(new Float32Array(9),3));
  panel.setIndex([0,2,1]);
  const batch=mergeParts([trim,panel]);
  assert.ok(batch.index?.array instanceof Uint32Array);
  assert.deepEqual(Array.from(batch.index.array.slice(-4)),[65534,65535,65537,65536]);
});
