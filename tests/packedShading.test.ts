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

test("static mesh positions and packed normals share storage without linking live lights", () => {
  const a=new T.BoxGeometry(), b=a.clone(), shifted=a.clone(), tilted=a.clone();
  const animated=a.clone(), other=a.clone();
  const colors=()=>new T.BufferAttribute(new Float32Array(a.attributes.position.count*3),3);
  a.setAttribute("color",colors());
  b.setAttribute("color",colors());
  const last=a.attributes.position.count-1;
  shifted.attributes.position.setZ(last,42);
  tilted.attributes.normal.setZ(last,.25);
  animated.attributes.position.setUsage(T.DynamicDrawUsage);
  animated.attributes.normal.setUsage(T.DynamicDrawUsage);
  const world=new T.Group();
  for(const g of [a,b,shifted,tilted,animated])world.add(new T.Mesh(g));
  packCityShading(world);

  assert.equal(a.attributes.position,b.attributes.position);
  assert.equal(a.attributes.normal,b.attributes.normal);
  assert.equal(shifted.attributes.normal,a.attributes.normal);
  assert.equal(shifted.attributes.position.getZ(last),42);
  assert.notEqual(shifted.attributes.position,a.attributes.position);
  assert.equal(tilted.attributes.position,a.attributes.position);
  assert.notEqual(tilted.attributes.normal,a.attributes.normal);
  assert.ok(Math.abs(tilted.attributes.normal.getZ(last)-.25)<.00002);
  a.attributes.color.setXYZ(0,1,0,0);
  assert.equal(b.attributes.color.getX(0),0);
  animated.attributes.position.setZ(last,23);
  assert.notEqual(b.attributes.position.getZ(last),23);
  assert.notEqual(animated.attributes.normal,b.attributes.normal);
  packCityShading(new T.Mesh(other));
  assert.notEqual(a.attributes.position,other.attributes.position);
  assert.notEqual(a.attributes.normal,other.attributes.normal);
});

test("position pooling respects signed zero and leaves custom and instanced attributes alone",()=>{
  const base=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute([0,0,0],3));
  const negative=base.clone(), instance=base.clone(), tagged=base.clone();
  negative.attributes.position.setX(0,-0);
  instance.setAttribute("position",new T.InstancedBufferAttribute(new Float32Array(3),3));
  tagged.attributes.position.name="custom";
  const world=new T.Group();
  for(const g of [base,negative,instance,tagged])world.add(new T.Mesh(g));
  packCityShading(world);
  assert.equal(negative.attributes.position.getX(0),-0);
  assert.ok(instance.attributes.position instanceof T.InstancedBufferAttribute);
  assert.equal(tagged.attributes.position.name,"custom");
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
