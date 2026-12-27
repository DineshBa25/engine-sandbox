import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { streetSession, walkingCamera } from "../src/city/walk";
import { home } from "../src/city/plan";
import { insideCafe, local, room, stools, door, counter, seatAt, isFlagship, ledge } from "../src/city/cafe/plan";
import { unitsPerMetre as scale, vehicleLayout } from "../src/components/powertrain/layout";
import { orderAt, service, sameCounter } from "../src/city/coffee";
import { scenery } from "../src/city/scenery";
import { streetNetwork } from "../src/city/streets";
import { districts } from "../src/city/districts";
import { sidewalks } from "../src/city/sidewalks";
import { carriesUmbrella } from "../src/city/weather/umbrellas";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})},window:handlers});
const city=scenery(new T.Group());
streetNetwork(city);
districts(city);
// Fixed-size moving parts such as storefront glazing also update their
// instance matrices. Track the meshes added by sidewalk life separately.
const beforeSidewalks=new Set(city.world.children);
const life=sidewalks(city);
const driver=home.truck;
const blocked=city.solids.blocked;
const cafes=city.storefronts.filter(s=>s.kind===0);

test("Market Street has a real opening and a glazed, weatherproof ground floor below solid upper floors",()=>{
  assert.equal(cafes.filter(isFlagship).length,1);
  assert.ok(!blocked(door.x,door.z,0,.29));
  const glass=local(7,room.front);
  assert.ok(blocked(glass.x,glass.z,0,.29));
  const ray=new T.Raycaster(new T.Vector3(glass.x,1.58,glass.z-1),new T.Vector3(0,0,1),0,1.5);
  const panes=city.world.children.filter(c=>c instanceof T.Mesh && c.material.transparent && c.geometry instanceof T.PlaneGeometry);
  city.world.updateMatrixWorld();
  assert.ok(ray.intersectObjects(panes).length);
  ray.ray.origin.x=door.x;
  assert.equal(ray.intersectObjects(panes).length,0);
  for(const p of [local(8,-3),local(-2,-4),counter]) {
    assert.ok(insideCafe(p));
    assert.ok(!blocked(p.x,p.z,0,.29));
    assert.ok(blocked(p.x,p.z,room.ceiling,.1));
    assert.ok(!carriesUmbrella({...p,id:10,walking:true,facing:0},1));
  }
  for(const p of [local(0,-10),local(10,-5.2),local(16,-1),local(-7,-3)]) assert.ok(blocked(p.x,p.z,0,.29));
});

test("walk from the default parking spot to the bar and take coffee to a window stool",()=>{
  let handedOver=0;
  const sim={cafes,blocked,serve(){handedOver++;}} as unknown as ReturnType<typeof createCity>;
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement,"integra");
  assert.ok(walk.enter(sim,driver));
  const p=session.pose!;
  session.keys.add("w");
  for(let i=0;i<105;i++) walk.update(sim,driver,.05);
  session.keys.clear();
  assert.ok(Math.hypot(counter.x-p.x,counter.z-p.z)<.5);
  assert.equal(session.rank,undefined);
  session.encounter=life.update(p,5,driver,true);
  assert.equal(session.encounter?.cafe,"cortado");
  session.action=true;
  walk.update(sim,driver,.05);
  assert.equal(session.pending?.drink,"cortado");
  session.pending!.ready=0;
  walk.update(sim,driver,.05);
  assert.equal(handedOver,1);
  assert.ok(session.carrying);
  for(const stool of stools) {
    Object.assign(p,stool,{z:stool.z-1});
    assert.ok(!blocked(p.x,p.z,0,.29));
    assert.equal(seatAt(p),stool);
    const initial={...p},y=camera.position.y;
    session.toggleStool=true;
    walk.update(sim,driver,.05);
    assert.equal(session.seat?.stool,stool);
    assert.equal(p.heading,-Math.PI/2);
    assert.ok(camera.position.y<y);
    const cup=camera.getObjectByName("Takeaway")!;
    const pos=cup.getWorldPosition(new T.Vector3());
    assert.ok(Math.abs(pos.z-ledge.z*scale)<1e-6);
    const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
    assert.ok(Math.abs(pos.y-ground-ledge.y*scale-.0685*cup.scale.y)<1e-6);
    p.heading+=1.32;
    p.pitch=-.5;
    session.keys.add("w");
    walk.update(sim,driver,.1);
    assert.equal(p.z,stool.z);
    assert.ok(pos.distanceTo(cup.getWorldPosition(new T.Vector3()))<1e-6);
    if(stool===stools[stools.length-1]) {
      session.action=true;
      walk.update(sim,driver,.05);
      assert.ok(!session.carrying);
      assert.match(session.reply!,/Maple/);
    }
    session.toggleStool=true;
    walk.update(sim,driver,.05);
    assert.deepEqual(p,initial);
  }
  session.toggleStool=true;
  walk.update(sim,driver,.05);
  walk.dispose();
  assert.equal(session.seat,undefined);
});

test("only the right barista prepares the order and conversations don't leak through the glass",()=>{
  const p={...driver,...counter};
  const e=life.update(p,2,driver,true)!;
  const order=orderAt(e,12);
  assert.ok(sameCounter(order,e));
  for(const now of [11,12,13,14,15]) {
    const ticket=service(order,now)!;
    assert.equal(ticket.progress,Math.min(1,Math.max(0,(now-12)/2)));
    life.update(p,now,driver,true,{order:ticket});
    const serving=life.near.filter(r=>r.serving!==undefined);
    assert.equal(serving.length,1);
    assert.equal(serving[0].drink,"cortado");
    assert.equal(serving[0].serving,ticket.progress);
  }
  const outside=life.update({...driver,...local(0,3.8)},4,driver,true);
  assert.equal(outside?.cafe,"house");
  assert.ok(!sameCounter(order,outside));
  const indoor=life.update({...driver,...local(0,-.42)},4,driver,true);
  assert.equal(indoor?.action,"Join table");
  const patio=life.update({...driver,...local(0,.87)},4,driver,true);
  assert.notEqual(patio?.action,"Join table");
  assert.equal(seatAt(local(7.64,.52)),undefined);
});

test("busy crowds stay inside instancing budgets, including talking faces and umbrellas",()=>{
  city.front.rain.value=1;
  for(let i=0;i<30;i++) {
    life.update({...driver,...local(-18+1.32*i,4)},i*1.71,driver,true);
    const counts=new Map<string,number>();
    for(const m of city.world.children) if(!beforeSidewalks.has(m) && m instanceof T.InstancedMesh && m.instanceMatrix.usage===T.DynamicDrawUsage && m.name) {
      assert.ok(m.count<m.instanceMatrix.count,m.name);
      counts.set(m.name,m.count);
    }
    assert.equal(counts.get("Faces"),counts.get("Jackets"));
    assert.ok(counts.get("Faces")!>20);
    assert.ok(counts.get("Pedestrian umbrellas")!>0);
  }
});
