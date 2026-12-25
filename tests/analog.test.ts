import {test} from "node:test";
import assert from "node:assert/strict";
import {response, savePreferences, travel} from "../src/controls/analog";
import {defaultFlightControls, flightKey, loadFlightControls, yokePosition} from "../src/controls/flight";
import {roadDefaults, roadKey, roadPad, roadSettings} from "../src/controls/road";

test("finger travel leaves reachable endpoints and a proportional center", () => {
  assert.deepEqual([-10, 12, 31, 50, 69, 88, 110].map(x => travel(x,100)),[0,0,.25,.5,.75,1,1]);
  for (const dead of [0, .05, .25]) {
    for (const curve of [.6, 1, 1.45, 2]) {
      assert.equal(response(-dead,dead,curve),0);
      assert.equal(response(dead,dead,curve),0);
      assert.equal(response(-1,dead,curve),-1);
      assert.equal(response(1,dead,curve),1);
      let prior = 0;
      for (let i=1; i<=100; i++) {
        const x = dead+(1-dead)*i/100;
        const value = response(x,dead,curve);
        assert.ok(value>prior && value<=1);
        assert.equal(response(-x,dead,curve),-value);
        prior=value;
      }
    }
  }
});

test("independent axes, brake interlock, hard interruption and observer cleanup", () => {
  const pad = roadPad();
  let changes = 0;
  const unsubscribe = pad.subscribe(() => changes++);
  pad.set("steering", .27);
  pad.set("throttle", 63);
  pad.set("throttle", 63);
  assert.deepEqual(pad.read(), {steering:.27, throttle:63, brake:0, generation:0});
  assert.equal(changes,2);
  pad.set("brake", 19);
  pad.set("throttle", 100);
  assert.deepEqual(pad.read(), {steering:.27, throttle:0, brake:19, generation:0});
  pad.set("brake", 0);
  assert.equal(pad.read().throttle,0);
  pad.set("throttle", 113);
  assert.equal(pad.read().throttle,100);
  pad.set("steering", NaN);
  assert.equal(pad.read().steering,0);
  unsubscribe();
  const count = changes;
  pad.clear();
  assert.deepEqual(pad.read(), {steering:0, throttle:0, brake:0, generation:1});
  assert.equal(changes,count);
});

test("preferences persist separately from live controls and tolerate storage failures", () => {
  let raw = "invalid";
  Object.assign(globalThis,{localStorage:{getItem:()=>raw,setItem:(_:string,v:string)=>raw=v}});
  assert.deepEqual(roadSettings(),roadDefaults);
  savePreferences(roadKey,{...roadDefaults,leftHanded:true,holdBrake:true,curve:1.8});
  assert.deepEqual(roadSettings(),{...roadDefaults,leftHanded:true,holdBrake:true,curve:1.8});
  raw=JSON.stringify({holdThrottle:"yes",deadZone:100,curve:-1,throttle:100});
  assert.deepEqual(roadSettings(),roadDefaults);
  Object.assign(globalThis,{localStorage:undefined});
  assert.doesNotThrow(()=>savePreferences(roadKey,roadDefaults));
  assert.deepEqual(roadSettings(),roadDefaults);
});

test("flight controls preserve full travel, center and independent pitch/roll sensitivity", () => {
  const options = {...defaultFlightControls, roll:2, pitch:.5, deadZone:10};
  assert.deepEqual(yokePosition(.46,.54,options), {roll:0,pitch:0});
  const stick = yokePosition(.775,.775,options);
  assert.ok(Math.abs(stick.roll - Math.sqrt(.5)) < 1e-10);
  assert.ok(Math.abs(stick.pitch - .25) < 1e-10);
  assert.deepEqual(yokePosition(0,1,options), {roll:-1,pitch:1});
  assert.deepEqual(yokePosition(1,1,{...options,inverted:true}), {roll:1,pitch:-1});
  assert.deepEqual(yokePosition(.5,.5,{...options,inverted:true}), {roll:0,pitch:0});
});

test("flight settings reject corrupt data and round trip across aircraft", () => {
  const values = new Map<string,string>();
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
  const options = {...defaultFlightControls, inverted:true, swap:true, roll:.75};
  savePreferences(flightKey,options);
  assert.deepEqual(loadFlightControls(),options);
  savePreferences(flightKey,{inverted:"false", swap:1, deadZone:99, roll:0, pitch:8});
  assert.deepEqual(loadFlightControls(),defaultFlightControls);
  Object.assign(globalThis,{localStorage:undefined});
});

test("compact controls require an explicit preference and never persist a live connection", () => {
  const values = new Map<string,string>();
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
  try {
    savePreferences(roadKey,{compactGamepad:"true",leftHanded:true});
    savePreferences(flightKey,{compactGamepad:1,swap:true});
    assert.equal(roadSettings().compactGamepad,false);
    assert.equal(loadFlightControls().compactGamepad,false);
    savePreferences(roadKey,{...roadSettings(),compactGamepad:true});
    assert.equal(roadSettings().compactGamepad,true);
    assert.equal(roadSettings().leftHanded,true);
    assert.equal(loadFlightControls().compactGamepad,false);
    assert.equal(roadPad().controller.read(),"off");
    savePreferences(flightKey,{...loadFlightControls(),compactGamepad:true});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,swap:true,compactGamepad:true});
    savePreferences(roadKey,roadDefaults);
    savePreferences(flightKey,defaultFlightControls);
    assert.equal(roadSettings().compactGamepad,false);
    assert.equal(loadFlightControls().compactGamepad,false);
  } finally {
    Object.assign(globalThis,{localStorage:undefined});
  }
});
