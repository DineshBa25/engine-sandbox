import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { panelMotion } from "../src/components/powertrain/integra/panelMotion";
import { home } from "../src/city/plan";
import { curbHeight } from "../src/city/paving";
import { sidewalks } from "../src/city/sidewalks";
import { cityTraffic, locate, touchesCar } from "../src/city/mobility";
import { turnSign } from "../src/city/junctions";
import { arrival, curb, dispatchLoop, doors, dwell, loop, nearestBus, onward, stops } from "../src/city/bus/line";
import { rideBus, stopNotice } from "../src/city/bus/ride";
import { passengers } from "../src/city/bus/passengers";
import { streetSession } from "../src/city/walk";
import { buildMotorPool } from "../src/city/bus/render";
import { buildShelters } from "../src/city/bus/shelters";
import { scenery } from "../src/city/scenery";
import type { createCity } from "../src/city/world";
import { streetNetwork } from "../src/city/streets";
import { districts } from "../src/city/districts";
import { market } from "../src/city/market";
import { viaduct } from "../src/city/rail/viaduct";
import { taxiStands } from "../src/city/taxi/stands";
import { bays } from "../src/city/taxi/routes";
import { unitsPerMetre as scale } from "../src/components/powertrain/layout";

test("the downloadable coach has a real cabin, wheel pivots and reversible plug doors",async()=>{
  const bytes=await readFile("models/market-loop-7.glb");
  const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),"");
  const clip=animations.find(a=>a.name==="OpenBusDoors")!;
  assert.ok(clip && scene.getObjectByName("SeatsAndCab"));
  for(const axle of ["Front","Rear"]) for(const side of ["Left","Right"]) {
    const pivot=scene.getObjectByName(axle+side+"Wheel")!;
    assert.equal(pivot.position.y.toFixed(2),"0.41");
  }
  const move=panelMotion(scene,clip);
  const front=scene.getObjectByName("FrontLeaf")!,rear=scene.getObjectByName("RearLeaf")!;
  const closed=front.position.clone();
  move(true,2);
  assert.ok(front.position.x<2.14 && Math.abs(front.position.z-rear.position.z)>.069);
  move(false,2);
  assert.ok(front.position.distanceTo(closed)<1e-6);
});

test("the Market Loop follows 18 connected streets and five accessible curbs",()=>{
  assert.equal(loop.length,18);
  for(const l of loop) {
    assert.equal(onward(l).from,l.to);
    assert.ok(turnSign(l,onward(l))<=0);
  }
  const brush=new Proxy({},{get:()=>()=>brush});
  let canvases=0;
  Object.assign(globalThis,{document:{createElement:()=>{canvases++;return {getContext:()=>brush};}}});
  const city=scenery(new T.Group());
  streetNetwork(city);districts(city);market(city);viaduct(city);taxiStands(city);
  const f=cityTraffic(city.parking,true);
  const pool=buildMotorPool(city,f.buses);
  let step=pool.next(),bodySteps=0;
  while(!step.done) {
    assert.equal(city.world.getObjectByName("Alder Transit / 7 / EV 41"),undefined);
    const before=canvases;
    step=pool.next();
    const created=canvases-before;
    // The last step attaches one unpainted destination canvas to each bus.
    assert.ok(created<=(step.done ? f.buses.length+1:3));
    if(!created)bodySteps++;
  }
  assert.ok(bodySteps>=12);
  const render=step.value;
  const crowd=sidewalks(city);
  for(const [i,b] of f.buses.entries()) {
    const stop=stops[i];
    const height=city.pavingTops.height(stop.x,stop.z)!;
    assert.equal(height,curbHeight);
    const notice=(y:number)=>crowd.update({...home.truck,...stop,height:y},0,home.truck,true,{buses:f.buses});
    assert.equal(notice(height)?.busStop,stop);
    for(const level of [-3.1,10.82])assert.equal(notice(level)?.busStop,undefined);
    const {dx,dz}=b.lane;
    assert.equal(nearestBus(f.buses,stop,stop),b);
    for(const d of [-12,0,12]) {
      const a=stop.point(d,curb);
      assert.ok(!city.solids.blocked(a.x,a.z,0,1.2));
      assert.ok(!bays.some(rank=>touchesCar(rank,a.x,a.z,1.2)));
      assert.ok(city.parking.every(p=>Math.hypot(p.x-a.x,p.z-a.z)>4));
    }
    const pad=stop.point(0,12.2);
    assert.ok(!city.solids.blocked(pad.x,pad.z,0,1.1));
    assert.ok(touchesCar(b,b.x+3.84*dx,b.z+3.84*dz,.16,2.87));
    assert.ok(!touchesCar(b,stop.x,stop.z,.36));
    assert.ok(!f.cars.some(c=>c!==b && touchesCar(c,b.x,b.z,3.84)));
    render(stop,0);
    const root=city.world.getObjectByName("Alder Transit / 7 / EV "+(i+41))!;
    assert.ok(root && Math.hypot(root.position.x-b.x,root.position.z-b.z)<.01);
    const bounds=new T.Box3().setFromObject(root);
    assert.ok(bounds.max.y>3 && bounds.min.y>-.001);
  }
  const waiting=buildShelters(city);
  for(const stop of stops) {
    const before=canvases;
    assert.ok(!waiting.next().done,stop.name);
    assert.equal(canvases-before,2,stop.name);
    const wall=stop.point(0,12.89);
    assert.ok(city.solids.blocked(wall.x,wall.z,1,.1));
  }
  assert.ok(waiting.next().done);
  for(const s of stops) {
    assert.ok(!city.solids.blocked(s.x,s.z,0,.4));
    for(let j=-4;j<=4;j++) for(const v of [9.12,10.13,10.96]) {
      const p=s.point(j,v);
      assert.ok(!city.solids.blocked(p.x,p.z,0,.25));
    }
  }
});

test("a Market Loop bus reuses its attached display and only repaints when the message changes",()=>{
  const text:string[]=[];
  const brush=new Proxy({},{get:(_,key)=>key==="fillText" ?
    (value:string)=>text.push(value):()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group()),bus=dispatchLoop(0)[0];
  const pool=buildMotorPool(city,[bus]);
  let step=pool.next();
  while(!step.done)step=pool.next();
  const update=step.value;
  const sign=city.world.getObjectByName("Market Loop / stop display") as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
  const map=sign.material.map!;
  assert.equal(map.image.width,1);
  update({x:200,z:0},0);
  assert.equal(map.version,0);
  let changes=0;
  for(const stop of stops){
    Object.assign(bus,{lane:stop.lane,distance:stop.distance});
    for(const here of [false,true]){
      bus.bus.elapsed=here ? 1:0;
      text.length=0;
      update(bus,1);
      assert.deepEqual(text,["7",here ? "NOW AT":"NEXT STOP",stop.name]);
      assert.equal(sign.material.map,map);
      assert.equal(map.version,++changes);
      assert.equal(map.image.width,1024);
      assert.equal(map.image.height,160);
      update(bus,1.1);
      assert.equal(map.version,changes);
      assert.equal(text.length,3);
    }
  }
});

test("doors only open while stopped, packets preserve dwell, and every bus leaves on its route",()=>{
  const f=cityTraffic([],true),plane=cityTraffic([],true);
  for(let j=1;j<=440;j++) {
    f.step(.05,j*.05,home.truck);
    if(j%70===0) {
      assert.ok(plane.restore(f.snapshot()));
      for(const [i,b] of f.buses.entries()) {
        const other=plane.buses[i];
        assert.equal(other.lane,b.lane);
        assert.ok(Math.abs(other.bus.elapsed-b.bus.elapsed)<.001);
        assert.ok(Math.hypot(other.x-b.x,other.z-b.z)<.001);
      }
    }
    for(const b of f.buses) {
      if(doors(b.bus.elapsed)>0) assert.equal(b.speed,0);
      assert.equal(b.next,onward(b.lane));
    }
  }
  assert.ok(f.buses.every(b=>b.odometer>12));
  const bad=f.snapshot();
  bad[f.buses[0].id*6+5]=4*(dwell+1)*1000;
  assert.equal(plane.restore(bad),false);
  assert.equal(doors(dwell),0);
});

test("a waiting rider sees passengers transfer, boards, changes seats and alights only at an open door",()=>{
  const taxis=cityTraffic([],true),street=streetSession(),camera=new T.PerspectiveCamera();
  const city={taxis,seconds:0,ding(){},blocked:()=>false} as unknown as ReturnType<typeof createCity>;
  street.pose={...home.truck,x:stops[0].x,z:stops[0].z,height:curbHeight};
  const p=street.pose;
  const ride=()=>rideBus(street,camera,city);
  street.encounter=stopNotice(taxis.buses,p);
  street.carrying=true;
  street.action=true;
  assert.ok(ride() && street.waitBus && !street.bus);
  const b=taxis.buses[0];
  b.bus.elapsed=2;
  assert.ok(ride());
  assert.ok(street.bus && !street.waitBus);
  const dir=camera.getWorldDirection(new T.Vector3());
  assert.ok(dir.x*b.lane.dx+dir.z*b.lane.dz>.99);
  const seen=new Set<number>();
  for(let j=0;j<105;j++) {
    b.bus.elapsed=j*.1;
    passengers(taxis.buses,p,a=>{
      if(a.walking && Math.abs(a.x-b.x-b.lane.dx*3.06)<1.3) seen.add(a.id);
    });
  }
  assert.equal(seen.size,2);
  b.bus.elapsed=dwell;
  street.changeSeat=street.action=true;
  assert.ok(ride());
  assert.ok(Math.abs(camera.position.x/scale-b.x-.768)<.001);
  street.changeSeat=true;
  assert.ok(ride());
  assert.ok(Math.hypot(camera.position.x/scale-p.x,camera.position.z/scale-p.z)>9);
  const target=arrival(b).stop;
  assert.equal(target,stops[1]);
  b.lane=target.lane;
  b.next=onward(b.lane);
  b.distance=target.distance;
  b.bus.elapsed=.25;
  locate(b);
  assert.ok(ride());
  b.bus.elapsed=1.7;
  assert.ok(!ride());
  assert.equal(street.bus,undefined);
  assert.ok(street.carrying && p.height===0 && Math.hypot(p.x-target.x,p.z-target.z)<.2);
});
