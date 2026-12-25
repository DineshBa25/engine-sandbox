import {test} from "node:test";
import assert from "node:assert/strict";
import {response, savePreferences, travel} from "../src/controls/analog";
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
