import {test} from "node:test";
import assert from "node:assert/strict";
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

test("a fresh parked Skyhawk finishes the airframe and hidden engine after cancellation",()=>{
  const painted=installCanvas();
  const loading=buildParkedPlane();
  assert.equal(loading.next().done,false);
  loading.return(undefined!);
  assert.equal(painted.length,0);
  const model=buildNow(buildParkedPlane)();
  const [plane,engine]=model.children;
  assert.equal(model.children.length,2);
  assert.ok(plane.visible && plane.children.length>100);
  assert.ok(engine.children.length>0 && !engine.children[0].visible);
  assert.equal(painted.length,4);
});
