import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { setTimeout as wait } from "node:timers/promises";
import { home } from "../src/city/plan";
import { captureRoad, corner, validRoad } from "../src/city/roadFrame";
import { roadCompanion } from "../src/city/companions";
import { streetSession } from "../src/city/walk";
import { createIntegra } from "../src/components/powertrain/integra";
import { roadMotion } from "../src/components/powertrain/roadMotion";
import { stoppedTelemetry } from "../src/components/powertrain/layout";
import { handles } from "../src/components/powertrain/integra/latches";
import { roadBodies, type RoadModel } from "../src/city/fleet/specs";

function drive() {
  Object.assign(globalThis,{location:{search:""},window:new EventTarget(),
    localStorage:{getItem:(key:string)=>key==="sim.model" ? "integra":null,setItem(){}}});
  const {wheels}=createIntegra();
  const motion=roadMotion(2.736,.779,true);
  motion.turn(-.384,1);
  const street=streetSession();
  street.indicators.select("left");
  street.indicators.tick(.139,motion.steer);
  for(const wheel of wheels) wheel.rotateZ(.71+corner(wheel.parent!.position));
  const read=captureRoad("integra","ddeeaa",wheels.reverse(),motion,street);
  const state={...stoppedTelemetry,brake:72,transmission:"R" as const};
  return {street,sample:()=>read(state)};
}

test("the plane sees all road rigs, with the right per-corner roll, steering, paint and occupants",()=>{
  const {sample}=drive();
  const s=sample();
  assert.ok(validRoad(s));
  assert.equal(s.phase,2);
  assert.deepEqual(s.spin.map(v=>Math.round(v*100)),[71,171,271,-257]);
  const car=roadCompanion();
  for(const kind of Object.keys(roadBodies) as RoadModel[]) {
    car.update({...s,kind},.05);
    const visible=car.root.children.filter(o=>o.visible);
    assert.equal(visible.length,1);
    const root=visible[0];
    assert.ok(root.getObjectByName("Driver")!.visible);
    const hubs=root.children.filter(w=>w.name==="wheel" || w.name.endsWith("Hub"));
    assert.equal(hubs.length,4,kind);
    for(const hub of hubs) {
      const i=corner(hub.position);
      const wheel=kind==="integra" ? hub.children[0]:hub;
      assert.equal(wheel.rotation.z,s.spin[i],kind);
      assert.equal(hub.rotation.y,i===0 ? s.leftSteer:i===1 ? s.rightSteer:0,kind);
    }
    const materials=new Map<string,T.MeshStandardMaterial>();
    root.traverse(c=>{if(c instanceof T.Mesh) materials.set(c.material.name,c.material);});
    assert.equal(materials.get("paint")!.color.getHex(),0xddeeaa,kind);
    if(kind==="integra" || kind==="sierra") {
      const tail=materials.get(kind==="integra" ? "tail":"tailLamp")!;
      const stop=materials.get("stopLamp")!;
      assert.equal(tail.emissiveIntensity,1.54);
      assert.equal(stop.emissiveIntensity,1.76);
      const released={...s,kind,brake:false};
      car.update(released,.05,undefined,1);
      assert.equal(tail.emissiveIntensity,.44);
      assert.equal(stop.emissiveIntensity,0);
      car.update(released,.05,undefined,0);
      assert.equal(tail.emissiveIntensity,0);
      car.update({...released,beam:"high"},.05);
      assert.equal(tail.emissiveIntensity,.44);
      assert.equal(stop.emissiveIntensity,0);
      assert.equal(materials.get("leftSignal")!.emissiveIntensity,3.4);
      assert.equal(materials.get("rightSignal")!.emissiveIntensity,0);
      assert.equal(materials.get("reverseLamp")!.emissiveIntensity,2.5);
    }
  }
  car.update(undefined,1);
  assert.equal(car.root.children.length,Object.keys(roadBodies).length);
  assert.ok(!car.root.getObjectByName("Driver")!.visible);
  car.dispose();
});

test("getting out in the driving tab moves the occupant onto the sidewalk and opens the actual flight-view panels",()=>{
  const {street,sample}=drive();
  const car=roadCompanion();
  street.pose={...home.truck,x:-371.5};
  street.roofOpen=true;
  street.inspection.open="Hatch";
  const s=sample();
  assert.ok(validRoad(s));
  assert.equal(s.walker?.walking,false);
  assert.ok(!s.seated && !s.brake && !s.reverse);
  const get=(name:string)=>car.root.getObjectByName(name)!;
  car.update(s,.25);
  const hatch=get("Hatch");
  const start=hatch.rotation.z;
  assert.ok(!get("Driver").visible && start>0);
  car.update(s,.75);
  assert.ok(hatch.rotation.z>start);
  assert.ok(get("Moonroof").position.x>.15);
  street.inspection.open="Hood";
  car.update(sample(),1);
  assert.ok(Math.abs(hatch.rotation.z)<1e-6);
  assert.ok(get("WindDeflector").rotation.z>.9);
  street.roofOpen=false;
  assert.ok(get("Hood").rotation.z<-.9 && get("EngineBay").visible);
  for(const door of handles) {
    street.inspection.open=door.name;
    const frame=sample();
    assert.ok(validRoad(frame));
    car.update(frame,1);
    for(const other of handles) {
      const target=door===other ? -door.side*door.angle:0;
      assert.ok(Math.abs(get(other.name).rotation.y-target)<1e-5);
    }
  }
  street.inspection.open=undefined;
  assert.ok(get("Moonroof").position.x<.02);
  street.pose.x-=.1;
  street.carrying=true;
  const walk=sample();
  assert.ok(walk.walker?.walking && walk.walker.coffee);
  car.update(walk,1);
  assert.ok(!get("EngineBay").visible);
  street.pose=undefined;
  car.update(sample(),1);
  assert.ok(get("Driver").visible);
  car.dispose();
});

test("live road data travels only to active aircraft, expires and rejects unknown or damaged models",async t=>{
  const {sample}=drive();
  const s=sample();
  for(const bad of [{kind:"constructor"},{paint:"zzz"},{spin:[1,2,3]},{steer:NaN},{seated:false,walker:{}},
    {open:"Hatch"},{wipe:1.5},{roofOpen:1},{kind:"sierra",roofOpen:true},{speaker:-1}]) {
    assert.ok(!validRoad({...s,...bad} as typeof s));
  }
  const {connect,lastSeen}=await import("../src/city/traffic");
  // Keep real BroadcastChannel delivery. Only the simulated vehicle clocks
  // advance so a busy test worker cannot age a live packet during delivery.
  let now=10000;
  t.mock.method(performance,"now",()=>now);
  t.mock.method(Date,"now",()=>now);
  const plane=connect("plane"),car=connect("truck");
  async function until(ready:()=>boolean) {
    for(let i=0;i<120 && !ready();i++) await wait(10);
    assert.ok(ready(),"peer did not receive the live packet");
  }
  let sent=0;
  const surface={rain:0,fog:0,wet:.65};
  const cue={start:.73,track:2};
  const snapshot=()=>({seconds:1,data:new Float32Array(),surface,cue});
  const send=()=>car.publish(home.truck,snapshot,()=>{sent++;return s;});
  try {
    send();
    assert.equal(sent,0);
    plane.publish(home.plane,snapshot);
    await until(()=>lastSeen.plane>0);
    now+=49;
    send();
    assert.equal(sent,0);
    now+=1;
    send();
    await until(()=>!!plane.road);
    assert.equal(sent,1);
    assert.deepEqual(plane.road,s);
    const frame=plane.takeFrame();
    assert.deepEqual(frame?.surface,surface);
    assert.deepEqual(frame?.cue,cue);
    now+=2999;
    assert.deepEqual(plane.road,s);
    now+=1;
    assert.equal(plane.road,undefined);
    send();
    assert.equal(sent,1);
  } finally {
    plane.dispose();
    car.dispose();
  }
});
