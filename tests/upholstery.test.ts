import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createAirframe} from "../src/aircraft/airframe";
import {engineDisplay,newInspection} from "../src/aircraft/engineCycle";
import {newFlight} from "../src/aircraft/flight";
import {buildCabinFinishes} from "../src/aircraft/upholstery";
import {buildParkedPlane} from "../src/city/companions";
import {buildNow} from "../src/city/entry";

class Pixels {
  data:Uint8ClampedArray;
  constructor(public width:number, public height:number) {
    this.data=new Uint8ClampedArray(width*height*4);
  }
}

function installCanvas() {
  const painted:Pixels[]=[];
  // Keep the source image separate from seams and overlaid thread strokes.
  const brush=new Proxy({
    putImageData:(image:Pixels)=>painted.push(image),
    measureText:()=>({width:10}),
  },{get:(object,key)=>Reflect.get(object,key) ?? (()=>brush)});
  Object.assign(globalThis,{
    document:{createElement:()=>({getContext:()=>brush})},ImageData:Pixels,
    Path2D:class{moveTo(){} lineTo(){} quadraticCurveTo(){} roundRect(){} closePath(){}},
  });
  return painted;
}

test("interrupted upholstery stays private and a fresh cabin gets all four original patterns",()=>{
  const painted=installCanvas();
  const work=buildCabinFinishes();
  for(let i=0;i<6;i++)assert.equal(work.next().done,false);
  work.return(undefined!);
  assert.equal(painted.length,0);
  const finishes=buildNow(buildCabinFinishes)();
  const [grain,seam,weave,quilt]=painted;
  assert.equal(painted.length,4);
  assert.equal(seam,grain);
  assert.notEqual(finishes.saddle.map,finishes.trim.map);
  assert.equal(finishes.dash.map,finishes.saddle.map);
  assert.equal(finishes.trim.map,finishes.armrest.map);
  assert.equal(finishes.carpet.map,finishes.fabric.map);
  assert.equal(finishes.fabric.map,finishes.belt.map);
  for(const material of Object.values(finishes)) {
    assert.equal(material.map,material.bumpMap);
    assert.equal(material.map?.anisotropy,4);
  }
  // Sample the original independent height functions on the borders and
  // both sides of a strip boundary, including stitching and weave repeats.
  let seed=172;
  const byte=new Uint8ClampedArray(1);
  const rows=new Set([0,1,4,27,31,32,255,256,511]);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++) {
    seed=seed*16807%2147483647;
    if(!rows.has(y) || (x%17!==0 && x!==4 && x!==511))continue;
    const noise=209+26*(seed/2147483647-.5);
    const u=x/512,v=y/512;
    const height=noise+9*Math.sin(2*Math.PI*(u*70+.45*Math.cos(257*v))) *
      Math.sin(2*Math.PI*(v*58+.31*Math.sin(192*u)));
    const diamond=Math.abs(Math.sin(Math.PI*(u*5+v*5))*Math.sin(Math.PI*(u*5-v*5)));
    let pad=height+(60*Math.sqrt(diamond)-27);
    if((x%9-4)**2+(y%9-4)**2<2.5)pad-=53;
    const thread=noise+(((x+y)%4<2 ? 1:-1)*21+(y%2 ? 11:-11));
    const index=4*(512*y+x);
    for(const [image,n] of [[grain,height],[weave,thread],[quilt,pad]] as const) {
      byte[0]=n;
      assert.deepEqual(Array.from(image.data.subarray(index,index+4)),[byte[0],byte[0],byte[0],255]);
    }
  }
});

test("a fresh parked Skyhawk finishes every visible assembly after cancellation",()=>{
  const painted=installCanvas();
  const loading=buildParkedPlane();
  assert.equal(loading.next().done,false);
  loading.return(undefined!);
  assert.equal(painted.length,0);
  const plane=buildNow(buildParkedPlane)();
  assert.ok(plane.visible && plane.children.length>100);
  assert.equal(painted.length,4);
});

test("the parked Skyhawk matches the closed aircraft and omits the inspection engine",()=>{
  installCanvas();
  const parked=buildNow(buildParkedPlane)();
  const full=createAirframe(),state=newFlight();
  full.update(state,engineDisplay("chase",newInspection()),false);
  const live=new T.Group().add(full.plane,full.engine);
  function visible(root:T.Group) {
    const items:T.Mesh[]=[];
    root.updateMatrixWorld(true);
    root.traverseVisible(part=>{if(part instanceof T.Mesh)items.push(part);});
    return items;
  }
  const reference=visible(live),actual=visible(parked);
  assert.ok(reference.length>100);
  assert.equal(actual.length,reference.length);
  for(const [i,mesh] of actual.entries()) {
    const match=reference[i];
    assert.ok(mesh.matrixWorld.equals(match.matrixWorld));
    for(const key of ["position","normal","uv"])
      assert.deepEqual(mesh.geometry.attributes[key]?.array,match.geometry.attributes[key]?.array);
    assert.deepEqual(mesh.geometry.index?.array,match.geometry.index?.array);
    assert.equal(mesh.castShadow,match.castShadow);
    const {color,metalness,roughness,opacity}=mesh.material;
    const mat=match.material;
    assert.deepEqual([color,metalness,roughness,opacity],[mat.color,mat.metalness,mat.roughness,mat.opacity]);
  }
  function count(root:T.Group) {
    let meshes=0;
    root.traverse(part=>{if(part instanceof T.Mesh)meshes++;});
    return meshes;
  }
  assert.ok(count(live)-count(parked)>100);
  // The real aircraft must still expose its engine and moving cutaway.
  assert.equal(visible(full.engine).length,0);
  full.update(state,engineDisplay("engine",newInspection()),false);
  assert.ok(visible(full.engine).length>100);
});

test("the city groups fixed parts without losing surfaces, texture coordinates or individually sorted glass",()=>{
  installCanvas();
  function inspect(mode:"grouped"|"separate"){
    const root=buildNow(buildParkedPlane)(mode);
    root.position.set(17,4,-13);
    root.rotation.set(.19,1.2,-.06,"YZX");
    root.updateMatrixWorld(true);
    const totals=new Map<string,number>();
    const box=new T.Box3(),v=new T.Vector3();
    const glass:number[]=[];
    let meshes=0;
    root.traverseVisible(part=>{
      if(!(part instanceof T.Mesh))return;
      meshes++;
      const {geometry:g,material:m}=part;
      const key=[m.type,m.color.getHex(),m.metalness,m.roughness,m.opacity,part.castShadow,part.receiveShadow,
        !!m.map,!!m.bumpMap,!!g.attributes.normal,!!g.attributes.uv].join("/");
      const count=g.index?.count??g.attributes.position.count;
      totals.set(key,(totals.get(key)??0)+count);
      if(m.transparent)glass.push(count,...part.matrixWorld.elements);
      const xyz=g.attributes.position;
      for(let i=0;i<xyz.count;i++)box.expandByPoint(v.fromBufferAttribute(xyz,i).applyMatrix4(part.matrixWorld));
    });
    return {totals,glass,box,meshes};
  }
  const before=inspect("separate"),after=inspect("grouped");
  assert.ok(after.meshes<before.meshes/5);
  assert.deepEqual(after.totals,before.totals);
  assert.deepEqual(after.glass,before.glass);
  assert.ok(after.box.min.distanceTo(before.box.min)<1e-5 && after.box.max.distanceTo(before.box.max)<1e-5);
});
