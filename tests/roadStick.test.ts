import {test} from "node:test";
import assert from "node:assert/strict";
import {roadDefaults, roadPad, roadSettings, stickPosition} from "../src/controls/road";

test("the horn preserves a tap between frames, shares a hold and cancels behind the map",()=>{
  const pad=roadPad();
  pad.horn("button",true);
  pad.horn("button",false);
  assert.equal(pad.readHorn(),"tap");
  assert.equal(pad.readHorn(),undefined);
  pad.horn("key",true);
  assert.equal(pad.readHorn(),"held");
  pad.horn("button",true);
  pad.horn("key",false);
  assert.equal(pad.readHorn(),"held");
  const close=pad.hold("map");
  pad.horn("button",true);
  close();
  assert.equal(pad.readHorn(),undefined);
});

test("one-thumb driving is opt-in, with two independent analog axes and vertical slack",()=>{
  const options=roadDefaults;
  assert.equal(options.joystick,false);
  for(const [raw,enabled] of [[true,true],["true",false],[1,false]] as const) {
    Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({joystick:raw})}});
    assert.equal(roadSettings().joystick,enabled);
  }
  assert.deepEqual(stickPosition(.5,.5,options),{steering:0,power:0});
  assert.deepEqual(stickPosition(.51,.44,options),{steering:0,power:0});
  assert.deepEqual(stickPosition(NaN,Infinity,options),{steering:0,power:0});
  assert.deepEqual(stickPosition(-1,0,options),{steering:-1,power:100});
  assert.deepEqual(stickPosition(1,1.5,options),{steering:1,power:-100});
  const {steering,power}=stickPosition(.75,.25,options);
  assert.ok(steering>0 && steering<1 && power>0 && power<100);
  assert.equal(stickPosition(.6,.5,{...options,deadZone:25}).steering,0);
  assert.ok(stickPosition(.75,.25,{...options,curve:2}).steering<steering);
});

test("compact tilt steering is a separate opt-in for the wheel and the joystick",t=>{
  const previous=globalThis.localStorage;
  t.after(()=>Object.assign(globalThis,{localStorage:previous}));
  assert.equal(roadDefaults.compactTilt,false);
  for(const joystick of [false,true])for(const compactTilt of [true,false,1,"true",null,undefined]){
    Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({joystick,compactTilt,compactGamepad:true})}});
    assert.deepEqual(roadSettings(),{...roadDefaults,joystick,compactTilt:compactTilt===true,compactGamepad:true});
  }
});

test("a saved joystick-only layout keeps both axes progressive and springs back with pedal holds enabled",()=>{
  assert.equal(roadDefaults.stickOnly,false);
  for(const raw of [true,false,1,"true",undefined]){
    Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({joystick:true,stickOnly:raw})}});
    assert.equal(roadSettings().stickOnly,raw===true);
  }
  const pad=roadPad();
  pad.configure({...roadDefaults,joystick:true,stickOnly:true,holdThrottle:true,holdBrake:true});
  for(const [y,axis] of [[.23,"throttle"],[.77,"brake"]] as const){
    pad.moveStick(.5,.5);
    pad.moveStick(.82,y);
    assert.ok(pad.command().steering>0 && pad.command().steering<1);
    assert.ok(pad.command()[axis]>0 && pad.command()[axis]<100);
    pad.moveStick(.82,y<.5 ? 0:1);
    assert.equal(pad.command()[axis],100);
    pad.releaseStick();
    assert.equal(pad.command()[axis],0);
    assert.equal(pad.command().steering,0);
  }
});

test("joystick power has an independent dead zone and still reaches both stops",()=>{
  for (const stickDeadZone of [0,16,25,40]) {
    Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({stickDeadZone})}});
    const options=roadSettings();
    assert.equal(options.stickDeadZone,stickDeadZone);
    let previous=100;
    for(let i=0;i<=200;i++) {
      const {steering,power}=stickPosition(.77,i/200,options);
      assert.equal(steering,stickPosition(.77,.5,roadDefaults).steering);
      assert.ok(power<=previous && power>=-100);
      if(Math.abs(i-100)<=stickDeadZone) assert.equal(Math.abs(power),0);
      if(i===0 || i===200) assert.equal(power,100-i);
      previous=power;
    }
  }
  for(const stickDeadZone of [null,-1,41,"40",true,undefined]) {
    Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({stickDeadZone})}});
    assert.equal(roadSettings().stickDeadZone,16);
  }
});

test("sideways steering can tolerate vertical drift without canceling a live gas pedal",()=>{
  for (const stickDeadZone of [16,32]) {
    const pad=roadPad();
    pad.configure({...roadDefaults,joystick:true,stickDeadZone});
    pad.throttleContact(true);
    pad.set("throttle",60);
    pad.moveStick(.5,.5);
    pad.moveStick(.8,.64);
    assert.ok(pad.read().steering>0);
    if(stickDeadZone===16) {
      assert.ok(pad.read().brake>0);
      assert.equal(pad.read().throttle,0);
    } else {
      assert.equal(pad.read().brake,0);
      assert.equal(pad.read().throttle,60);
    }
    pad.moveStick(.8,1);
    assert.equal(pad.read().brake,100);
    assert.equal(pad.read().throttle,0);
    pad.moveStick(.8,.5);
    assert.equal(pad.read().brake,0);
    assert.equal(pad.read().throttle,0);
    pad.releaseStick();
  }
});

test("the stick cancels latched gas, springs back on lift and never releases a held brake",()=>{
  const pad=roadPad();
  pad.set("throttle",82);
  pad.moveStick(.5,.5);
  assert.equal(pad.read().throttle,0);
  pad.moveStick(1,0);
  assert.deepEqual(pad.read(),{steering:1,throttle:100,brake:0,generation:0,stickLocked:false});
  pad.moveStick(0,1);
  assert.deepEqual(pad.read(),{steering:-1,throttle:0,brake:100,generation:0,stickLocked:false});
  pad.releaseStick();
  assert.deepEqual(pad.read(),{steering:0,throttle:0,brake:0,generation:0,stickLocked:false});
  pad.set("brake",55);
  pad.moveStick(1,0);
  assert.equal(pad.read().brake,55);
  pad.moveStick(1,1);
  assert.equal(pad.read().brake,100);
  pad.releaseStick();
  assert.equal(pad.read().brake,55);
});

test("a direct brake locks out joystick gas through pedal release, steering and further movement",()=>{
  const pad=roadPad();
  pad.moveStick(.5,0);
  pad.set("brake",90);
  pad.set("brake",0);
  pad.moveStick(0,0);
  assert.deepEqual(pad.read(),{steering:-1,throttle:0,brake:0,generation:0,stickLocked:true});
  pad.moveStick(.5,1);
  assert.equal(pad.read().brake,100);
  pad.moveStick(.5,0);
  assert.equal(pad.read().throttle,0);
  pad.releaseStick();
  assert.equal(pad.read().stickLocked,false);
  pad.moveStick(.5,0);
  assert.equal(pad.read().throttle,100);
  // The keyboard brake uses this same command to cut power.
  pad.set("throttle",0);
  pad.moveStick(1,0);
  assert.equal(pad.read().throttle,0);
});

test("a direct throttle stays independent after lift, and either brake cancels it",()=>{
  const pad=roadPad();
  pad.moveStick(.5,0);
  pad.set("throttle",42);
  pad.moveStick(.8,0);
  assert.equal(pad.read().throttle,42);
  pad.releaseStick();
  assert.equal(pad.read().throttle,42);
  pad.moveStick(.5,.5);
  pad.set("throttle",50);
  pad.moveStick(0,1);
  pad.set("throttle",80);
  pad.releaseStick();
  assert.equal(pad.read().throttle,0);
});

test("the same pedal pressure wins in either touch order, even if the stick is pushed fully forward",()=>{
  for(const pedalFirst of [true,false]) {
    const pad=roadPad();
    if(!pedalFirst) pad.moveStick(.5,.5);
    pad.throttleContact(true);
    pad.set("throttle",47);
    const previous=pad.read();
    if(pedalFirst) pad.moveStick(.5,.5);
    assert.equal(pad.read().stickLocked,true);
    assert.equal(pad.read().throttle,47);
    if(pedalFirst) assert.notEqual(previous,pad.read());
    pad.moveStick(.8,0);
    assert.ok(pad.read().steering>0);
    assert.equal(pad.read().throttle,47);
    pad.throttleContact(false);
    pad.set("throttle",0);
    pad.moveStick(.2,0);
    assert.equal(pad.read().throttle,0);
    assert.ok(pad.read().stickLocked);
    pad.releaseStick();
    assert.ok(!pad.read().stickLocked);
    pad.moveStick(.5,0);
    assert.equal(pad.read().throttle,100);
  }
});

test("braking cuts a live accelerator and a new stick drag discards released pedal holds",()=>{
  const pad=roadPad();
  pad.throttleContact(true);
  pad.set("throttle",60);
  pad.moveStick(.5,.5);
  pad.moveStick(.5,1);
  assert.equal(pad.read().brake,100);
  pad.moveStick(.5,0);
  assert.equal(pad.read().throttle,0);
  pad.releaseStick();
  pad.set("throttle",60);
  pad.throttleContact(false);
  assert.equal(pad.read().throttle,60);
  pad.moveStick(.5,.5);
  assert.equal(pad.read().throttle,0);
  assert.ok(!pad.read().stickLocked);
});

test("impact, overlays and interruptions discard the entire joystick gesture",()=>{
  const pad=roadPad();
  const centered=()=>assert.deepEqual(pad.read(),{steering:0,throttle:0,brake:0,generation:pad.read().generation,stickLocked:false});
  for(const cause of ["map","settings","picker","impact","blur"] as const){
    const before=pad.read().generation;
    pad.moveStick(.9,0);
    assert.equal(pad.read().throttle,100);
    pad.throttleContact(true);
    pad.set("throttle",72);
    if(cause==="impact")pad.release(true);
    else if(cause==="blur")pad.clear();
    else {
      const close=pad.hold(cause);
      pad.moveStick(.5,0);
      centered();
      close();
    }
    pad.releaseStick();
    centered();
    assert.ok(pad.read().generation>before);
  }
});

test("shutting off cancels the live pedal and joystick independently without losing steering or braking",()=>{
  const pad=roadPad();
  pad.moveStick(1,0);
  pad.throttleContact(true);
  pad.set("throttle",45);
  pad.cutPower();
  assert.deepEqual(pad.read(),{steering:1,throttle:0,brake:0,generation:0,stickLocked:true});
  pad.moveStick(0,0);
  pad.throttleContact(true);
  pad.set("throttle",80);
  assert.equal(pad.read().throttle,0);
  assert.equal(pad.read().steering,-1);
  pad.moveStick(0,1);
  pad.cutPower();
  assert.equal(pad.read().brake,100);
  pad.moveStick(0,0);
  assert.equal(pad.read().throttle,0);
  pad.throttleContact(false);
  pad.throttleContact(true);
  pad.set("throttle",45);
  assert.equal(pad.read().throttle,45);
  pad.throttleContact(false);
  pad.releaseStick();
  pad.cutPower();
  assert.equal(pad.read().throttle,0);
  pad.moveStick(1,0);
  assert.equal(pad.read().throttle,100);
  pad.releaseStick();
  pad.set("brake",72);
  pad.cutPower();
  assert.equal(pad.read().brake,72);
});

test("cutting a panel pedal restores the automatic brake until the driver lifts and presses again",()=>{
  const pad=roadPad();
  const close=pad.hold("panel");
  pad.throttleContact(true);
  pad.set("throttle",50,"panel");
  assert.equal(pad.panelPressure()?.throttle,50);
  pad.cutPower();
  pad.set("throttle",80,"panel");
  assert.equal(pad.panelPressure(),undefined);
  pad.throttleContact(false);
  pad.throttleContact(true);
  pad.set("throttle",50,"panel");
  assert.equal(pad.panelPressure()?.throttle,50);
  pad.cutPower();
  close();
  pad.set("throttle",50);
  assert.equal(pad.read().throttle,50);
});
