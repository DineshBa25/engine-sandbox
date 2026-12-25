import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { model } from "../src/city/harbor/model";
import { packCityShading } from "../src/city/packedShading";

test("finished city shading uses half the space without changing topology or 8-bit paint", () => {
  const parts = model();
  parts.box("#1d0b71",[2,3,4],1.9,2.7,1.2);
  parts.span("#387ee6",[-1,3,8],[3,-2,4],.6);
  const g = parts.finish();
  const {position,normal,color} = g.attributes;
  const index = g.index;
  const group = new T.Group().add(new T.Mesh(g), new T.Mesh(g));
  packCityShading(group);
  assert.equal(g.attributes.position,position);
  assert.equal(g.index,index);
  assert.ok(g.attributes.color.array instanceof Uint16Array);
  assert.ok(g.attributes.normal.array instanceof Int16Array);
  for (const original of [color,normal]) {
    const after = g.attributes[original === color ? "color" : "normal"];
    assert.ok(after.normalized);
    assert.equal(after.array.byteLength*2,original.array.byteLength);
    for (let i=0;i<original.count;i++) {
      const expected = new T.Vector3().fromBufferAttribute(original,i);
      const actual = new T.Vector3().fromBufferAttribute(after,i);
      assert.ok(actual.distanceTo(expected)<.000027);
    }
  }
  const tint = g.attributes.color;
  packCityShading(group);
  assert.equal(g.attributes.color,tint);
  for (let i=0;i<256;i++) {
    const hex=(i<<16) | ((255-i)<<8) | (i*47 % 256);
    const c=new T.Color(hex);
    tint.setXYZ(0,c.r,c.g,c.b);
    assert.equal(new T.Color().fromBufferAttribute(tint,0).getHex(),hex);
  }
});

test("only identical static triangle lists in the same city share an index buffer", () => {
  const a = new T.BoxGeometry(), b = new T.BoxGeometry(3, 4, 5);
  const flipped = a.clone(), dynamic = b.clone(), other = a.clone();
  const wide = new T.BoxGeometry();
  wide.setIndex(new T.Uint32BufferAttribute(a.index!.array, 1));
  const wideCopy = wide.clone();
  const tail = flipped.index!.count - 1;
  const last = flipped.index!.getX(tail);
  flipped.index!.setX(tail, last - 1);
  dynamic.index!.setUsage(T.DynamicDrawUsage);
  const independent = dynamic.index;
  const world = new T.Group();
  for (const mesh of [a, flipped, dynamic, b, wide, wideCopy]) world.add(new T.Mesh(mesh));

  packCityShading(world);
  assert.equal(b.index, a.index);
  assert.notEqual(b.attributes.position, a.attributes.position);
  assert.equal(wideCopy.index, wide.index);
  assert.notEqual(wide.index, a.index);
  assert.notEqual(flipped.index, a.index);
  assert.equal(flipped.index!.getX(tail), last - 1);
  assert.equal(dynamic.index, independent);
  dynamic.index!.setX(tail, 0);
  assert.equal(b.index!.getX(tail), last);

  packCityShading(new T.Mesh(other));
  assert.notEqual(other.index, a.index);
});

test("terrain highlights, animated attributes, alpha and custom data retain full precision", () => {
  for (const outside of [1.18,-.1,NaN]) {
    const g=new T.BufferGeometry();
    const color=new T.Float32BufferAttribute([1, .5, outside],3);
    const normal=new T.Float32BufferAttribute([0,0,1],3).setUsage(T.DynamicDrawUsage);
    const glow=new T.Float32BufferAttribute([.5,.55,.6],3);
    g.setAttribute("color",color).setAttribute("normal",normal).setAttribute("glow",glow);
    packCityShading(new T.Mesh(g));
    assert.equal(g.attributes.color,color);
    assert.equal(g.attributes.normal,normal);
    assert.equal(g.attributes.glow,glow);
    const alpha = new T.Float32BufferAttribute([1,1,1,.05],4);
    g.setAttribute("color",alpha);
    packCityShading(new T.Mesh(g));
    assert.equal(g.attributes.color,alpha);
  }
});
