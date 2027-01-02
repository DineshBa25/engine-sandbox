import {test} from "node:test";
import assert from "node:assert/strict";
import {screenPose, tiltDefaults, tiltDevice, tiltTargets, tiltTuning} from "../src/controls/tilt";
import {createDriveControls} from "../src/components/powertrain/createDriveControls";
import {roadPad} from "../src/controls/road";

const closeTo=(actual:number,expected:number)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+" ≠ "+expected);

test("screen-relative roll and pitch follow both landscape orientations, portrait and upside down",()=>{
  for(const [angle,beta,gamma,roll,pitch] of [
    [0,0,20,20,0],[0,12,0,0,12],[90,20,0,20,0],[90,0,15,0,-15],
    [-90,20,0,-20,0],[270,0,15,0,15],[180,20,0,0,-20],
  ]){
    const pose=screenPose(beta,gamma,angle)!;
    closeTo(pose.roll,roll);
    closeTo(pose.pitch,pitch);
  }
  for(const invalid of [NaN,Infinity,null]) {
    assert.equal(screenPose(invalid,0,90),undefined);
    assert.equal(screenPose(0,invalid,0),undefined);
  }
  assert.equal(screenPose(0,0,NaN),undefined);
});

test("calibrated tilt saturates at the limit, inverts and wraps safely past vertical",()=>{
  const center={roll:12,pitch:178};
  const input={roll:-3,pitch:-176};
  assert.deepEqual(tiltTargets(input,center,tiltDefaults),{x:-.5,y:.2});
  assert.deepEqual(tiltTargets(input,center,{...tiltDefaults,range:15,invertRoll:true}),{x:1,y:.4});
  assert.deepEqual(tiltTargets({roll:80,pitch:80},center,tiltDefaults),{x:1,y:-1});
});

test("pitch can use a shorter throw without changing an inverted roll or crossing vertical",()=>{
  const tuning={...tiltDefaults,range:60,pitchRange:15,invertRoll:true};
  assert.deepEqual(tiltTargets({roll:-30,pitch:-176},{roll:0,pitch:178},tuning),{x:.5,y:.4});
  assert.deepEqual(tiltTargets({roll:15,pitch:150},{roll:0,pitch:178},tuning),{x:-.25,y:-1});
});

function phone(permission?:()=>Promise<string>) {
  const orientation=Object.assign(new EventTarget(),{angle:0});
  const win=Object.assign(new EventTarget(),{
    DeviceOrientationEvent:{requestPermission:permission} as object|undefined,
    DeviceMotionEvent:{} as object|undefined,
    screen:{orientation},isSecureContext:true,
  });
  const doc=Object.assign(new EventTarget(),{hidden:false});
  Object.assign(globalThis,{window:win,document:doc});
  const tilt=tiltDevice("flight");
  tilt.tune({...tiltDefaults,smoothing:0});
  const pose=(beta:number|null,gamma:number|null)=>win.dispatchEvent(Object.assign(
    new Event("deviceorientation"),{beta,gamma}));
  const motion=(x:number,y:number,z:number)=>win.dispatchEvent(Object.assign(
    new Event("devicemotion"),{accelerationIncludingGravity:{x,y,z}}));
  const axes=()=>[tilt.read().x,tilt.read().y];
  return {tilt,win,doc,orientation,pose,motion,axes};
}

test("tilt takes over from a controller only once a valid neutral sample arrives",async()=>{
  let permission="denied";
  const {tilt,pose,orientation}=phone(async()=>permission);
  let stops=0;
  const disconnect=()=>{stops++;};
  await tilt.start(disconnect);
  pose(0,0);
  assert.equal(stops,0);
  permission="granted";
  await tilt.start(disconnect);
  tilt.stop();
  pose(0,0);
  assert.equal(stops,0);
  await tilt.start(disconnect);
  pose(null,0);
  assert.equal(stops,0);
  pose(0,-15);
  assert.equal(stops,1);
  orientation.angle=90;
  orientation.dispatchEvent(new Event("change"));
  pose(0,-15);
  assert.equal(stops,1);
  tilt.stop();
});

test("gesture starts a session, centers the first valid reading and resets on rotation",async()=>{
  const {tilt,orientation,pose,axes}=phone();
  pose(0,20);
  assert.equal(tilt.read().status,"off");
  await tilt.start();
  pose(0,null);
  assert.equal(tilt.read().status,"waiting");
  pose(0,-15);
  assert.deepEqual(axes(),[0,0]);
  pose(12,0);
  assert.deepEqual(axes(),[.5,.4]);
  tilt.recenter();
  assert.deepEqual(axes(),[0,0]);
  pose(0,0);
  assert.deepEqual(axes(),[0,-.4]);
  orientation.angle=90;
  orientation.dispatchEvent(new Event("change"));
  assert.equal(tilt.read().status,"waiting");
  assert.deepEqual(axes(),[0,0]);
  pose(0,0);
  pose(15,0);
  assert.deepEqual(axes(),[.5,0]);
  orientation.angle=270;
  pose(15,0);
  assert.deepEqual(axes(),[0,0]);
  tilt.stop();
  pose(0,5);
  assert.equal(tilt.read().status,"off");
});

test("centering a single axis preserves the other's live input and stored neutral",async()=>{
  const {tilt,pose,axes,orientation}=phone();
  tilt.tune({...tiltDefaults,range:40,pitchRange:20,smoothing:0});
  await tilt.start();
  tilt.recenter("pitch");
  assert.equal(tilt.read().status,"waiting");
  pose(0,-20);
  pose(10,0);
  assert.deepEqual(axes(),[.5,.5]);
  tilt.recenter("pitch");
  assert.deepEqual(axes(),[.5,0]);
  pose(20,0);
  assert.deepEqual(axes(),[.5,.5]);
  tilt.recenter("roll");
  assert.deepEqual(axes(),[0,.5]);
  pose(20,0);
  assert.deepEqual(axes(),[0,.5]);
  tilt.recenter();
  assert.deepEqual(axes(),[0,0]);
  orientation.angle=90;
  pose(0,0);
  pose(0,-10);
  // Rotating a single-axis reading through 90 degrees can round to signed zero.
  closeTo(tilt.read().x,0);
  assert.equal(tilt.read().y,.5);
  pose(20,0);
  assert.deepEqual(axes(),[.5,0]);
  tilt.stop();
});

test("both aircraft inherit the old range, persist independent throws and discard live centers",async t=>{
  const {tilt,pose}=phone();
  const saved=new Map([["sim.tilt.flight.v1",'{"range":42}']]);
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>saved.get(k),setItem:(k:string,v:string)=>saved.set(k,v)}});
  t.after(()=>Reflect.deleteProperty(globalThis,"localStorage"));
  const input={roll:21,pitch:21},center={roll:0,pitch:0};
  assert.deepEqual(tiltTargets(input,center,tiltTuning("flight")),{x:.5,y:.5});
  for(const pitchRange of [0,61,"20",null]) {
    saved.set("sim.tilt.flight.v1",JSON.stringify({range:42,pitchRange}));
    assert.equal(tiltTuning("flight").pitchRange,42);
  }
  const tuning={...tiltDefaults,range:42,pitchRange:21,smoothing:0};
  tilt.tune(tuning);
  await tilt.start();
  pose(5,0);
  pose(10,0);
  tilt.recenter("pitch");
  tilt.stop();
  assert.deepEqual(tiltDevice("flight").read(),{status:"off",x:0,y:0,tuning});
  assert.deepEqual(JSON.parse(saved.get("sim.tilt.flight.v1")!),tuning);
  assert.deepEqual(tiltTuning("road"),tiltDefaults);
});

test("denied, failed, insecure and unsupported requests keep touch available",async()=>{
  for(const request of [async()=>"denied",async()=>{throw new Error("blocked");}]){
    const {tilt,pose,motion}=phone(request);
    await tilt.start();
    pose(0,0);motion(0,0,9.81);
    assert.equal(tilt.read().status,"denied");
  }
  const {win,tilt}=phone();
  win.isSecureContext=false;
  await tilt.start();
  assert.equal(tilt.read().status,"unavailable");
  win.isSecureContext=true;
  win.DeviceOrientationEvent=win.DeviceMotionEvent=undefined;
  await tilt.start();
  assert.equal(tilt.read().status,"unavailable");
});

test("late grants cannot override touch takeover or a new session",async()=>{
  let resolve!:(value:string)=>void;
  const {tilt,pose}=phone(()=>new Promise<string>(yes=>{resolve=yes;}));
  const pending=tilt.start();
  assert.equal(tilt.read().status,"requesting");
  tilt.stop();
  resolve("granted");
  await pending;
  pose(0,0);
  assert.equal(tilt.read().status,"off");
  const first=tilt.start(),denyOld=resolve;
  const second=tilt.start();
  resolve("granted");
  await second;
  pose(0,0);
  denyOld("denied");
  await first;
  assert.equal(tilt.read().status,"active");
  tilt.stop();
});

test("loss of visibility, focus, graphics or the page never leaves a deflected yoke",async()=>{
  const {tilt,win,doc,pose,axes}=phone();
  for(const [target,name] of [[win,"blur"],[win,"pagehide"],[doc,"webglcontextlost"],[doc,"visibilitychange"]] as const) {
    await tilt.start();
    pose(0,0);
    pose(30,0);
    assert.deepEqual(axes(),[0,1]);
    if(name==="visibilitychange") doc.hidden=true;
    target.dispatchEvent(new Event(name));
    pose(20,20);
    assert.equal(tilt.read().status,"off");
    assert.deepEqual(axes(),[0,0]);
  }
});

test("invalid samples never keep a silent sensor alive and stale output returns to neutral",async t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  let now=0;
  t.mock.method(performance,"now",()=>now);
  const {tilt,pose,axes}=phone();
  await tilt.start();
  pose(null,null);
  t.mock.timers.tick(3500);
  assert.equal(tilt.read().status,"unavailable");
  await tilt.start();
  pose(0,0);
  now+=1400;
  t.mock.timers.tick(1400);
  pose(0,15);
  now+=400;
  t.mock.timers.tick(400);
  assert.deepEqual(axes(),[.5,0]);
  pose(null,null);
  now+=1400;
  t.mock.timers.tick(1400);
  assert.equal(tilt.read().status,"lost");
  assert.deepEqual(axes(),[0,0]);
});

test("smoothing is elapsed-time based and suppresses duplicate notifications",async t=>{
  let now=0;
  t.mock.method(performance,"now",()=>now);
  const {tilt,pose,axes}=phone();
  tilt.tune({...tiltDefaults,smoothing:100});
  await tilt.start();
  pose(0,0);
  let changes=0;
  const release=tilt.subscribe(()=>changes++);
  now=100;
  pose(0,30);
  pose(0,30);
  assert.deepEqual(axes(),[.63,0]);
  assert.equal(changes,1);
  release();
  now+=100;
  pose(0,30);
  assert.deepEqual(axes(),[.86,0]);
  assert.equal(changes,1);
  tilt.stop();
});

test("a stationary device can confirm sparse orientation with gravity without changing the pilot's aim",async t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  let now=0;
  t.mock.method(performance,"now",()=>now);
  const tick=(ms:number)=>{now+=ms;t.mock.timers.tick(ms);};
  for(const angle of [0,90,270]) for(const sign of [-1,1]) {
    const {tilt,pose,motion,axes,orientation}=phone();
    orientation.angle=angle;
    tilt.tune({...tiltDefaults,smoothing:100});
    await tilt.start();
    pose(0,0);
    tick(10);
    pose(15,0);
    const partial=axes();
    assert.ok(partial.some(value=>Math.abs(value)===.05));
    let updates=0;
    const unsubscribe=tilt.subscribe(()=>updates++);
    // The accelerometer is one degree off. The last fused angle is the target.
    const radians=16*Math.PI/180;
    for(let i=0;i<80;i++){
      tick(50);
      motion(0,sign*9.8*Math.sin(radians),sign*9.8*Math.cos(radians));
    }
    assert.equal(tilt.read().status,"active");
    assert.ok(updates>0 && updates<12,updates);
    const [x,y]=axes();
    closeTo(x,angle===0 ? 0:angle===90 ? .5:-.5);
    closeTo(y,angle===0 ? .5:0);
    tilt.recenter();
    tick(100);
    motion(0,sign*9.8*Math.sin(radians),sign*9.8*Math.cos(radians));
    assert.deepEqual(axes(),[0,0]);
    unsubscribe();
    tick(1800);
    assert.equal(tilt.read().status,"lost");
  }
});

test("acceleration, disagreement, polarity changes and rotation cannot extend stale orientation",async t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  let now=0;
  t.mock.method(performance,"now",()=>now);
  for(const kind of ["moving","wrong","flipped","rotation"]) {
    const {tilt,pose,motion,axes,orientation}=phone();
    await tilt.start();
    pose(0,-15);
    pose(0,0);
    for(let i=0;i<24;i++) {
      now+=100;t.mock.timers.tick(100);
      if(i===0) motion(0,0,9.81);
      else if(kind==="wrong") motion(-2,0,9.6);
      else if(kind==="moving") motion(0,0,11.5);
      else if(kind==="flipped") motion(0,0,-9.81);
      else {orientation.angle=90;motion(0,0,9.81);}
    }
    assert.equal(tilt.read().status,"lost",kind);
    assert.deepEqual(axes(),[0,0]);
    tilt.stop();
  }
});

test("a real rotation can recenter from gravity if orientation stops reporting",async t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  let now=0;
  t.mock.method(performance,"now",()=>now);
  const tick=(ms:number)=>{ now+=ms;t.mock.timers.tick(ms); };
  for(const angle of [90,270]) for(const sign of [-1,1]){
    const {tilt,pose,motion,axes,orientation,win}=phone();
    await tilt.start();
    pose(0,15);
    pose(0,0);
    assert.deepEqual(axes(),[-.5,0]);
    tick(60);
    motion(0,0,sign*9.81);
    orientation.angle=angle;
    if(angle===90)orientation.dispatchEvent(new Event("change"));
    else win.dispatchEvent(new Event("orientationchange"));
    assert.deepEqual(axes(),[0,0]);
    tick(399);
    motion(0,0,sign*9.81);
    assert.equal(tilt.read().status,"waiting");
    tick(1);
    motion(0,0,sign*11.5);
    assert.equal(tilt.read().status,"waiting");
    motion(0,0,sign*9.81);
    assert.equal(tilt.read().status,"active");
    assert.deepEqual(axes(),[0,0]);
    tick(10);
    motion(0,sign*4.905,sign*Math.sqrt(3)*4.905);
    assert.equal(tilt.read().x,angle===90 ? 1:-1);
    closeTo(tilt.read().y,0);
    pose(0,0);
    assert.equal(tilt.read().x,angle===90 ? 1:-1);
    tick(1800);
    assert.equal(tilt.read().status,"lost");
    assert.deepEqual(axes(),[0,0]);
  }
});

test("an orientation update after rotation keeps priority over conflicting acceleration",async t=>{
  let now=0;
  t.mock.method(performance,"now",()=>now);
  const {tilt,pose,motion,axes,orientation}=phone();
  await tilt.start();
  pose(0,0);
  orientation.angle=90;
  orientation.dispatchEvent(new Event("change"));
  now+=300;
  pose(0,0);
  pose(15,0);
  now+=250;
  motion(0,-4.905,Math.sqrt(3)*4.905);
  assert.equal(tilt.read().x,.5);
  pose(0,0);
  assert.deepEqual(axes(),[0,0]);
  tilt.stop();
});

test("acceleration fallback accepts either gravity sign and ignores invalid samples",async t=>{
  let now=0;
  t.mock.method(performance,"now",()=>now);
  for(const direction of [1,-1]){
    const {tilt,win,pose,motion,axes}=phone();
    if(direction<0) win.DeviceOrientationEvent=undefined;
    await tilt.start();
    motion(0,0,0);
    motion(NaN,0,9.81);
    assert.equal(tilt.read().status,"waiting");
    if(direction>0){
      motion(0,0,9.81);
      assert.equal(tilt.read().status,"waiting");
      now+=410;
    }
    motion(0,0,9.81*direction);
    motion(-4.905*direction,0,Math.sqrt(3)*4.905*direction);
    assert.deepEqual(axes(),[1,0]);
    pose(-15,0);
    motion(0,0,20);
    assert.deepEqual(axes(),[1,0]);
    tilt.stop();
  }
});

test("road settings persist independently and road reset stops the sensor",async t=>{
  const stored=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>stored.get(k),setItem:(k:string,v:string)=>stored.set(k,v)}});
  t.after(()=>Object.assign(globalThis,{localStorage:undefined}));
  const {pose}=phone();
  const pad=roadPad();
  const tuning={range:50,smoothing:0,invertRoll:true};
  pad.tilt.tune(tuning);
  await pad.tilt.start();
  pose(0,0);
  pose(20,0);
  assert.equal(pad.tilt.read().y,0);
  pose(0,25);
  pad.release();
  assert.equal(pad.tilt.read().x,-.5);
  pad.clear();
  assert.deepEqual(pad.tilt.read(),{x:0,y:0,status:"off",tuning});
  assert.deepEqual(tiltDevice("road").read(),pad.tilt.read());
  assert.equal(tiltTuning("flight").invertRoll,false);
  stored.set("sim.tilt.road.v1",JSON.stringify({range:0,smoothing:-1,invertRoll:"yes"}));
  assert.deepEqual(tiltTuning("road"),tiltDefaults);
});

test("road overlays recenter the current grip while settings respect explicit calibration",async()=>{
  const {pose}=phone();
  const pad=roadPad();
  pad.tilt.tune({...tiltDefaults,smoothing:0});
  const unsubscribe=pad.tilt.subscribe(()=>pad.set("steering",pad.tilt.read().x));
  await pad.tilt.start();
  pose(0,0);
  for(const reason of ["map","picker","panel"] as const) {
    pose(0,15);
    assert.ok(pad.read().steering>0);
    const exit=pad.hold(reason);
    pose(0,-15);
    assert.equal(pad.read().steering,0);
    exit();
    assert.equal(pad.tilt.read().status,"active");
    pose(0,-15);
    assert.equal(pad.read().steering,0);
    pose(0,-24);
    assert.equal(pad.read().steering,-.3);
  }
  const close=pad.hold("settings");
  pose(0,0);
  pad.tilt.recenter();
  pose(0,9);
  close();
  assert.equal(pad.tilt.read().x,.3);
  const map=pad.hold("map"),picker=pad.hold("picker");
  pose(0,10);
  picker();
  pose(0,-18);
  assert.equal(pad.read().steering,0);
  assert.ok(pad.held());
  map();
  assert.equal(pad.tilt.read().x,0);
  const away=pad.hold("away");
  away();
  assert.equal(pad.tilt.read().status,"off");
  unsubscribe();
});

test("an impact cuts driving power and releases fingers but preserves calibrated steering for reverse",async()=>{
  const {pose}=phone();
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  touch.tilt.tune({...tiltDefaults,smoothing:0});
  await touch.tilt.start();
  pose(0,0);
  pose(0,12);
  touch.set("steering",.4);
  touch.set("throttle",56);
  controls.impact();
  assert.deepEqual(controls.read(),{steering:.4,throttle:0,brake:0,reset:false});
  assert.equal(touch.read().generation,1);
  assert.equal(touch.tilt.read().status,"active");
  controls.clear();
  assert.equal(touch.tilt.read().status,"off");
  assert.equal(controls.read().steering,0);
  touch.set("steering",-.45);
  controls.impact();
  assert.equal(controls.read().steering,0);
  controls.dispose();
});
