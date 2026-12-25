import assert from "node:assert/strict";
import {test} from "node:test";
import {createDriveControls} from "../src/components/powertrain/createDriveControls";
import {roadDefaults,roadPad} from "../src/controls/road";
import {pilotController} from "../src/controls/pilotController";
import {defaultFlightControls} from "../src/controls/flight";
import {gameController} from "../src/controls/gamepad";

function hardware(index=0) {
  return {axes:[0,0,0,0],mapping:"standard",connected:true,index,
    buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
}

function install() {
  const selected=hardware(1);
  const devices=[null,selected] as (typeof selected | null)[];
  let reads=0;
  const win=Object.assign(new EventTarget(),{isSecureContext:true});
  const doc=Object.assign(new EventTarget(),{hidden:false});
  Object.assign(globalThis,{window:win,document:doc});
  const input={getGamepads(){reads++;return devices;}};
  Object.defineProperty(globalThis,"navigator",{value:input,configurable:true});
  const controller=gameController();
  return {controller,selected,devices,win,doc,input,count:()=>reads};
}

test("gamepad polling is opt-in and waits for neutrals on activation and rearm",()=>{
  const {controller,selected,count}=install();
  assert.equal(controller.poll(),undefined);
  assert.equal(count(),0);
  selected.axes[0]=.91;
  selected.buttons[7].value=.51;
  controller.start();
  assert.equal(controller.read(),"centering");
  assert.equal(controller.poll(),undefined);
  selected.axes[0]=.08;
  assert.equal(controller.poll(),undefined);
  selected.buttons[7].value=0;
  const frame=controller.poll()!;
  assert.equal(controller.read(),"active");
  assert.equal(frame.x,0);
  assert.equal(frame.right,0);
  selected.axes[1]=.56;
  selected.axes[3]=-.56;
  selected.buttons[7].value=.52;
  selected.buttons[6].value=.28;
  selected.buttons[0].value=.76;
  assert.equal(controller.poll(),frame);
  assert.ok(Math.abs(frame.y-.5)<1e-8 && Math.abs(frame.lever-.5)<1e-8);
  assert.ok(Math.abs(frame.left-.25)<1e-8 && Math.abs(frame.right-.5)<1e-8);
  assert.ok(Math.abs(frame.brake-.75)<1e-8);
  controller.rearm();
  assert.equal(frame.y,0);
  assert.equal(controller.poll(),undefined);
  controller.stop();
  const total=count();
  controller.poll();
  assert.equal(count(),total);
});

test("held parking and shoulder buttons invoke exactly one action per press",()=>{
  const {controller,selected}=install();
  controller.start();
  controller.poll();
  for(const [field,i] of [["park",1],["down",4],["up",5]] as const){
    selected.buttons[i].pressed=true;
    assert.equal(controller.poll()![field],true);
    assert.equal(controller.poll()![field],false);
    selected.buttons[i].pressed=false;
    assert.equal(controller.poll()![field],false);
    selected.buttons[i].pressed=true;
    assert.equal(controller.poll()![field],true);
    selected.buttons[i].pressed=false;
    controller.poll();
  }
  controller.stop();
});

test("a disconnect event or missing slot releases axes without switching to another controller",()=>{
  const {controller,win,devices,selected}=install();
  const events:string[]=[];
  const off=controller.subscribe(()=>events.push(controller.read()));
  controller.start();
  controller.poll();
  devices[0]=hardware();
  selected.axes[0]=-1;
  const frame=controller.poll()!;
  assert.equal(frame.x,-1);
  win.dispatchEvent(Object.assign(new Event("gamepaddisconnected"),{gamepad:devices[0]}));
  assert.equal(controller.read(),"active");
  win.dispatchEvent(Object.assign(new Event("gamepaddisconnected"),{gamepad:selected}));
  assert.equal(controller.read(),"disconnected");
  assert.equal(frame.x,0);
  assert.equal(controller.poll(),undefined);
  off();
  controller.start();
  controller.poll();
  devices[0]=null;
  assert.equal(controller.poll(),undefined);
  assert.deepEqual(events,["centering","active","disconnected"]);
  assert.equal(controller.read(),"disconnected");
});

test("missing, nonstandard, insecure, denied or malformed devices cannot drive",()=>{
  const {controller,win,input,devices,selected}=install();
  win.isSecureContext=false;
  controller.start();
  assert.equal(controller.read(),"blocked");
  win.isSecureContext=true;
  devices[1]=null;
  controller.start();
  assert.equal(controller.read(),"missing");
  devices[1]=selected;
  selected.mapping="";
  controller.start();
  assert.equal(controller.read(),"unsupported");
  selected.mapping="standard";
  controller.start();
  controller.poll();
  selected.buttons[6].value=Infinity;
  assert.equal(controller.poll(),undefined);
  assert.equal(controller.read(),"disconnected");
  selected.buttons[6].value=0;
  controller.start();
  input.getGamepads=()=>{throw new Error("blocked")};
  assert.equal(controller.poll(),undefined);
  assert.equal(controller.read(),"blocked");
  assert.doesNotThrow(controller.start);
  assert.equal(controller.read(),"blocked");
});

test("interruption and loss of focus stop the session until another opt-in",()=>{
  const {controller,win,doc}=install();
  for(const [target,name] of [[win,"blur"],[win,"pagehide"],[doc,"webglcontextlost"],[doc,"visibilitychange"]] as const) {
    controller.start();
    assert.ok(controller.poll());
    if (name==="visibilitychange") doc.hidden=true;
    target.dispatchEvent(new Event(name));
    assert.equal(controller.read(),"off");
    assert.equal(controller.poll(),undefined);
  }
});

test("stationary contact cannot trap a neutral gamepad in centering or restart held power",()=>{
  const {selected}=install();
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  touch.controller.start();
  controls.read();
  selected.buttons[7].value=.52;
  assert.equal(controls.read().throttle,50);
  controls.impact();
  assert.equal(touch.controller.read(),"centering");
  assert.equal(controls.read().throttle,0);
  selected.buttons[7].value=0;
  // A moving obstacle can stay against a stopped car over many frames.
  for (let i=0;i<12;i++) {
    assert.equal(controls.read().throttle,0);
    controls.impact();
    assert.equal(touch.controller.read(),"active");
  }
  // Opening settings still requires a new neutral sample.
  touch.release();
  assert.equal(touch.controller.read(),"centering");
  selected.buttons[7].value=.52;
  assert.equal(controls.read().throttle,0);
  selected.buttons[7].value=0;
  controls.read();
  selected.buttons[7].value=.52;
  assert.equal(controls.read().throttle,50);
  controls.dispose();
});

test("actual road input combines triggers with braking priority and will not relaunch after impact",()=>{
  const {selected,devices,doc}=install();
  const touch=roadPad();
  const gears:string[]=[];
  Object.assign(doc,{querySelector:(sel:string)=>({click:()=>gears.push(sel)})});
  const controls=createDriveControls({touch,isEnabled:()=>true});
  touch.controller.start();
  controls.read();
  selected.axes[0]=-.56;
  selected.buttons[7].value=.52;
  assert.deepEqual(controls.read(),{throttle:50,steering:-.42,brake:0,reset:false});
  selected.buttons[6].value=.76;
  assert.deepEqual(controls.read(),{throttle:0,steering:-.42,brake:75,reset:false});
  selected.buttons[4].pressed=true;
  controls.read();
  controls.read();
  assert.deepEqual(gears,['[data-group="trans"] [data-value="R"]']);
  controls.impact();
  assert.deepEqual(controls.read(),{throttle:0,steering:0,brake:0,reset:false});
  selected.buttons[4].pressed=false;
  selected.buttons[6].value=0;
  assert.equal(controls.read().throttle,0);
  selected.axes[0]=selected.buttons[7].value=0;
  controls.read();
  selected.buttons[7].value=.52;
  assert.equal(controls.read().throttle,50);
  devices[1]=null;
  assert.deepEqual(controls.read(),{throttle:0,steering:0,brake:0,reset:false});
  controls.dispose();
});

test("brake hold cancels latched controls and keys across overlapping panels and rapid close",()=>{
  const {win}=install();
  Object.assign(globalThis,{HTMLElement:class {}, HTMLInputElement:class {}, HTMLTextAreaElement:class {},
    HTMLSelectElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const key=(key:string,repeat=false)=>win.dispatchEvent(Object.assign(new Event("keydown"),{key,repeat}));
  const braking={throttle:0,brake:100,steering:0,reset:false};
  const idle={...braking,brake:0};
  key("w"); key("r"); key("a");
  touch.set("throttle",68);
  const closeMap=touch.hold("map");
  key("d");
  touch.set("throttle",100);
  touch.set("steering",1);
  assert.deepEqual(controls.read(),braking);
  assert.equal(touch.read().throttle,0);
  assert.equal(touch.read().steering,0);
  const closeSettings=touch.hold("settings");
  closeMap();
  assert.deepEqual(controls.read(),braking);
  closeSettings();
  key("w",true);
  assert.deepEqual(controls.read(),idle);
  key("w");
  assert.equal(controls.read().throttle,100);
  touch.hold("settings")();
  assert.deepEqual(controls.read(),idle);
  controls.dispose();
});

test("a fresh driving stick gesture takes over without inheriting a gamepad trigger",()=>{
  const {selected,count}=install();
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  touch.configure({...roadDefaults,joystick:true});
  touch.controller.start();
  controls.read();
  selected.buttons[7].value=1;
  selected.axes[0]=-1;
  assert.equal(controls.read().throttle,100);
  touch.moveStick(.5,.5);
  const reads=count();
  assert.equal(touch.controller.read(),"off");
  assert.deepEqual(controls.read(),{steering:0,throttle:0,brake:0,reset:false});
  touch.moveStick(1,.25);
  assert.equal(controls.read().steering,1);
  assert.ok(controls.read().throttle>0 && controls.read().throttle<100);
  touch.releaseStick();
  assert.deepEqual(controls.read(),{steering:0,throttle:0,brake:0,reset:false});
  assert.equal(count(),reads);
  controls.dispose();
});

test("a held trigger cannot resume acceleration behind a panel or immediately after closing it",()=>{
  const {selected}=install();
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  touch.controller.start();
  controls.read();
  selected.buttons[7].value=1;
  assert.equal(controls.read().throttle,100);
  const close=touch.hold("settings");
  assert.equal(controls.read().brake,100);
  close();
  assert.equal(controls.read().throttle,0);
  selected.buttons[7].value=0;
  controls.read();
  selected.buttons[7].value=.76;
  assert.equal(controls.read().throttle,75);
  const exit=touch.hold("map");
  assert.equal(touch.controller.read(),"off");
  assert.equal(controls.read().brake,100);
  exit();
  assert.equal(controls.read().throttle,0);
  controls.dispose();
});

test("settings inhibit gamepad movement and touch takeover keeps full manual authority",()=>{
  const {selected}=install();
  const touch=roadPad();
  const close=touch.hold("settings");
  touch.controller.start();
  touch.poll();
  assert.equal(touch.controller.read(),"centering");
  touch.configure({...roadDefaults,curve:1,deadZone:0});
  close();
  touch.poll();
  selected.axes[0]=.56;
  selected.buttons[7].value=.76;
  touch.poll();
  assert.equal(touch.read().steering,.5);
  assert.equal(touch.read().throttle,75);
  touch.controller.stop();
  touch.set("steering",-.28);
  assert.equal(touch.poll(),undefined);
  assert.equal(touch.read().steering,-.28);
  assert.equal(touch.read().throttle,0);
});

test("both aircraft share response curves, trim-independent pitch inversion, flaps and opposing rudder triggers",()=>{
  const {selected}=install();
  const pilot=pilotController();
  pilot.configure({...defaultFlightControls,deadZone:0,inverted:true,pitch:.5});
  pilot.start();
  pilot.flight();
  selected.axes=[.56,.56,0,-.56];
  selected.buttons[6].value=.28;
  selected.buttons[7].value=.76;
  selected.buttons[5].pressed=true;
  const axes=pilot.flight()!;
  assert.ok(Math.abs(axes.roll-.5)<1e-8);
  assert.ok(Math.abs(axes.pitch+.25)<1e-8);
  assert.ok(Math.abs(axes.yaw-.5)<1e-8);
  assert.ok(Math.abs(axes.lever-.5)<1e-8);
  assert.equal(axes.flaps,1);
  assert.equal(pilot.flight()!.flaps,0);
  pilot.stop();
  assert.equal(pilot.flight(),undefined);
});
