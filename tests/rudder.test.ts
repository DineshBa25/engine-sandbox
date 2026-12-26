import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, newFlight, rudderCommand } from "../src/aircraft/flight";
import { flightKeys } from "../src/aircraft/flightKeys";
import { advanceJet, jetFlight, sticks } from "../src/aircraft/jet/flight";
import { defaultFlightControls, flightKey, loadFlightControls, rudderPosition, yokePosition } from "../src/controls/flight";
import { savePreferences, response } from "../src/controls/analog";

test("touch rudder shaping preserves the original response, including both stops",()=>{
  for(let i=-100;i<=100;i++) {
    const n=i/100;
    assert.equal(rudderPosition(n,defaultFlightControls),response(n,.06,1.2));
  }
  for(const rudderSensitivity of [.5,1,2]) for(const rudderDeadZone of [0,6,25]) {
    const options={...defaultFlightControls,rudderSensitivity,rudderDeadZone};
    const at=(n:number)=>rudderPosition(n,options);
    assert.equal(at(0),0);
    assert.equal(at(1),1);
    assert.equal(at(-1),-1);
    for(let i=1;i<=100;i++){
      const travel=i/100;
      if(i<=rudderDeadZone) assert.equal(at(-travel),0);
      else assert.equal(at(-travel),-at(travel));
      assert.ok(at(travel)>=at(travel-.01));
    }
    assert.deepEqual(yokePosition(.7,.3,options),yokePosition(.7,.3,defaultFlightControls));
  }
});

test("rudder sensitivity changes small movements while persisted bounds reject invalid data",()=>{
  let saved="";
  Object.assign(globalThis,{localStorage:{getItem:()=>saved,setItem:(_:string,s:string)=>{saved=s;}}});
  const read=(rudderSensitivity:unknown,rudderDeadZone:unknown)=>{
    savePreferences(flightKey,{rudderSensitivity,rudderDeadZone,deadZone:12});
    return loadFlightControls();
  };
  for(const [gain,zone] of [[.49,-1],[2.1,26],["1","12"],[null,null],[NaN,Infinity]]){
    assert.deepEqual(read(gain,zone),{...defaultFlightControls,deadZone:12});
  }
  const low=read(.5,0),high=read(2,0);
  assert.equal(low.rudderDeadZone,0);
  assert.equal(high.rudderSensitivity,2);
  assert.ok(rudderPosition(.4,low)<rudderPosition(.4,high));
  assert.equal(rudderPosition(.2,read(2,25)),0);
  assert.ok(rudderPosition(.2,read(.5,0))>0);
});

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
