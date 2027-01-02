import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {buildNow} from "../src/city/entry";
import {greenBlock} from "../src/city/neighborhood";
import {curbHeight,lawnHeight} from "../src/city/paving";
import {marinaGardens} from "../src/city/park/marina";
import {trailGuide} from "../src/city/orchardEntry";
import {atMarina,board,marinaBlock,promenade,shelters} from "../src/city/park/marinaWalk";
import {scenery} from "../src/city/scenery";

const brush=new Proxy({},{get:()=>()=>brush});
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
const {first,last,axis,top,run}=promenade;

test("Marina Way has one surface from the sidewalk up the ramp, past both seats and onto the cross path",()=>{
  const city=scenery(new T.Group()),part=city.part;
  const slabs:T.Mesh[]=[];
  let area=0;
  city.part=(...args)=>{
    const [kind,,x,y,z,l,h,w,,rotation]=args;
    if(kind==="trail" || kind==="turf" && z<marinaBlock.z && x>marinaBlock.x){
      const mesh=new T.Mesh(new T.BoxGeometry(l,h,w));
      mesh.position.set(x,y,z);
      if(rotation)mesh.quaternion.copy(rotation);
      mesh.updateMatrixWorld();
      slabs.push(mesh);
      area+=l*w*(rotation ? 1-2*rotation.x**2:1);
    }
    part(...args);
  };
  greenBlock(city,marinaBlock,true);
  assert.ok(Math.abs(area-88*53)<1e-6);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  function check(x:number,z:number,height:number){
    const floor=city.pavingTops.height(x,z);
    assert.ok(floor!==undefined && Math.abs(floor-height)<1e-6);
    ray.ray.origin.set(x,2,z);
    const hits=ray.intersectObjects(slabs);
    // The buried end face of the tilted slab extends 7 mm under the
    // landing. Count walkable tops and require the first hit to be one.
    const tops=hits.filter(hit=>hit.face!.normal.y>.99);
    assert.equal(new Set(tops.map(hit=>hit.object)).size,1,`paving top at ${x}, ${z}`);
    assert.equal(hits[0],tops[0]);
    assert.ok(Math.abs(hits[0].point.y-height)<1e-5);
  }
  for(const d of [.001,.5,1,run-.001,run+.001,8,26,47,last-first-.001]){
    const h=Math.min(top,curbHeight+.04*d);
    for(const dx of [-1.34,0,1.34])check(axis+dx,first+d,h);
  }
  assert.equal(city.pavingTops.height(axis,first-.005),curbHeight);
  assert.equal(city.pavingTops.height(axis,last+.005),top);
  for(const {x,z} of shelters){
    check(x,z,top);
    for(const offset of [-2,2])check(x,z+offset,lawnHeight);
  }
});

test("the sidewalk and garden walk stay clear of every post, with both benches and the field guide in reach",()=>{
  const city=scenery(new T.Group());
  greenBlock(city,marinaBlock,true);
  const show=buildNow(marinaGardens)(city);
  for(let z=first;z<last;z+=.15)
    for(const dx of [-1,0,1])assert.equal(city.solids.blocked(axis+dx,z,top,.35),false);
  for(let x=665;x<731;x+=.25)assert.equal(city.solids.blocked(x,first-1.2,curbHeight,.35),false);
  for(const {x,z,side} of shelters){
    const visitor={x:x-side,z};
    assert.ok(!city.solids.blocked(visitor.x,z,top,.35));
    assert.ok(city.solids.blocked(x,z,top,.35));
    const seat=atMarina(visitor)?.place;
    assert.deepEqual(seat?.stool,{x,z});
    assert.equal(Math.cos(seat!.heading!),side);
    assert.equal(atMarina({x:axis,z}),undefined);
  }
  assert.match(atMarina({x:board.x,z:board.z-1.68})?.use?.()??"",/camas/);
  assert.equal(atMarina({x:board.x,z:board.z+1}),undefined);
  const camera=new T.PerspectiveCamera(68,1.8,.02,1600);
  camera.position.set(axis,1.7,first-1.17);
  camera.lookAt(axis,1,first+5);
  const beds=city.world.children.find(o=>o.name.includes("coastal strawberry")) as T.Mesh;
  const full=beds.geometry.index!.count;
  city.view.prepare(camera);
  show();
  assert.ok(beds.visible);
  const entry=beds.geometry.drawRange.count;
  assert.ok(entry>0 && entry<full);
  camera.position.z=first-85;
  city.view.prepare(camera);
  show();
  const distant=beds.geometry.drawRange.count;
  assert.ok(beds.visible && distant>0 && distant<entry);
  camera.position.z=first-500;
  city.view.prepare(camera);
  show();
  assert.equal(beds.visible,false);
  camera.position.z=first-1.17;
  city.view.prepare(camera);
  show();
  assert.ok(beds.visible);
  // The two detail thresholds overlap to avoid flicker. Returning from
  // far away can retain a coarser row at the outer edge of that overlap.
  assert.ok(beds.geometry.drawRange.count>distant);
  city.view.prepare();
  show();
  assert.equal(beds.geometry.drawRange.count,full);
});

test("the opaque guide faces both directions and stays visible in the rear view",()=>{
  const city=scenery(new T.Group());
  const show=buildNow(marinaGardens)(city);
  const guide=city.world.children.find(o=>o.name.endsWith("field guide")) as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>;
  const beds=city.world.children.find(o=>o.name.includes("coastal strawberry")) as T.Mesh;
  assert.ok(guide.renderOrder<beds.renderOrder && guide.material.depthWrite);
  assert.equal(guide.material.alphaTest,0);
  assert.equal(guide.material.map!.image.width,1024);
  assert.equal(guide.material.map!.image.height,1024);
  assert.equal(guide.material.map!.anisotropy,4);
  const camera=new T.PerspectiveCamera(68,1.8,.02,1600);
  const mirror=camera.clone();
  for(const side of [-1,1]){
    camera.position.set(board.x+.1,1.3,board.z+side*3);
    mirror.position.copy(camera.position);
    camera.lookAt(camera.position.x,1.3,board.z+side*5);
    mirror.lookAt(camera.position.x,1.3,board.z);
    city.view.prepare(camera,mirror);
    show();
    assert.ok(guide.visible && !guide.layers.test(camera.layers) && guide.layers.test(mirror.layers));
    const ray=new T.Raycaster();
    ray.layers.mask=mirror.layers.mask;
    ray.setFromCamera(new T.Vector2(),mirror);
    const hits=ray.intersectObject(guide);
    assert.equal(hits.length,1);
    assert.equal(hits[0].face!.normal.z,side);
    assert.ok(Math.abs(hits[0].distance-2.887)<.001);
  }
  city.view.prepare(camera);
  show();
  assert.equal(guide.visible,false);
  // The separate map across Southport is also a single front face.
  camera.position.set(trailGuide.x,1.54,trailGuide.z-2);
  camera.lookAt(trailGuide.x,1.54,trailGuide.z);
  city.view.prepare(camera);
  show();
  assert.ok(guide.visible && guide.layers.test(camera.layers));
  // The illustrated face plus two cut timber posts and their stone bases.
  // No pieces of the guide on the park side of the crossing are in range.
  const {start,count}=guide.geometry.drawRange;
  assert.equal(count,6+4*8*6);
  for(let i=start;i<start+count;i++){
    const v=guide.geometry.index!.getX(i);
    assert.ok(Math.abs(guide.geometry.attributes.position.getX(v)-trailGuide.x)<1.5);
    const t=guide.geometry.attributes.uv.getY(v);
    assert.ok(i<start+6 ? t>48/1024:t<48/1024);
  }
  const ray=new T.Raycaster();
  ray.layers.mask=camera.layers.mask;
  ray.setFromCamera(new T.Vector2(),camera);
  const hits=ray.intersectObject(guide);
  assert.equal(hits.length,1);
  assert.ok(Math.abs(hits[0].face!.normal.z+1)<1e-6);
  assert.ok(Math.abs(hits[0].distance-1.901)<.001);
});

test("the trail map hides distant blocks only within its backing and for the lens reading it",()=>{
  const city=scenery(new T.Group());
  buildNow(marinaGardens)(city);
  const {x,z}=trailGuide,y=1.547;
  const lens=new T.PerspectiveCamera(72,1.8,.05,2400);
  const second=lens.clone();
  for(const sign of [-1,1]){
    lens.position.set(x,y,z-3*sign);
    lens.lookAt(x,y,z);
    const block=new T.Box3().setFromCenterAndSize(new T.Vector3(x,10,z+300*sign),new T.Vector3(120,20,40));
    city.view.prepare(lens);
    assert.equal(city.view.boxMask(block),1);
    assert.equal(city.view.streetMask(block),0);
    for(const shift of [[60,0,0],[-60,0,0],[0,60,0],[0,-80,0]] as const)
      assert.equal(city.view.streetMask(block.clone().translate(new T.Vector3(...shift))),1);
    // Neither the near face of the guide nor the trees above it disappear.
    assert.equal(city.view.streetMask(new T.Box3().setFromCenterAndSize(
      new T.Vector3(x,y,z),new T.Vector3(2.46,1.62,.17))),1);
    second.position.set(x+2.5,y,z-3*sign);
    second.lookAt(x+2.5,y,z);
    city.view.prepare(lens,second);
    const mask=city.view.streetMask(block);
    assert.ok((second.layers.mask&mask) && !(lens.layers.mask&mask));
    lens.near=3.05;
    lens.updateProjectionMatrix();
    city.view.prepare(lens);
    assert.equal(city.view.streetMask(block),1);
    lens.near=.05;
    lens.updateProjectionMatrix();
  }
});
