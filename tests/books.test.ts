import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { home } from "../src/city/plan";
import { scenery } from "../src/city/scenery";
import { streetNetwork } from "../src/city/streets";
import { districts } from "../src/city/districts";
import { sidewalks } from "../src/city/sidewalks";
import { identity } from "../src/city/retail/identity";
import { shelters } from "../src/city/bus/shelters";
import { arrival, onward, stops } from "../src/city/bus/line";
import { cityTraffic, locate } from "../src/city/mobility";
import { viaduct } from "../src/city/rail/viaduct";
import { taxiStands } from "../src/city/taxi/stands";
import { bookClub } from "../src/city/books/visitors";
import { handoff, submit, current, newLoan } from "../src/city/books/club";
import { editions } from "../src/city/books/editions";
import { insideBooks, store, local, shopParking, library, desk, reader, returnParking } from "../src/city/books/plan";
import { walkingCamera, streetSession } from "../src/city/walk";
import { directions } from "../src/city/navigation";
import type { createCity } from "../src/city/world";
import { dogPosition } from "../src/city/people";
import { carriesUmbrella } from "../src/city/weather/umbrellas";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})},window:handlers});
const city=scenery(new T.Group());
streetNetwork(city);districts(city);viaduct(city);taxiStands(city);shelters(city);
const life=sidewalks(city);
const blocked=city.solids.blocked;
const taxis=cityTraffic(city.parking,true);
const sim={seconds:0,cafes:city.storefronts.filter(s=>!s.kind),taxis,ding(){},
  blocked:(x:number,z:number,h:number,r:number)=>blocked(x,z,h,r)||life.blocked(x,z,r),
} as unknown as ReturnType<typeof createCity>;

test("Market has actual recessed stock and glazing, with an open exchange door and solid upper floors",()=>{
  assert.equal(city.storefronts.length,109);
  assert.equal(new Set(city.storefronts.map(s=>identity(s).name)).size,30);
  const stock=city.world.children.filter((m):m is T.InstancedMesh=>m instanceof T.InstancedMesh &&
    m.geometry.name==="Window display" && m.material instanceof T.MeshStandardMaterial && m.material.vertexColors && !m.frustumCulled);
  const eye={...home.truck,...shopParking};
  life.update(eye,0,eye,false);
  // Two general displays per trade plus the florist and juice counter.
  assert.equal(stock.length,14);
  assert.ok(stock.reduce((n,m)=>n+m.instanceMatrix.count,0)>900);
  assert.ok(stock.some(m=>m.count>0 && (m.geometry.index?.count ?? m.geometry.attributes.position.count)>1200));
  life.update({...eye,x:-2070},0,eye,false);
  assert.ok(stock.every(m=>!m.count));
  const glass=local(3,store.front);
  assert.ok(blocked(glass.x,glass.z,0,.29));
  assert.ok(!blocked(desk.x,desk.z,0,.29));
  assert.ok(blocked(desk.x,desk.z,3.7,.29));
  const ray=new T.Raycaster(new T.Vector3(glass.x,1.63,glass.z+1),new T.Vector3(0,0,-1),0,1.44);
  const panes=city.world.children.filter(c=>c instanceof T.Mesh && c.material.transparent && c.geometry instanceof T.PlaneGeometry);
  city.world.updateMatrixWorld();
  assert.ok(ray.intersectObjects(panes).length);
  ray.ray.origin.x=desk.x;
  assert.equal(ray.intersectObjects(panes).length,0);
  for(const stop of [shopParking,returnParking]) {
    const route=directions(stop.name);
    route.update(home.truck);
    assert.ok(route.state.points.length && route.state.metres>40);
    route.update(stop);
    assert.equal(route.state.instruction,"Arrived");
    assert.ok(!blocked(stop.x,stop.z,0,1.29));
  }
});

test("readers and the cart dog stay out of the shelves, shelter, road and each other",()=>{
  for(let t=0;t<35;t+=.2) {
    const people:{x:number;z:number}[]=[];
    for(const p of [reader,desk]) bookClub(p,t,r=>{
      if(insideBooks(r)) assert.ok(!carriesUmbrella(r,1));
      if(!r.seated) assert.ok(!blocked(r.x,r.z,0,.21),JSON.stringify(r));
      if(r.dog) {
        const dog=dogPosition(r,t);
        assert.ok(!blocked(dog.x,dog.z,0,.27));
        assert.ok(dog.x< -1011.45);
      }
      assert.ok(people.every(a=>Math.hypot(r.x-a.x,r.z-a.z)>.612));
      people.push(r);
    },()=>{});
    assert.equal(people.length,8);
  }
});

test("borrow a real book, ride the live loop to Library Street and return it to Tess",()=>{
  const s=streetSession(),camera=new T.PerspectiveCamera(72,1.6);
  const walk=walkingCamera(s,camera,handlers as HTMLCanvasElement,"integra");
  const driver={...home.truck,...shopParking};
  function tick(t:number) {
    s.encounter=life.update(s.pose!,t,driver,true,{buses:taxis.buses});
    walk.update(sim,driver,.05);
  }
  function approach(steps:number) {
    s.keys.add("w");
    for(let i=0;i<steps;i++) tick(i*.05);
    s.keys.clear();
  }
  assert.ok(walk.enter(sim,driver));
  approach(105);
  assert.equal(s.encounter?.book,"desk");
  s.action=true;tick(6);
  const obj=camera.getObjectByName("Port Alder short stories")!;
  assert.ok(s.loan.borrowed && obj.visible);
  assert.equal(obj.children.length,3);
  for(const aspect of [.48,1.6]) {
    camera.aspect=aspect;
    camera.updateProjectionMatrix();
    tick(6);
    camera.updateMatrixWorld();
    assert.equal(obj.children[0].visible,aspect>1);
    const page=obj.children[1].children[2] as T.Mesh;
    const positions=page.geometry.attributes.position;
    for(let corner=0;corner<positions.count;corner++) {
      const clip=new T.Vector3().fromBufferAttribute(positions,corner)
        .applyMatrix4(page.matrixWorld).project(camera);
      assert.ok(Math.abs(clip.x)<1 && clip.y<1 && clip.y>-.65 && Math.abs(clip.z)<1);
    }
  }
  walk.exit();
  assert.ok(!obj.visible && s.loan.borrowed);
  const market=stops.find(s=>s.name==="Market Station")!;
  s.pose={...driver,...market.point(3.06,9.52)};
  const bus=taxis.buses.find(b=>arrival(b).stop===market)!;
  bus.bus.elapsed=2;
  s.action=true;tick(8);
  assert.equal(s.bus?.requested,library);
  s.loan.reading=true;tick(9);
  assert.ok(obj.visible && s.bus);
  for(const target of stops.slice(0,4)) {
    bus.lane=target.lane;
    bus.next=onward(bus.lane);
    bus.distance=target.distance;
    bus.bus.elapsed=2;
    locate(bus);
    tick(10);
    if(target!==library) assert.ok(s.bus && obj.visible);
  }
  assert.ok(!s.bus && !s.loan.reading);
  approach(48);
  assert.equal(s.encounter?.book,"reader");
  s.action=true;tick(13);
  assert.ok(s.loan.quiz);
  s.loan.answer=0;tick(14);
  assert.ok(s.loan.borrowed && obj.visible && s.reply===editions[0].clue);
  s.loan.reading=false;
  s.action=true;tick(15);
  s.loan.answer=1;tick(16);
  assert.ok(!s.loan.borrowed && !s.loan.quiz && !obj.visible);
  assert.equal(s.loan.returned,1);
  walk.dispose();
  assert.ok(!camera.getObjectByName(obj.name));
});

test("only the right reader can accept a loan; each complete round rotates three stories",()=>{
  const loan=newLoan();
  for(let i=0;i<4;i++) {
    handoff(loan,reader);
    assert.ok(!loan.quiz && !loan.borrowed);
    handoff(loan,desk);
    const edition=editions[i%editions.length];
    assert.equal(current(loan),edition);
    loan.reading=false;
    handoff(loan,home.truck);
    assert.ok(!loan.quiz);
    handoff(loan,reader);
    assert.ok(loan.quiz);
    loan.answer=edition.correct===1 ? 1:0;
    assert.equal(submit(loan),edition.reply);
    assert.equal(submit(loan),undefined);
    assert.equal(loan.returned,i+1);
  }
});
