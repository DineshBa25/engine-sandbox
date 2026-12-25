import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, newFlight, rudderCommand } from "../src/aircraft/flight";
import { flightKeys } from "../src/aircraft/flightKeys";
import { advanceJet, jetFlight, sticks } from "../src/aircraft/jet/flight";
import { defaultFlightControls, flightKey, loadFlightControls } from "../src/controls/flight";
import { savePreferences } from "../src/controls/analog";

test("the rudder owns neutral while held and steering assistance only works on the ground", () => {
  for (const bank of [-1,.8]) {
    assert.equal(rudderCommand(0,false,bank,true), bank);
    assert.equal(rudderCommand(0,true,bank,true), 0);
    assert.equal(rudderCommand(0,false,bank,false), 0);
    for (const held of [true,false]) for (const yaw of [-1,-.01,.01,1])
      assert.equal(rudderCommand(yaw,held,bank,true), yaw);
  }
});

test("both airframes taxi straight with the yoke banked and respond when the pedal slides or lifts", () => {
  const skyhawk = {...newFlight(),runway:true,brake:false,speed:4,stickX:.8,rudderHeld:true};
  const jet = {...jetFlight("runway"),brake:false,speed:4};
  const keys = flightKeys();
  const input = {...sticks(),roll:.8,rudderHeld:true};
  function taxi() {
    for(let i=0;i<180;i++) {
      advance(skyhawk,keys.held,1/90);
      advanceJet(jet,input,1/90);
    }
  }
  taxi();
  assert.ok(skyhawk.aileron>.79 && jet.aileron>.79);
  assert.equal(skyhawk.noseWheel,0);
  assert.equal(jet.steer,0);
  assert.equal(skyhawk.heading,0);
  assert.equal(jet.heading,0);
  skyhawk.yawInput=input.yaw=-.3;
  taxi();
  assert.ok(skyhawk.noseWheel<0 && jet.steer<0);
  skyhawk.yawInput=input.yaw=0;
  taxi();
  assert.ok(Math.abs(skyhawk.noseWheel)<.001 && Math.abs(jet.steer)<.001);
  skyhawk.rudderHeld=input.rudderHeld=false;
  taxi();
  assert.ok(skyhawk.noseWheel>0 && jet.steer>0);
  skyhawk.rudderHeld=true;
  keys.reset(skyhawk);
  assert.equal(skyhawk.rudderHeld,false);
});

test("rudder centering is independent of yoke centering and defaults to absolute travel", () => {
  let saved="";
  Object.assign(globalThis,{localStorage:{getItem:()=>saved,setItem:(_:string,s:string)=>{saved=s;}}});
  for (const invalid of [undefined,"true",1,null]) {
    savePreferences(flightKey,{centerRudder:invalid,centerOnTouch:true});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,centerOnTouch:true});
  }
  savePreferences(flightKey,{centerRudder:true,swap:true});
  assert.deepEqual(loadFlightControls(),{...defaultFlightControls,centerRudder:true,swap:true});
});
