import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { fleet } from "../src/city/fleet";
import { streetModels } from "../src/city/fleet/streetModels";
import { silhouette } from "../src/city/fleet/distant";
import { roadBodies, roadModel, isTaxi, trafficBodies } from "../src/city/fleet/specs";
import { driverAnchor } from "../src/city/fleet/interiors";
import { vehicles } from "../src/components/powertrain/vehicles";
import { cityTraffic, touchesCar } from "../src/city/mobility";
import { home } from "../src/city/plan";

const flow=cityTraffic();
test("traffic-only models have distinct silhouettes, working lights and four wheel pivots",()=>{
  const profiles=new Set<string>();
  for(const [kind,car] of streetModels()) {
    const size=new T.Box3().setFromObject(car,true).getSize(new T.Vector3());
    const spec=trafficBodies[kind];
    assert.ok(Math.abs(size.x-spec.length)<.13 && Math.abs(size.y-spec.height)<.012,kind);
    profiles.add(size.toArray().join("/"));
    assert.equal(car.children.filter(c=>c.name==="wheel").length,4);
    const tags=new Set<string>();
    let count=0;
    car.traverse(c=>{
      if(c instanceof T.Mesh) {
        tags.add(c.material.name);
        count+=(c.geometry.index?.count??c.geometry.attributes.position.count)/3;
      }
    });
    assert.ok(count>10000 && count<19000);
    for(const name of ["paint","glass","signal","brake","led","leather","alloy","SideMirror"]) assert.ok(tags.has(name));
    assert.ok(car.getObjectByName("SteeringWheel"));
    const [x,y,z]=driverAnchor[kind];
    const eye=new T.Vector3(x,y+.61,z);
    for(const d of [new T.Vector3(-1,0,0),new T.Vector3(0,0,1)]) {
      const hit=new T.Raycaster(eye,d).intersectObject(car,true)[0];
      assert.equal((hit.object as T.Mesh).material.name,"glass",kind);
    }
    const {trim,shell}=silhouette(kind,car);
    assert.ok(trim.attributes.position.count+shell.attributes.position.count<1800);
    assert.ok(flow.cars.filter(c=>roadModel(c)===kind).length>30);
  }
  assert.equal(profiles.size,5);
});
test("the road and flight simulations assign identical models across the entire fleet",()=>{
  const copy=cityTraffic();
  copy.restore(flow.snapshot());
  const identities=flow.cars.map(roadModel);
  assert.deepEqual(copy.cars.map(roadModel),identities);
  assert.deepEqual(new Set(identities),new Set(Object.keys(trafficBodies)));
  for(const car of copy.cars) {
    if(isTaxi(car)) assert.equal(roadModel(car),"prius");
    if(car.responder) assert.equal(roadModel(car),"bronco");
  }
});

for(const kind of ["sierra","integra"] as const) test(kind+" traffic GLB keeps the body, seats, glazing, four moving hubs and working lenses",async()=>{
  const bytes=await readFile("models/traffic/"+kind+".glb");
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,"");
  const root=scene.children[0];
  const {length,height}=roadBodies[kind];
  const box=new T.Box3().setFromObject(root,true);
  const size=box.getSize(new T.Vector3());
  assert.ok(Math.abs(size.x-length)<.01 && Math.abs(size.y-height)<.01);
  assert.ok(Math.abs(box.min.y)<.005);
  const [x,y,z]=driverAnchor[kind];
  const eye=new T.Vector3(x,y+.6,z);
  for(const d of [new T.Vector3(-1,0,0),new T.Vector3(0,0,1)]) {
    const hit=new T.Raycaster(eye,d).intersectObject(root,true)[0];
    assert.equal((hit.object as T.Mesh).material.name,"glass");
  }
  const down=new T.Raycaster(eye,new T.Vector3(0,-1,0)).intersectObject(root,true)[0];
  assert.ok(Math.abs(down.point.y-y)<.02);
  const car={...flow.cars.find(c=>roadModel(c)===kind)!,heading:Math.PI,x:0,z:0,braking:true};
  const {radius,wheelbase}=vehicles[kind];
  car.odometer=radius*Math.PI/2;
  assert.ok(touchesCar(car,length*.5,0,.01));
  assert.ok(!touchesCar(car,length*.5+.02,0,.01));
  const world=new T.Group(),draw=fleet(world,[]);
  const viewer={...home.truck,x:0,z:0};
  draw([car],viewer,0);
  const start=world.children.length;
  const triangles=(g:T.BufferGeometry)=>(g.index?.count ?? g.attributes.position.count)/3;
  let original=0;
  root.traverse(part=>{
    if(part instanceof T.Mesh) original+=triangles(part.geometry);
  });
  draw.register(kind,root);
  const batch=world.children.slice(start) as T.InstancedMesh[];
  assert.ok(batch.every(m=>!m.visible && m.count===0));
  draw([car],viewer,1);
  assert.ok(batch.every(m=>m.visible===(m.count>0)));
  assert.equal(batch.length,10);
  assert.equal(batch.filter(m=>m.count===1).length,8);
  const near=batch.filter(m=>m.count);
  assert.equal(near.reduce((n,m)=>n+triangles(m.geometry),0),original);
  assert.ok(near.reduce((n,m)=>n+m.geometry.attributes.position.count,0)<original*3);
  const tris=batch.reduce((n,m)=>n+triangles(m.geometry),0);
  assert.ok(tris<20000 && tris>10000);
  const lamps=batch.find(m=>m.geometry.attributes.lens)!;
  assert.deepEqual(new Set(lamps.geometry.attributes.lens.array),new Set([0,1,3,4]));
  const state=new T.Color();
  lamps.getColorAt(0,state);
  assert.equal(state.r,1);
  const pose=new T.Matrix4();
  const hubs=[];
  for(const m of batch) if(m.count) {
    m.getMatrixAt(0,pose);
    if(pose.elements[13]<.1) continue;
    hubs.push(pose.elements[12]);
    assert.ok(Math.abs(pose.elements[13]-radius-.009)<.001);
    assert.ok(Math.abs(pose.elements[1]-1)<.001);
  }
  assert.equal(hubs.length,4);
  assert.ok(Math.abs(Math.max(...hubs)-Math.min(...hubs)-wheelbase)<.001);
  draw([car],{...viewer,height:200},2);
  assert.equal(batch.filter(m=>m.count===1).length,2);
});
