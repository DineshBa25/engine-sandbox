import {test} from "node:test";
import assert from "node:assert/strict";
import {centeredAxis, pedalPressure, relativePressure, response, savePreferences, travel} from "../src/controls/analog";
import {defaultFlightControls, flightKey, flightLayout, loadFlightControls, yokePosition} from "../src/controls/flight";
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

test("a new grab starts neutral with the usual travel and no drift on return", () => {
  const steering = centeredAxis(105,120,320);
  assert.deepEqual([40,57,81,105,129,153,180].map(steering),[0,0,.25,.5,.75,1,1]);
  assert.equal(steering(105),.5);
  assert.equal(steering(129),travel(84,120));
  const next = centeredAxis(129,120,320);
  assert.equal(next(129),.5);
  assert.equal(next(105),.25);
  assert.equal(steering(105),.5);
});

test("first-touch steering reaches both stops within narrow viewports and mirrors across handedness", () => {
  for (const width of [320,390,568,768,1366]) {
    for (const size of [70,96,120,145,196]) {
      for (const origin of [5,10,32,45,width/2,width-5]) {
        const axis = centeredAxis(origin,size,width);
        const mirrored = centeredAxis(width-origin,size,width);
        assert.equal(axis(origin),.5);
        assert.equal(axis(origin*.25),0);
        assert.equal(axis(origin+(width-origin)*.75),1);
        let previous = 0;
        for (let x=-5;x<width+10;x+=5) {
          const value = axis(x);
          assert.ok(value>=previous && value<=1);
          assert.ok(Math.abs(1-value-mirrored(width-x))<1e-12);
          previous = value;
        }
      }
    }
  }
});

test("centered yoke preserves the dead zone, pitch inversion and diagonal travel", () => {
  const roll = centeredAxis(293,96,320);
  const pitch = centeredAxis(541,145,568);
  const options = {...defaultFlightControls,centerOnTouch:true,inverted:true,roll:.5,pitch:2};
  assert.deepEqual(yokePosition(roll(293),pitch(541),options),{roll:0,pitch:0});
  assert.deepEqual(yokePosition(roll(294),pitch(542),options),{roll:0,pitch:0});
  assert.deepEqual(yokePosition(roll(314),pitch(562),options),{roll:1,pitch:-1});
  assert.deepEqual(yokePosition(roll(240),pitch(470),options),{roll:-1,pitch:1});
  assert.equal(yokePosition(roll(293),pitch(541),options).pitch,0);
});

test("keeping touch controls through Hide UI is a separate, opt-in driving preference",()=>{
  const values = new Map<string,string>();
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
  try {
    savePreferences(roadKey,{keepControls:"true"});
    assert.equal(roadSettings().keepControls,false);
    savePreferences(roadKey,{...roadDefaults,keepControls:true});
    const pad=roadPad();
    assert.equal(pad.keepControls(),true);
    pad.set("steering",.5);
    pad.configure(roadDefaults);
    assert.equal(pad.keepControls(),false);
    assert.equal(pad.read().steering,.5);
    assert.equal(loadFlightControls().keepDeck,false);
  } finally {
    Object.assign(globalThis,{localStorage:undefined});
  }
});

test("desktop translucent controls are opt-in and remembered separately on the road and in flight", t=>{
  const previous=globalThis.localStorage;
  const values=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{
    getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v),
  }});
  t.after(()=>Object.assign(globalThis,{localStorage:previous}));
  for (const translucent of [undefined,1,"true",null,false]) {
    savePreferences(roadKey,{translucent,joystick:true});
    savePreferences(flightKey,{translucent,large:true});
    assert.deepEqual(roadSettings(),{...roadDefaults,joystick:true});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,large:true});
  }
  savePreferences(roadKey,{...roadDefaults,translucent:true});
  assert.equal(roadSettings().translucent,true);
  assert.equal(loadFlightControls().translucent,false);
  savePreferences(flightKey,{...defaultFlightControls,translucent:true});
  savePreferences(roadKey,roadDefaults);
  assert.equal(loadFlightControls().translucent,true);
  assert.equal(roadSettings().translucent,false);
  savePreferences(flightKey,defaultFlightControls);
  assert.equal(loadFlightControls().translucent,false);
});

test("touch flight starts large and clear, keeping calibration and subsequent size and fill choices",t=>{
  const previous=globalThis.localStorage;
  let data:string|null=null;
  Object.assign(globalThis,{localStorage:{getItem:()=>data}});
  t.after(()=>Object.assign(globalThis,{localStorage:previous}));
  const mobile={...defaultFlightControls,large:true,translucent:true};
  assert.deepEqual(loadFlightControls(true),mobile);
  const saved={...defaultFlightControls,swap:true,pitch:.65,jetLift:24};
  data=JSON.stringify(saved);
  assert.deepEqual(loadFlightControls(true),{...saved,large:true,translucent:true});
  assert.deepEqual(loadFlightControls(false),saved);
  data=JSON.stringify({...saved,touchLayout:true});
  assert.deepEqual(loadFlightControls(true),saved);
});

test("gamepad stick and trigger dead zones are independent of touch, saved per profile and validated",()=>{
  const values=new Map<string,string>();
  const before=globalThis.localStorage;
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
  try {
    for(const value of [undefined,32,-1,"20",null]) {
      savePreferences(roadKey,{gamepadZone:value,triggerZone:value});
      savePreferences(flightKey,{gamepadZone:value,triggerZone:value});
      assert.equal(roadSettings().gamepadZone,12);
      assert.equal(loadFlightControls().gamepadZone,12);
      assert.equal(roadSettings().triggerZone,4);
      assert.equal(loadFlightControls().triggerZone,4);
    }
    savePreferences(roadKey,{gamepadZone:30,triggerZone:0});
    savePreferences(flightKey,{gamepadZone:0,triggerZone:20});
    assert.deepEqual(roadSettings(),{...roadDefaults,gamepadZone:30,triggerZone:0});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,gamepadZone:0,triggerZone:20});
  } finally {
    Object.assign(globalThis,{localStorage:before});
  }
});

test("first-touch centering is opt-in, saved by simulator type and safe with older preferences", () => {
  const values = new Map<string,string>();
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
  try {
    savePreferences(roadKey,{holdBrake:true,curve:1.9});
    savePreferences(flightKey,{swap:true,centerOnTouch:"false"});
    assert.deepEqual(roadSettings(),{...roadDefaults,holdBrake:true,curve:1.9});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,swap:true});
    savePreferences(roadKey,{...roadSettings(),centerOnTouch:true});
    assert.equal(roadSettings().centerOnTouch,true);
    assert.equal(loadFlightControls().centerOnTouch,false);
    savePreferences(flightKey,{...loadFlightControls(),centerOnTouch:true});
    savePreferences(roadKey,roadDefaults);
    assert.equal(roadSettings().centerOnTouch,false);
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,swap:true,centerOnTouch:true});
  } finally {
    Object.assign(globalThis,{localStorage:undefined});
  }
});

test("independent axes, brake interlock, hard interruption and observer cleanup", () => {
  const pad = roadPad();
  let changes = 0;
  const unsubscribe = pad.subscribe(() => changes++);
  pad.set("steering", .27);
  pad.set("throttle", 63);
  pad.set("throttle", 63);
  assert.deepEqual(pad.read(), {steering:.27, throttle:63, brake:0, generation:0, stickLocked:false});
  assert.equal(changes,2);
  pad.set("brake", 19);
  pad.set("throttle", 100);
  assert.deepEqual(pad.read(), {steering:.27, throttle:0, brake:19, generation:0, stickLocked:false});
  pad.set("brake", 0);
  assert.equal(pad.read().throttle,0);
  pad.set("throttle", 113);
  assert.equal(pad.read().throttle,100);
  pad.set("steering", NaN);
  assert.equal(pad.read().steering,0);
  unsubscribe();
  const count = changes;
  pad.clear();
  assert.deepEqual(pad.read(), {steering:0, throttle:0, brake:0, generation:1, stickLocked:false});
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

test("pedals preserve the linear default, both stops and increasing pressure for every adjustment",()=>{
  for(let midpoint=25;midpoint<=75;midpoint+=5){
    assert.equal(pedalPressure(0,midpoint),0);
    assert.equal(Math.round(pedalPressure(.5,midpoint)*100),midpoint);
    assert.equal(pedalPressure(1,midpoint),1);
    for(let i=1;i<=200;i++)
      assert.ok(pedalPressure(i/200,midpoint)>pedalPressure((i-1)/200,midpoint));
  }
  for(let i=0;i<=100;i++)assert.equal(pedalPressure(i/100,50),i/100);
  assert.equal(pedalPressure(.25,25),.0625);
  assert.equal(pedalPressure(.25,75),.4375);
});

test("a relative pedal starts at the held pressure and reaches both stops with any response",()=>{
  for (const midpoint of [25,50,75]) {
    const shape=(value:number)=>pedalPressure(value,midpoint);
    assert.equal(relativePressure(0,.5,shape),midpoint);
    for (let start=0;start<=100;start++) {
      assert.equal(relativePressure(start,0,shape),start);
      assert.equal(relativePressure(start,-1,shape),0);
      assert.equal(relativePressure(start,1,shape),100);
      let previous=0;
      for(let i=-100;i<=100;i++) {
        const next=relativePressure(start,i/100,shape);
        assert.ok(next>=previous && next<=100);
        previous=next;
      }
    }
  }
  assert.equal(relativePressure(35,-.1),25);
  assert.equal(relativePressure(35,.1),45);
  assert.equal(relativePressure(60,2),100);
});

test("brake, ignition and joystick input cannot revive a previous gas drag",()=>{
  for(const action of ["pedal","key","power","stick"]){
    const pad=roadPad();
    pad.configure({...roadDefaults,relativeThrottle:true,holdThrottle:true});
    pad.throttleContact(true);
    pad.set("throttle",37);
    pad.throttleContact(false);
    assert.equal(pad.pedalGas(),37);
    pad.throttleContact(true);
    if(action==="power")pad.cutPower();
    if(action==="pedal"){pad.set("brake",48);pad.set("brake",0);}
    if(action==="key"){pad.keyboard(0,32,0);pad.keyboard(0,0,0);}
    if(action==="stick"){pad.moveStick(.5,1);pad.moveStick(.5,.5);}
    pad.set("throttle",74);
    assert.equal(pad.command().throttle,0,action);
    assert.equal(pad.pedalGas(),0,action);
    pad.throttleContact(false);
    pad.throttleContact(true);
    pad.set("throttle",9);
    assert.equal(pad.command().throttle,9);
  }
  const pad=roadPad();
  pad.configure({...roadDefaults,relativeThrottle:true});
  pad.moveStick(.5,0);
  assert.equal(pad.command().throttle,100);
  assert.equal(pad.pedalGas(),0);
  pad.releaseStick();
  pad.set("brake",80);
  pad.throttleContact(true);
  pad.set("brake",0);
  pad.set("throttle",64);
  assert.equal(pad.command().throttle,0);
});

test("gas and brake halfway pressures persist independently and invalid values restore linear travel",t=>{
  const prior=globalThis.localStorage;
  let raw="{}";
  Object.assign(globalThis,{localStorage:{getItem:()=>raw,setItem:(_:string,v:string)=>raw=v}});
  t.after(()=>Object.assign(globalThis,{localStorage:prior}));
  savePreferences(roadKey,{gasMidpoint:25,brakeMidpoint:70,relativeThrottle:true});
  assert.deepEqual(roadSettings(),{...roadDefaults,gasMidpoint:25,brakeMidpoint:70,relativeThrottle:true});
  raw=JSON.stringify({gasMidpoint:24,brakeMidpoint:55});
  assert.deepEqual(roadSettings(),{...roadDefaults,brakeMidpoint:55});
  raw=JSON.stringify({gasMidpoint:"35",brakeMidpoint:76,relativeThrottle:"true"});
  assert.deepEqual(roadSettings(),roadDefaults);
});

test("road inset preserves the default and rejects out-of-range preferences", t => {
  const prior=globalThis.localStorage;
  let raw="{}";
  Object.assign(globalThis,{localStorage:{getItem:()=>raw,setItem:(_:string,v:string)=>raw=v}});
  t.after(()=>Object.assign(globalThis,{localStorage:prior}));
  assert.equal(roadSettings().inset,0);
  for(const inset of [0,4,32,64]) {
    savePreferences(roadKey,{inset,leftHanded:true});
    assert.deepEqual(roadSettings(),{...roadDefaults,inset,leftHanded:true});
  }
  for(const inset of [-1,65,"32",null]) {
    raw=JSON.stringify({inset,large:true});
    assert.deepEqual(roadSettings(),{...roadDefaults,large:true});
  }
});

test("road controls keep their vertical position independent of the side inset",t=>{
  const prior=globalThis.localStorage;
  let raw="{}";
  Object.assign(globalThis,{localStorage:{getItem:()=>raw,setItem:(_:string,v:string)=>raw=v}});
  t.after(()=>Object.assign(globalThis,{localStorage:prior}));
  assert.equal(roadSettings().lift,0);
  for(const lift of [0,4,28,64]) {
    savePreferences(roadKey,{lift,inset:16,joystick:true});
    assert.deepEqual(roadSettings(),{...roadDefaults,lift,inset:16,joystick:true});
  }
  for(const lift of [-1,65,"20",true,null]) {
    raw=JSON.stringify({lift,inset:36});
    assert.deepEqual(roadSettings(),{...roadDefaults,inset:36});
  }
});

test("keeping the flight deck is opt-in and applies only while piloting", t => {
  const prior=globalThis.localStorage;
  let raw="{}";
  Object.assign(globalThis,{localStorage:{getItem:()=>raw,setItem:(_:string,v:string)=>raw=v}});
  t.after(()=>Object.assign(globalThis,{localStorage:prior}));
  assert.equal(flightLayout(true,true,loadFlightControls()),"clean");
  savePreferences(flightKey,{keepDeck:"true"});
  assert.equal(flightLayout(true,true,loadFlightControls()),"clean");
  savePreferences(flightKey,{keepDeck:true,swap:true});
  const options=loadFlightControls();
  assert.equal(options.swap,true);
  assert.equal(flightLayout(true,true,options),"flight-focus");
  assert.equal(flightLayout(true,false,options),"clean");
  assert.equal(flightLayout(false,true,options),"normal");
  savePreferences(flightKey,defaultFlightControls);
  assert.equal(flightLayout(true,true,loadFlightControls()),"clean");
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

test("larger flight targets persist separately from driving and leave yoke response unchanged", () => {
  const values = new Map<string,string>();
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
  try {
    savePreferences(roadKey,{large:true});
    for (const raw of [{swap:true},{large:1},{large:"true"}]) {
      savePreferences(flightKey,raw);
      assert.equal(loadFlightControls().large,false);
    }
    savePreferences(roadKey,roadDefaults);
    const normal = {...defaultFlightControls,swap:true,pitch:1.3,roll:.7};
    savePreferences(flightKey,{...normal,large:true});
    const enlarged = loadFlightControls();
    assert.deepEqual(enlarged,{...normal,large:true});
    assert.equal(roadSettings().large,false);
    assert.deepEqual(yokePosition(.22,.64,enlarged),yokePosition(.22,.64,normal));
    savePreferences(flightKey,defaultFlightControls);
    assert.equal(loadFlightControls().large,false);
  } finally {
    Object.assign(globalThis,{localStorage:undefined});
  }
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
