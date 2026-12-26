import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {model} from "../src/city/harbor/model";
import {flowers} from "../src/city/highlands/interiors/decor";
import {roomView} from "../src/city/highlands/interiors/visibility";
import {kit} from "../src/city/parking/kit";
import {garages} from "../src/city/parking/sites";

test("painted cylinders share each cap center without moving seams or changing cone triangles",()=>{
  const parts=model();
  const cylinder=new T.CylinderGeometry(.7,1,3,12);
  const cone=new T.ConeGeometry(.8,2,8);
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.51);
  const original=cylinder.attributes.position.array.slice(),order=cylinder.index!.array.slice();
  const expected=[cylinder.toNonIndexed().applyQuaternion(turn).translate(3,2,1),
    cone.toNonIndexed().translate(-2,3,4)];
  parts.add(cylinder,"red",[3,2,1],turn);
  parts.addOwned(cone,"blue",[-2,3,4]);
  assert.deepEqual(cylinder.attributes.position.array,original);
  assert.deepEqual(cylinder.index!.array,order);
  assert.equal(parts.vertices,cylinder.attributes.position.count-22+cone.attributes.position.count-7);
  const flat=parts.finish().toNonIndexed();
  for(const key of ["position","normal"]) {
    assert.deepEqual(flat.attributes[key].array,new Float32Array(expected.flatMap(g=>Array.from(g.attributes[key].array))));
  }
  const split=expected[0].attributes.position.count;
  assert.equal(flat.attributes.color.getX(split-1),1);
  assert.equal(flat.attributes.color.getZ(split),1);
});

test("identical corners on a crease stay separate and a run can end the part",()=>{
  const source=new T.BufferGeometry();
  source.setAttribute("position",new T.Float32BufferAttribute([0,0,0, 0,0,0, 1,0,0, 0,1,0, 0,1,0],3));
  source.setAttribute("normal",new T.Float32BufferAttribute([0,0,1, 1,0,0, 0,0,1, 0,0,1, 0,0,1],3));
  source.setIndex([0,2,3,1,2,4]);
  const parts=model();
  parts.add(source,"white",[0,0,0]);
  const mesh=parts.finish();
  assert.equal(mesh.attributes.position.count,4);
  assert.deepEqual(Array.from(mesh.index!.array),[0,2,3,1,2,3]);
  assert.equal(mesh.attributes.normal.getZ(0),1);
  assert.equal(mesh.attributes.normal.getX(1),1);
});

test("fresh parts can transfer their buffers and retain the painted triangle data",()=>{
  const direct=model(),copied=model();
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.76);
  const shapes=[new T.ConeGeometry(.4,5,8),new T.DodecahedronGeometry(1),new T.CircleGeometry(.6,10)];
  const noNormals=new T.PlaneGeometry(2,3).deleteAttribute("normal");
  for(const part of [...shapes,noNormals]) {
    const xyz=part.attributes.position;
    const before=xyz.getX(0);
    copied.add(part,"#729048",[31,4,-6],turn);
    assert.equal(xyz.getX(0),before);
    direct.addOwned(part,"#729048",[31,4,-6],turn);
    if(part!==noNormals)assert.ok(xyz.getX(0)>29);
  }
  const a=direct.finish(),b=copied.finish();
  assert.deepEqual(a.index!.array,b.index!.array);
  for(const key of ["position","normal","color"])assert.deepEqual(a.attributes[key].array,b.attributes[key].array);
});

test("a bouquet reuses two unmodified flower shapes across all nineteen placements",()=>{
  const pieces=model();
  const add=pieces.add;
  const blooms:T.BufferGeometry[]=[], centers:T.BufferGeometry[]=[];
  pieces.add=(shape,...args)=>{
    if(shape instanceof T.DodecahedronGeometry) blooms.push(shape);
    if(shape instanceof T.IcosahedronGeometry) centers.push(shape);
    add(shape,...args);
  };
  const r=.2;
  flowers(pieces,3,6,-1,r);
  for(const [items,reference] of [
    [blooms,new T.DodecahedronGeometry(r*.372)],
    [centers,new T.IcosahedronGeometry(r*.21)],
  ] as const) {
    assert.equal(items.length,19);
    assert.equal(new Set(items).size,1);
    for(const key of ["position","normal"]) {
      assert.deepEqual(items[0].attributes[key].array,reference.attributes[key].array);
    }
  }
});

test("painted parts reuse vertices and preserve every rotated, flat and repainted triangle",()=>{
  const parts=model(), original=new T.BoxGeometry(2,3,4);
  const saved=original.attributes.position.array.slice();
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.7);
  const points:[number,number,number][]=[[0,0,0],[1,0,0],[0,1,0]];
  parts.add(original,"red",[2,3,4],turn);
  parts.faces("blue",points);
  parts.add(original,"green",[5,0,0]);
  assert.equal(parts.vertices,51);
  const result=parts.finish();
  assert.equal(parts.vertices,0);
  assert.equal(result.index?.count,75);
  assert.ok(result.index?.array instanceof Uint16Array);
  assert.equal(result.attributes.position.count,51);
  assert.equal(result.attributes.uv,undefined);
  assert.ok(original.attributes.uv && original.index);
  assert.deepEqual(original.attributes.position.array,saved);
  const face=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
  face.computeVertexNormals();
  const reference=[original.toNonIndexed().applyQuaternion(turn).translate(2,3,4),face,
    original.toNonIndexed().translate(5,0,0)];
  const expanded=result.toNonIndexed();
  for(const key of ["position","normal"]) {
    const expected=reference.flatMap(g=>Array.from(g.attributes[key].array));
    assert.deepEqual(expanded.attributes[key].array,new Float32Array(expected));
  }
  const colors=reference.flatMap((g,i)=>{
    const color=new T.Color(["red","blue","green"][i]);
    return Array.from({length:g.attributes.position.count},()=>color.toArray()).flat();
  });
  assert.deepEqual(expanded.attributes.color.array,new Float32Array(colors));
});

test("flat face batches preserve paint, creases and snapshots around indexed parts",()=>{
  const batch=model(), individual=model();
  const a:[number,number,number]=[-0,.002,-.12];
  const b:[number,number,number]=[1.123,0,.61];
  function faces(paint:string,points:[number,number,number][]) {
    batch.faces(paint,points);
    const plane=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
    individual.add(plane,paint,[0,0,0]);
    assert.equal(batch.vertices,individual.vertices);
  }
  function compare() {
    const result=batch.finish(), expected=individual.finish();
    assert.deepEqual(result.index?.array,expected.index?.array);
    for(const key of ["position","normal","color"])
      assert.deepEqual(result.attributes[key].array,expected.attributes[key].array);
    assert.equal(batch.vertices,0);
  }
  faces("red",[a,b,[.5,0,1]]);
  faces("#8c6082",[b,a,[0,1,0],a,b,b]);
  a[0]=8;
  for(const parts of [batch,individual])parts.box("ivory",[1,2,3],1,1,1);
  faces("blue",[b,a,[2,.216,9]]);
  faces("orange",[b,[0,8,1],a]);
  b[0]=-3;
  compare();
  faces("green",[a,b,[0,1,0]]);
  faces("red",[b,a,[0,0,1]]);
  compare();
});

test("an indexed crease without authored normals stays flat on both sides",()=>{
  const panels=new T.BufferGeometry();
  panels.setAttribute("position",new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,0,0,1],3));
  panels.setIndex([0,1,2,0,3,1]);
  const parts=model();
  parts.add(panels,"white",[0,0,0]);
  const mesh=parts.finish();
  assert.equal(mesh.index,null);
  const normal=mesh.attributes.normal;
  for(let i=0;i<6;i++) {
    assert.deepEqual(new T.Vector3().fromBufferAttribute(normal,i).toArray(),i<3 ? [0,0,1]:[0,1,0]);
  }
});

test("indices can cross the 16-bit boundary between parts without wrapping",()=>{
  const parts=model();
  parts.add(new T.PlaneGeometry(2,2,255,255),"white",[0,0,0]);
  parts.faces("red",[[2,0,0],[3,1,0],[4,0,0]]);
  const indices=parts.finish().index!.array;
  assert.ok(indices instanceof Uint32Array);
  assert.deepEqual(Array.from(indices.slice(-3)),[65536,65537,65538]);
});

test("room visibility filters whole indexed triangles and restores hidden furniture",()=>{
  const parts=model();
  parts.box("blue",[0,0,0],1,1,1);
  parts.box("red",[100,0,0],1,1,1);
  const root=new T.Group(), rooms=roomView(root);
  const mesh=rooms.track(new T.Mesh(parts.finish()));
  root.add(mesh);
  const g=mesh.geometry;
  const both=g.index!.array.slice();
  assert.equal(both.length,72);
  const camera=new T.PerspectiveCamera(45,1,.1,20);
  for(const x of [0,100,50,0]){
    camera.position.set(x,0,4);
    rooms.prepare(camera);
    const expected=Array.from(both).filter(i=>Math.abs(g.attributes.position.getX(i)-x)<1);
    assert.equal(g.drawRange.count,x===50 ? 0:36);
    assert.equal(mesh.visible,x!==50);
    assert.deepEqual(Array.from(g.index!.array.slice(0,g.drawRange.count)),expected);
  }
  rooms.prepare();
  assert.equal(g.drawRange.count,72);
  assert.deepEqual(g.index!.array,both);
});

test("changing one garage lamp updates all its faces without recoloring its neighbor",()=>{
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const floor=kit(garages[0],0);
  floor.b.box("grey",[0,0,0],1,1,1);
  const change=floor.lamp([0,1,0],[1,.1,.1],"red");
  floor.lamp([2,1,0],[1,.1,.1],"blue");
  const lights=floor.finish().children.at(-1) as T.Mesh;
  assert.equal(lights.geometry.index?.count,72);
  change("lime");
  const colors=lights.geometry.toNonIndexed().attributes.color;
  for(let i=0;i<72;i++){
    assert.deepEqual(new T.Color().fromBufferAttribute(colors,i).toArray(),i<36 ? [0,1,0]:[0,0,1]);
  }
});

test("reusing a flat panel leaves the source and each painted placement independent",()=>{
  const parts=model(), panel=new T.PlaneGeometry(2,1).toNonIndexed();
  const saved=panel.attributes.position.array.slice();
  parts.add(panel,"red",[5,0,0]);
  parts.add(panel,"blue",[9,0,0]);
  const g=parts.finish();
  assert.deepEqual(panel.attributes.position.array,saved);
  assert.ok(panel.attributes.uv);
  assert.equal(panel.attributes.color,undefined);
  const {position,color}=g.attributes;
  assert.equal(position.count,12);
  for(let i=0;i<12;i++) {
    const offset=i<6 ? 5:9;
    assert.equal(position.getX(i),panel.attributes.position.getX(i%6)+offset);
    assert.equal(new T.Color().fromBufferAttribute(color,i).getHexString(),i<6 ? "ff0000":"0000ff");
  }
});

test("builder-owned boxes and spans keep original positions and face counts",()=>{
  const parts=model();
  parts.box("white",[2,1,0],4,2,1);
  parts.span("blue",[5,0,0],[7,0,0],.5);
  const g=parts.finish();
  assert.equal(g.index?.count,72);
  assert.equal(g.attributes.position.count,48);
  g.computeBoundingBox();
  assert.deepEqual(g.boundingBox!.min.toArray(),[0,-.25,-.5]);
  assert.deepEqual(g.boundingBox!.max.toArray(),[7,2,.5]);
});

test("painted blocks match Three.js corner rounding, winding and normals across placements",()=>{
  const built=model(),stock=model();
  for(const [l,h,w] of [[.117,2.3,.71],[16,15,22],[-2,3,1],[0,.001,7],[1.8,0,0]]){
    const at:[number,number,number]=[.001,120.405,-75.5];
    built.box("#7a4ea2",at,l,h,w);
    stock.add(new T.BoxGeometry(l,h,w),"#7a4ea2",at);
  }
  const first=new T.Vector3(-8,2,11);
  for(const last of [new T.Vector3(5,.5,1),new T.Vector3(-8,-1,11),first]){
    const direction=last.clone().sub(first);
    const center=direction.clone().multiplyScalar(.5).add(first);
    const shape=new T.BoxGeometry(.082,direction.length(),.082);
    built.span("salmon",first.toArray(),last.toArray(),.082);
    stock.add(shape,"salmon",center.toArray(),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()));
  }
  const isolated=model();
  isolated.box("blue",[5,5,5],2,4,6);
  const previous=isolated.finish();
  previous.index!.array.fill(0);
  previous.attributes.normal.array.fill(0);
  const actual=built.finish(), expected=stock.finish();
  assert.deepEqual(actual.index!.array,expected.index!.array);
  for(const key of ["position","normal","color"])
    assert.deepEqual(actual.attributes[key].array,expected.attributes[key].array);
});

test("large block runs keep triangle order across inserted parts, mutable input and builder reuse",()=>{
  const parts=model();
  const where:[number,number,number]=[0,0,0];
  for(let i=0;i<3000;i++){
    where[0]=i;
    parts.box(i%2 ? "red":"lime",where,1,2,1);
  }
  assert.equal(parts.vertices,72000);
  where[0]=-1;
  parts.faces("blue",[[4,1,2],[4,0,0],[4,0,1]]);
  parts.box("white",where,2,1,1);
  const result=parts.finish();
  assert.equal(parts.vertices,0);
  assert.ok(result.index!.array instanceof Uint32Array);
  assert.deepEqual(Array.from(result.index!.array.slice(108000,108004)),[72000,72001,72002,72003]);
  const {position,color}=result.attributes;
  assert.equal(position.getX(0),.5);
  assert.equal(position.getX(2999*24),2999.5);
  assert.equal(position.getX(72003),0);
  assert.equal(color.getX(2999*24),1);
  assert.equal(color.getY(2998*24),1);
  assert.equal(color.getZ(72000),1);
  parts.box("red",[4,5,6],1,1,1);
  const next=parts.finish();
  assert.equal(next.attributes.position.count,24);
  assert.ok(next.index!.array instanceof Uint16Array);
  assert.equal(next.attributes.position.getX(0),4.5);
});

test("painting snapshots interleaved vertices, normalized normals and indices before the source changes",()=>{
  const vertices=new T.InterleavedBuffer(new Float32Array([
    1,0,0,9, 0,1,0,9, 0,0,1,9,
  ]),4);
  const source=new T.BufferGeometry().setIndex([2,0,1])
    .setAttribute("position",new T.InterleavedBufferAttribute(vertices,3,0))
    .setAttribute("normal",new T.Int16BufferAttribute([32767,0,0,0,32767,0,0,0,32767],3,true));
  const parts=model();
  parts.faces("red",[[0,0,0],[1,0,0],[0,1,0]]);
  parts.add(source,"#c26b23",[4,5,6]);
  source.index!.array.fill(0);
  source.attributes.normal.array.fill(0);
  vertices.array.fill(0);
  parts.box("blue",[0,0,0],1,1,1);
  const mesh=parts.finish();
  assert.deepEqual(Array.from(mesh.index!.array.slice(0,6)),[0,1,2,5,3,4]);
  assert.equal(mesh.index!.count,42);
  const {position,normal,color}=mesh.attributes;
  assert.deepEqual(Array.from(position.array.slice(9,18)),[5,5,6,4,6,6,4,5,7]);
  assert.deepEqual(Array.from(normal.array.slice(9,18)),[1,0,0,0,1,0,0,0,1]);
  assert.equal(new T.Color().fromBufferAttribute(color,2).getHexString(),"ff0000");
  assert.equal(new T.Color().fromBufferAttribute(color,3).getHexString(),"c26b23");
  assert.equal(new T.Color().fromBufferAttribute(color,6).getHexString(),"0000ff");
});

test("painting an unindexed part after finishing a mixed model clears all previous indices and paint",()=>{
  const parts=model();
  const panel=new T.PlaneGeometry().toNonIndexed();
  parts.box("red",[2,2,2],1,1,1);
  parts.add(panel,"red",[0,0,0]);
  parts.box("red",[3,3,3],1,1,1);
  const first=parts.finish();
  parts.add(panel,"blue",[0,0,0]);
  const second=parts.finish();
  assert.equal(second.index,null);
  assert.equal(second.attributes.position.count,6);
  assert.deepEqual(second.attributes.position.array,panel.attributes.position.array);
  for(let i=0;i<6;i++)assert.equal(new T.Color().fromBufferAttribute(second.attributes.color,i).getHexString(),"0000ff");
  assert.equal(first.index!.count,78);
  assert.equal(new T.Color().fromBufferAttribute(first.attributes.color,26).getHexString(),"ff0000");
});
