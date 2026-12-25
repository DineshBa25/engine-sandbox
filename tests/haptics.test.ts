import { test } from "node:test";
import assert from "node:assert/strict";
import { touchMotor } from "../src/controls/haptics";
import { loadFlightControls, defaultFlightControls } from "../src/controls/flight";
import { roadSettings, roadDefaults } from "../src/controls/road";

function phone() {
  let time = 0;
  const pulses:number[] = [];
  const screen = { hidden:false };
  const device = { isSecureContext:true };
  const api:{vibrate?:(ms:number)=>boolean} = {vibrate:ms=>{ pulses.push(ms); return true; }};
  for (const [key,value] of Object.entries({window:device, document:screen, navigator:api})) {
    Object.defineProperty(globalThis,key,{value,configurable:true});
  }
  Object.defineProperty(performance,"now",{value:()=>time,configurable:true});
  return {motor:touchMotor(),pulses,screen,device,api,advance:(ms=120)=>{time+=ms;}};
}

test("each stop and return to neutral gives just one cue, ignoring small corrections",()=>{
  const {motor,pulses,advance}=phone();
  const wheel=motor.start();
  for (const n of [0,.2,0,-.98,-1,-1,-.91,-1,-.15,-.04,0,.06,0]) {
    advance();
    wheel(n);
  }
  assert.deepEqual(pulses,[20,12]);
  for (const n of [1,.84,1]) {advance(); wheel(n);}
  assert.deepEqual(pulses,[20,12,20,20]);
});

test("a yoke must return both axes to neutral and a new drag starts unarmed",()=>{
  const {motor,pulses,advance}=phone();
  const stick=motor.start();
  for (const [x,y] of [[0,-1],[.4,0],[0,.3],[0,0],[1,1]]) {
    advance();
    stick(x,y);
  }
  advance();
  motor.start()(0,0);
  assert.deepEqual(pulses,[20,12,20]);
});

test("simultaneous fingers share a rate limit and never queue pulses",()=>{
  const {motor,pulses,advance}=phone();
  const wheel=motor.start(), gas=motor.start();
  wheel(-1);
  advance(99);
  gas(1);
  advance(1);
  gas(1);
  assert.deepEqual(pulses,[20]);
  gas(0);
  wheel(0);
  assert.deepEqual(pulses,[20,12]);
});

test("unavailable, hidden and rejected vibration leave input usable",()=>{
  const {motor,pulses,api,device,screen}=phone();
  device.isSecureContext=false;
  assert.equal(motor.available(),false);
  assert.equal(motor.preview(),false);
  device.isSecureContext=true;
  screen.hidden=true;
  assert.equal(motor.preview(),false);
  screen.hidden=false;
  assert.equal(motor.available(),true);
  api.vibrate=()=>false;
  assert.equal(motor.preview(),false);
  api.vibrate=()=>{throw Error("disabled");};
  assert.equal(motor.preview(),false);
  assert.doesNotThrow(()=>motor.start()(1));
  delete api.vibrate;
  assert.equal(motor.available(),false);
  assert.equal(motor.preview(),false);
  assert.deepEqual(pulses,[]);
});

test("vibration requires an explicit choice in the saved driving and flying preferences",()=>{
  assert.equal(defaultFlightControls.vibrate,false);
  assert.equal(roadDefaults.vibrate,false);
  for (const vibrate of [undefined,null,false,"true",1,true]) {
    const getItem=()=>JSON.stringify({vibrate,centerOnTouch:true});
    Object.defineProperty(globalThis,"localStorage",{value:{getItem},configurable:true});
    for (const options of [loadFlightControls(),roadSettings()]) {
      assert.equal(options.vibrate,vibrate===true);
      assert.equal(options.centerOnTouch,true);
    }
  }
});
