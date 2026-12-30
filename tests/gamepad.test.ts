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
  const controller=gameController("flight");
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

test("overlapping shoulder buttons cannot shift or change flaps until a fresh single press",()=>{
  for(const profile of ["road","flight"] as const)for(const first of [4,5]){
    const {selected}=install();
    const controller=gameController(profile);
    controller.start();
    function press(...buttons:number[]) {
      for(const n of [4,5])selected.buttons[n].pressed=buttons.includes(n);
      const frame=controller.poll()!;
      return [frame.down,frame.up];
    }
    const other=9-first;
    assert.deepEqual(press(),[false,false]);
    assert.deepEqual(press(first),[first===4,first===5]);
    assert.deepEqual(press(first,other),[false,false]);
    assert.deepEqual(press(other),[false,false]);
    assert.deepEqual(press(),[false,false]);
    assert.deepEqual(press(first,other),[false,false]);
    assert.deepEqual(press(first),[false,false]);
    assert.deepEqual(press(),[false,false]);
    assert.deepEqual(press(other),[other===4,other===5]);
    controller.stop();
  }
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

test("driver trigger calibration clears residual pressure and keeps progressive gas and braking",()=>{
  const {selected}=install();
  const road=roadPad();
  const [left,right]=selected.buttons.slice(6,8);
  left.value=.055;
  right.value=.08;
  road.controller.start();
  assert.equal(road.poll(),undefined);
  road.configure({...roadDefaults,triggerZone:8});
  assert.ok(road.poll());
  assert.equal(road.controller.read(),"active");
  assert.deepEqual([road.command().throttle,road.command().brake],[0,0]);
  for(const [raw,value] of [[.09,1],[.54,50],[1,100]]){
    right.value=raw;
    road.poll();
    assert.deepEqual([road.command().throttle,road.command().brake],[value,0]);
  }
  right.value=.08;
  left.value=.54;
  road.poll();
  assert.deepEqual([road.command().throttle,road.command().brake],[0,50]);
  left.value=1;
  road.controller.rearm();
  assert.equal(road.poll(),undefined);
  left.value=.08;
  assert.ok(road.poll());
  left.value=1;
  road.poll();
  assert.equal(road.command().brake,100);
  road.controller.stop();
});

test("rudder trigger calibration never hides a held wheel brake or a deflected stick",()=>{
  const {selected}=install();
  const pilot=pilotController();
  const [left,right]=selected.buttons.slice(6,8);
  left.value=.199;
  right.value=.20;
  pilot.start();
  assert.equal(pilot.flight(),undefined);
  pilot.configure({...defaultFlightControls,triggerZone:20});
  selected.buttons[0].value=.052;
  assert.equal(pilot.flight(),undefined);
  selected.buttons[0].value=0;
  selected.axes[0]=.13;
  assert.equal(pilot.flight(),undefined);
  selected.axes[0]=0;
  assert.equal(pilot.flight()!.yaw,0);
  left.value=.60;
  assert.ok(Math.abs(pilot.flight()!.yaw+.5)<1e-8);
  left.value=.2;
  right.value=1;
  selected.buttons[0].value=.52;
  const command=pilot.flight()!;
  assert.equal(command.yaw,1);
  assert.ok(Math.abs(command.brake-.5)<1e-8);
  pilot.stop();
});

test("a small steering correction uses only the gamepad zone even with a wide touch dead zone",()=>{
  const {selected}=install();
  const road=roadPad();
  road.configure({...roadDefaults,gamepadZone:20,deadZone:25,curve:1});
  road.controller.start();
  selected.axes[0]=.20;
  road.poll();
  assert.equal(road.read().steering,0);
  selected.axes[0]=.24;
  road.poll();
  assert.equal(road.read().steering,.05);
  road.configure({...roadDefaults,gamepadZone:0,deadZone:25,curve:2});
  selected.axes[0]=-.2;
  road.poll();
  assert.equal(road.read().steering,-.04);
  road.controller.stop();
});

test("a pilot can make small corrections just outside the hardware stick dead zone",()=>{
  const {selected}=install();
  const pilot=pilotController();
  pilot.configure({...defaultFlightControls,gamepadZone:20,deadZone:25,inverted:true});
  pilot.start();
  selected.axes=[.2,-.2,0,.2];
  const steady=pilot.flight()!;
  assert.equal(Math.abs(steady.roll)+Math.abs(steady.pitch)+Math.abs(steady.lever),0);
  selected.axes=[-.24,.24,0,.24];
  const fine=pilot.flight()!;
  for(const axis of [fine.roll,fine.pitch,fine.lever])assert.ok(Math.abs(axis+.05)<1e-8);
  pilot.configure({...defaultFlightControls,gamepadZone:0,deadZone:25});
  selected.axes=[.01,-.01,0,-.01];
  const tight=pilot.flight()!;
  for(const axis of [tight.roll,-tight.pitch,tight.lever])assert.ok(Math.abs(axis-.01)<1e-8);
  pilot.stop();
});

test("a wider controller dead zone admits stick drift and preserves full steering and throttle travel",()=>{
  const {selected}=install();
  const road=roadPad();
  selected.axes[0]=.19;
  road.controller.start();
  assert.equal(road.poll(),undefined);
  road.configure({...roadDefaults,gamepadZone:20});
  road.poll();
  assert.equal(road.controller.read(),"active");
  assert.equal(road.command().steering,0);
  selected.axes[0]=.6;
  selected.buttons[7].value=.52;
  assert.ok(Math.abs(road.poll()!.x-.5)<1e-8);
  assert.deepEqual([road.command().steering,road.command().throttle],[.45,50]);
  selected.axes[0]=-1;
  road.poll();
  assert.equal(road.command().steering,-1);
  road.controller.stop();
});

test("gamepad dead zone covers both yoke axes and thrust without loosening brake or trigger checks",()=>{
  const {selected}=install();
  const flight=pilotController();
  flight.configure({...defaultFlightControls,gamepadZone:20});
  selected.axes=[-.19,.19,0,-.2];
  flight.start();
  selected.buttons[6].value=.052;
  assert.equal(flight.flight(),undefined);
  selected.buttons[6].value=0;
  selected.buttons[0].value=.052;
  assert.equal(flight.flight(),undefined);
  selected.buttons[0].value=0;
  const steady=flight.flight()!;
  assert.ok(steady);
  assert.equal(Math.abs(steady.lever)+Math.abs(steady.roll)+Math.abs(steady.pitch),0);
  selected.axes=[1,-1,0,-1];
  const full=flight.flight()!;
  assert.deepEqual([full.roll,full.pitch,full.lever],[1,-1,1]);
  flight.rearm();
  flight.configure({...defaultFlightControls,gamepadZone:0});
  selected.axes=[0,0,0,.01];
  assert.equal(flight.flight(),undefined);
  selected.axes[3]=0;
  assert.ok(flight.flight());
  selected.axes[3]=.01;
  assert.equal(flight.flight()!.lever,-.01);
  flight.stop();
});

test("unmapped stick drift and aircraft brake cannot strand a road controller at Center pad",()=>{
  const {selected}=install();
  const road=roadPad();
  const {controller}=road;
  for(const [x,y,a] of [[.16,0,0],[0,-.19,0],[0,0,1],[1,-1,.8]]) {
    selected.axes[1]=x;
    selected.axes[3]=y;
    selected.buttons[0].value=a;
    selected.buttons[0].pressed=!!a;
    controller.start();
    const frame=road.poll();
    assert.equal(controller.read(),"active");
    assert.equal(controller.isCentered(),true);
    assert.deepEqual([frame!.y,frame!.lever,frame!.brake],[0,0,0]);
    assert.equal(road.command().throttle,0);
    const close=road.hold("map");
    selected.buttons[7].value=.52;
    close();
    assert.equal(road.poll(),undefined);
    assert.equal(controller.read(),"centering");
    selected.buttons[7].value=0;
    road.poll();
    assert.equal(controller.read(),"active");
    selected.buttons[7].value=.52;
    road.poll();
    assert.equal(road.command().throttle,50);
    selected.buttons[7].value=0;
    controller.stop();
  }
});

test("driving still checks every mapped control and the pilot still checks pitch, thrust and brakes",()=>{
  const {selected}=install();
  const road=roadPad();
  const flight=pilotController();
  for(const [controls,axes,buttons] of [
    [road.controller,[0],[1,4,5,6,7]],
    [flight,[0,1,3],[0,1,4,5,6,7,12,13]],
  ] as const) {
    for(const n of axes) {
      selected.axes[n]=.19;
      controls.start();
      assert.equal(controls.poll(),undefined);
      selected.axes[n]=0;
      assert.ok(controls.poll());
      controls.stop();
    }
    for(const n of buttons) {
      selected.buttons[n]={pressed:true,value:1};
      controls.start();
      assert.equal(controls.poll(),undefined);
      selected.buttons[n]={pressed:false,value:0};
      assert.ok(controls.poll());
      controls.stop();
    }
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

test("road ignition and neutral require release on connect and after the map",()=>{
  const {selected,win,doc}=install();
  let manual=false,starts=0;
  const gears:string[]=[],shifts:(string|number)[]=[];
  Object.assign(doc,{
    getElementById(id:string){
      assert.equal(id,"engineStart");
      return {click(){starts++;}};
    },
    querySelector(selector:string){
      const gear=selector.match(/data-value="([RND])"/)?.[1];
      assert.ok(gear);
      return {click(){gears.push(gear);}};
    },
  });
  win.addEventListener("engine:shift",e=>shifts.push((e as CustomEvent).detail));
  const touch=roadPad(),controls=createDriveControls({touch,isEnabled:()=>true,manual:()=>manual});
  const [neutral,ignition,down,up]=selected.buttons.slice(2,6);
  ignition.pressed=neutral.pressed=true;
  touch.controller.start();
  controls.read();
  neutral.pressed=false;
  controls.read();
  assert.equal(touch.controller.read(),"centering");
  ignition.pressed=false;
  controls.read();
  assert.equal(touch.controller.read(),"active");
  assert.equal(starts,0);
  assert.deepEqual(gears,[]);

  selected.buttons[7].value=.52;
  assert.equal(controls.read().throttle,50);
  ignition.pressed=true;
  for(let i=0;i<15;i++)assert.equal(controls.read().throttle,0);
  ignition.pressed=false;
  assert.equal(controls.read().throttle,0);
  assert.equal(starts,1);
  selected.buttons[7].value=0;
  controls.read();
  selected.buttons[7].value=1;
  assert.equal(controls.read().throttle,100);
  selected.buttons[7].value=0;
  selected.buttons[6].value=.76;
  down.pressed=neutral.pressed=true;
  for(let i=0;i<5;i++)assert.equal(controls.read().brake,75);
  neutral.pressed=false;
  controls.read();
  down.pressed=false;
  controls.read();
  up.pressed=true;
  controls.read();
  up.pressed=false;
  assert.deepEqual(gears,["N","D"]);

  selected.buttons[6].value=0;
  manual=true;
  const close=touch.hold("map");
  neutral.pressed=ignition.pressed=true;
  controls.read();
  close();
  controls.read();
  ignition.pressed=false;
  controls.read();
  assert.equal(touch.controller.read(),"centering");
  neutral.pressed=false;
  controls.read();
  assert.equal(starts,1);
  assert.ok(!shifts.includes(0));
  neutral.pressed=ignition.pressed=true;
  controls.read();
  controls.read();
  assert.equal(starts,2);
  assert.deepEqual(shifts.filter(value=>value===0),[0]);
  assert.deepEqual(gears,["N","D"]);
  controls.dispose();
});

test("pilot D-pad trim is independent of inversion, stick movement and flap detents",()=>{
  const {selected}=install();
  const pilot=pilotController();
  const up=selected.buttons[12],down=selected.buttons[13];
  up.pressed=true;
  pilot.configure({...defaultFlightControls,inverted:true});
  pilot.start();
  assert.ok(pilot.hasTrim());
  assert.equal(pilot.flight(),undefined);
  up.pressed=false;
  const frame=pilot.flight()!;
  assert.equal(frame.trim,0);
  selected.axes[1]=.53;
  up.pressed=selected.buttons[5].pressed=true;
  assert.equal(pilot.flight()!.trim,1);
  assert.equal(frame.flaps,1);
  assert.ok(Math.abs(frame.pitch)>.1);
  for(let i=0;i<20;i++)assert.equal(pilot.flight()!.trim,0);
  down.pressed=true;
  assert.equal(pilot.flight()!.trim,0);
  up.pressed=false;
  assert.equal(pilot.flight()!.trim,0);
  down.pressed=selected.buttons[5].pressed=false;
  selected.axes[1]=0;
  pilot.flight();
  up.pressed=down.pressed=true;
  assert.equal(pilot.flight()!.trim,0);
  up.pressed=down.pressed=false;
  pilot.flight();
  down.pressed=true;
  assert.equal(pilot.flight()!.trim,-1);
  assert.ok(!pilot.isCentered());
  pilot.rearm();
  assert.equal(pilot.flight(),undefined);
  down.pressed=false;
  assert.equal(pilot.flight()!.trim,0);
  assert.ok(pilot.isCentered());
  pilot.stop();
  assert.ok(!pilot.hasTrim());
});

test("optional pilot trim leaves shorter pads and road controllers usable",()=>{
  const {selected,controller}=install();
  const road=gameController("road");
  selected.buttons[12].pressed=true;
  road.start();
  assert.ok(!road.hasTrim());
  assert.equal(road.poll()!.trim,0);
  assert.ok(road.isCentered());
  road.stop();
  selected.buttons[12].pressed=false;
  controller.start();
  assert.ok(controller.hasTrim());
  assert.ok(controller.poll());
  selected.buttons[13].value=NaN;
  assert.equal(controller.poll(),undefined);
  assert.equal(controller.read(),"disconnected");
  selected.buttons.length=8;
  controller.start();
  assert.ok(!controller.hasTrim());
  assert.equal(controller.poll()!.trim,0);
  selected.buttons[4].pressed=true;
  assert.ok(controller.poll()!.down);
  controller.stop();
});

test("flight controllers ignore road ignition and neutral while centering and polling",()=>{
  const {controller,selected}=install();
  selected.buttons[2].pressed=selected.buttons[3].pressed=true;
  controller.start();
  const frame=controller.poll()!;
  assert.equal(controller.read(),"active");
  assert.ok(!frame.selectNeutral && !frame.ignition);
  selected.buttons[5].pressed=true;
  assert.ok(controller.poll()!.up);
  selected.buttons[2].pressed=selected.buttons[3].pressed=false;
  controller.poll();
  selected.buttons[2].pressed=selected.buttons[3].pressed=true;
  controller.poll();
  assert.ok(!frame.selectNeutral && !frame.ignition);
  controller.stop();
});

test("one road parking request per gamepad press and no carryover through the map",()=>{
  const {win,selected}=install();
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  let requests=0;
  win.addEventListener("engine:drive-input",e=>{
    if((e as CustomEvent).detail.parkingBrake==="toggle") {
      requests++;
      // An accepted change cuts power synchronously, before read returns.
      controls.cutPower();
    }
  });
  const press=(held:boolean)=>{
    selected.buttons[1].pressed=held;
    return controls.read();
  };
  touch.controller.start();
  press(true);
  assert.equal(requests,0);
  press(false);
  selected.buttons[6].value=.76;
  assert.equal(press(true).brake,75);
  for(let i=0;i<15;i++)press(true);
  assert.equal(requests,1);
  const close=touch.hold("map");
  press(false);
  press(true);
  close();
  selected.buttons[6].value=0;
  press(true);
  assert.equal(requests,1);
  press(false);
  selected.buttons[7].value=.52;
  selected.axes[0]=-.56;
  assert.deepEqual(press(true),{throttle:0,brake:0,steering:-.45,reset:false});
  assert.equal(requests,2);
  assert.equal(press(false).throttle,0);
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
  assert.deepEqual(controls.read(),{throttle:50,steering:-.45,brake:0,reset:false});
  selected.buttons[6].value=.76;
  assert.deepEqual(controls.read(),{throttle:0,steering:-.45,brake:75,reset:false});
  selected.buttons[4].pressed=true;
  controls.read();
  controls.read();
  assert.deepEqual(gears,['[data-group="trans"] [data-value="R"]']);
  assert.equal(controls.impact(),75);
  assert.deepEqual(controls.read(),{throttle:0,steering:-.45,brake:75,reset:false});
  assert.equal(gears.length,1);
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

test("contact on a hill retains the brake and cancels every previous request for gas",()=>{
  const {win}=install();
  Object.assign(globalThis,{HTMLElement:class {},HTMLInputElement:class {},
    HTMLTextAreaElement:class {},HTMLSelectElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const key=(key:string,up=false)=>win.dispatchEvent(
    Object.assign(new Event(up ? "keyup":"keydown"),{key,repeat:false}));
  const generation=touch.read().generation;
  key("w");
  touch.set("brake",84);
  for(let i=0;i<10;i++)assert.equal(controls.impact(),84);
  assert.equal(touch.read().generation,generation);
  assert.equal(controls.read().brake,84);
  touch.set("brake",26);
  assert.equal(controls.read().brake,26);
  touch.set("brake",0);
  assert.equal(controls.read().brake,0);
  assert.equal(controls.read().throttle,0);
  key("w",true);
  touch.throttleContact(true);
  touch.set("throttle",72);
  key("Shift");
  key("ArrowDown");
  assert.equal(controls.impact(),32);
  assert.equal(controls.read().brake,32);
  key("Shift",true);
  assert.equal(controls.read().brake,100);
  key("ArrowDown",true);
  touch.set("throttle",99);
  assert.equal(controls.read().throttle,0);
  touch.throttleContact(false);
  assert.equal(controls.read().brake,0);
  controls.dispose();
});

test("a braking thumb can lift after contact but cannot slide straight into power",()=>{
  install();
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  touch.moveStick(.27,1);
  assert.equal(controls.impact(),100);
  assert.equal(controls.read().brake,100);
  touch.moveStick(.5,0);
  assert.equal(controls.read().brake,0);
  assert.equal(controls.read().throttle,0);
  touch.releaseStick();
  touch.moveStick(.5,0);
  assert.equal(controls.read().throttle,100);
  controls.clear();
  assert.equal(controls.read().throttle,0);
  controls.dispose();
});

test("a brake tap between frames cancels latched gas and locks a held stick until lift",()=>{
  const {win}=install();
  Object.assign(globalThis,{HTMLElement:class {},HTMLInputElement:class {},
    HTMLTextAreaElement:class {},HTMLSelectElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const tap=(key:string)=>{
    for(const type of ["keydown","keyup"])win.dispatchEvent(Object.assign(new Event(type),{key,repeat:false}));
  };
  for(const key of ["s","ArrowDown"]) {
    for(const relativeThrottle of [false,true]) {
      touch.configure({...roadDefaults,holdThrottle:true,relativeThrottle});
      touch.set("steering",.46);
      touch.throttleContact(true);
      touch.set("throttle",55);
      touch.throttleContact(false);
      assert.equal(controls.read().throttle,55);
      tap(key);
      assert.equal(touch.command().throttle,0);
      assert.deepEqual(controls.read(),{throttle:0,steering:.46,brake:0,reset:false});
    }
    touch.configure({...roadDefaults,joystick:true});
    touch.moveStick(1,0);
    assert.equal(controls.read().throttle,100);
    tap(key);
    touch.moveStick(0,0);
    assert.deepEqual(controls.read(),{throttle:0,steering:-1,brake:0,reset:false});
    touch.releaseStick();
    touch.moveStick(.5,0);
    assert.equal(controls.read().throttle,100);
    touch.releaseStick();
  }
  controls.dispose();
});

test("road indicators follow the combined command without latching keyboard pressure",()=>{
  const {win}=install();
  Object.assign(globalThis,{HTMLElement:class {},HTMLInputElement:class {},
    HTMLTextAreaElement:class {},HTMLSelectElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const key=(key:string,up=false)=>win.dispatchEvent(
    Object.assign(new Event(up ? "keyup":"keydown"),{key,repeat:false}));
  const expect=(throttle:number,brake:number,steering:number)=>{
    assert.deepEqual(controls.read(),{throttle,brake,steering,reset:false});
    assert.deepEqual(touch.command(),{...touch.read(),throttle,brake,steering});
  };
  touch.set("steering",.21);
  touch.set("throttle",18);
  key("Shift");key("w");key("a");
  expect(30,0,-.5);
  assert.equal(touch.read().throttle,18);
  assert.equal(touch.read().steering,.21);
  const display=touch.command();
  for(let n=0;n<10;n++)controls.read();
  assert.equal(touch.command(),display);
  touch.set("throttle",56);
  expect(56,0,-.5);
  key("a",true);
  key("s");
  expect(0,32,.21);
  assert.equal(touch.read().throttle,0);
  touch.set("brake",74);
  expect(0,74,.21);
  key("s",true);
  expect(0,74,.21);
  touch.set("brake",0);
  expect(30,0,.21);
  controls.cutPower();
  expect(0,0,.21);
  assert.equal(touch.command(),touch.read());
  key("ArrowUp");
  key("ArrowRight");
  const close=touch.hold("map");
  assert.equal(controls.read().brake,100);
  close();
  expect(0,0,0);
  key("w");
  controls.impact();
  expect(0,0,0);
  key("a");
  controls.dispose();
  assert.equal(touch.command(),touch.read());
  assert.equal(touch.command().steering,0);
});

test("keyboard steering can cover a trigger or a stick without changing its position",()=>{
  const {win,selected}=install();
  Object.assign(globalThis,{HTMLElement:class {},HTMLInputElement:class {},
    HTMLTextAreaElement:class {},HTMLSelectElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  touch.controller.start();
  controls.read();
  selected.axes[0]=-.56;
  selected.buttons[7].value=.52;
  win.dispatchEvent(Object.assign(new Event("keydown"),{key:"d"}));
  assert.deepEqual(controls.read(),{throttle:50,steering:1,brake:0,reset:false});
  assert.equal(touch.command().steering,1);
  assert.equal(touch.read().steering,-.45);
  win.dispatchEvent(Object.assign(new Event("keyup"),{key:"d"}));
  assert.equal(touch.command().steering,-.45);
  touch.moveStick(.35,.2);
  const stick=touch.read();
  win.dispatchEvent(Object.assign(new Event("keydown"),{key:"a"}));
  assert.equal(touch.command().steering,-1);
  assert.equal(touch.command().throttle,stick.throttle);
  win.dispatchEvent(Object.assign(new Event("keyup"),{key:"a"}));
  assert.equal(touch.command(),stick);
  controls.dispose();
});

test("fine brake and clutch stay held during shifted manual gear shortcuts",()=>{
  const {win}=install();
  Object.assign(globalThis,{HTMLElement:class {},HTMLInputElement:class {},HTMLTextAreaElement:class {},
    HTMLSelectElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true,manual:()=>true});
  const commands:unknown[]=[];
  win.addEventListener("engine:shift",e=>commands.push((e as CustomEvent).detail));
  const press=(code:string,key:string,extra={})=>win.dispatchEvent(
    Object.assign(new Event("keydown"),{code,key,shiftKey:true,...extra}));
  press("ShiftRight","Shift");
  press("KeyS","S");
  press("KeyQ","Q");
  press("Period",">");
  press("Period",">",{repeat:true});
  press("Comma","<");
  for(const [n,key] of [...")!@#$%^&"].entries())press("Digit"+n,key);
  assert.deepEqual(commands,["press","up","down",0,1,2,3,4,5,6,7]);
  assert.equal(controls.read().brake,32);
  commands.length=0;
  // Preserve literal layout mappings and leave browser shortcuts alone.
  press("Period",",");
  press("Digit4","5");
  press("Digit1","!",{shiftKey:false});
  press("Digit2","@",{ctrlKey:true});
  press("Period",">",{altKey:true});
  press("Comma","<",{metaKey:true});
  press("Digit8","*");
  assert.deepEqual(commands,["down",5]);
  controls.dispose();
});

test("automatic gear numbers remain available with the left Shift held",()=>{
  const {win,doc}=install();
  const selectors:string[]=[];
  Object.assign(globalThis,{HTMLElement:class {},HTMLInputElement:class {},HTMLTextAreaElement:class {},
    HTMLSelectElement:class {}});
  Object.assign(doc,{querySelector:(selector:string)=>({click:()=>selectors.push(selector)})});
  const controls=createDriveControls({touch:roadPad(),isEnabled:()=>true});
  for(const [code,key] of [["ShiftLeft","Shift"],["Digit1","!"],["Digit2","@"],["Digit3","#"],["Digit4","$"]])
    win.dispatchEvent(Object.assign(new Event("keydown"),{code,key,shiftKey:true}));
  assert.deepEqual(selectors,["R","N","D"].map(gear=>'[data-group="trans"] [data-value="'+gear+'"]'));
  controls.dispose();
});

test("releasing one Shift key keeps fine gas, brake and steering until both lift",()=>{
  const {win}=install();
  Object.assign(globalThis,{HTMLElement:class {}, HTMLInputElement:class {}, HTMLTextAreaElement:class {},
    HTMLSelectElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const key=(key:string,code:string,up=false,repeat=false)=>win.dispatchEvent(
    Object.assign(new Event(up ? "keyup":"keydown"),{key,code,repeat}));
  for (const side of ["Left","Right"]) {
    const other=side==="Left"?"Right":"Left";
    key("w","KeyW");
    key("a","KeyA");
    key("Shift","Shift"+side);
    key("Shift","Shift"+other);
    key("Shift","Shift"+side,true);
    assert.deepEqual(controls.read(),{throttle:30,steering:-.5,brake:0,reset:false});
    key("s","KeyS");
    assert.deepEqual(controls.read(),{throttle:0,steering:-.5,brake:32,reset:false});
    key("Shift","Shift"+other,true);
    assert.deepEqual(controls.read(),{throttle:0,steering:-1,brake:100,reset:false});
    key("s","KeyS",true);
    assert.equal(controls.read().throttle,100);
    key("Shift","Shift"+side);
    touch.hold("map")();
    key("Shift","Shift"+side,false,true);
    key("w","KeyW",false,true);
    assert.equal(controls.read().throttle,0);
    key("w","KeyW");
    assert.equal(controls.read().throttle,100);
    controls.clear();
  }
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

test("a city walk pauses the selected gamepad and requires fresh input back in the car",()=>{
  const {selected,count,win}=install();
  const touch=roadPad();
  let inCar=true;
  const controls=createDriveControls({touch,isEnabled:()=>inCar});
  const idle={throttle:0,brake:0,steering:0,reset:false};
  touch.controller.start();
  controls.read();
  selected.axes[0]=.62;
  selected.buttons[7].value=1;
  assert.equal(controls.read().throttle,100);
  inCar=false;
  controls.changeSeat();
  const reads=count();
  selected.buttons[3].pressed=true;
  assert.deepEqual(controls.read(),{...idle,brake:100});
  assert.equal(count(),reads);
  assert.equal(touch.controller.read(),"centering");
  inCar=true;
  controls.changeSeat();
  assert.deepEqual(controls.read(),idle);
  selected.buttons[7].value=selected.axes[0]=0;
  assert.deepEqual(controls.read(),idle);
  assert.equal(touch.controller.read(),"centering");
  selected.buttons[3].pressed=false;
  assert.deepEqual(controls.read(),idle);
  assert.equal(touch.controller.read(),"active");
  selected.buttons[7].value=.76;
  assert.equal(controls.read().throttle,75);
  inCar=false;
  controls.changeSeat();
  win.dispatchEvent(new Event("blur"));
  inCar=true;
  controls.changeSeat();
  assert.equal(touch.controller.read(),"off");
  assert.deepEqual(controls.read(),idle);
  controls.dispose();
});

test("closing the city map on a grade hands an applied brake back to the same driver",()=>{
  const {selected}=install();
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  touch.controller.start();
  controls.read();
  selected.buttons[6].value=.76;
  assert.equal(controls.read().brake,75);
  const close=touch.hold("map");
  assert.equal(controls.read().brake,100);
  selected.buttons[6].value=.52;
  close();
  assert.deepEqual(controls.read(),{brake:50,throttle:0,steering:0,reset:false});
  assert.equal(touch.controller.isCentered(),false);
  assert.equal(touch.controller.read(),"active");
  selected.buttons[6].value=0;
  selected.axes[0]=.6;
  assert.ok(controls.read().steering>0);
  selected.axes[0]=0;
  selected.buttons[6].value=.76;
  controls.read();
  const exit=touch.hold("map");
  selected.buttons[7].value=1;
  exit();
  assert.equal(controls.read().throttle,0);
  assert.equal(touch.controller.read(),"centering");
  selected.buttons[7].value=0;
  controls.read();
  assert.equal(touch.controller.read(),"centering");
  selected.buttons[6].value=0;
  controls.read();
  assert.ok(touch.controller.isCentered());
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
  for(const reason of ["map","picker","panel"] as const) {
    const exit=touch.hold(reason);
    selected.axes[0]=.84;
    selected.buttons[5].pressed=true;
    assert.equal(touch.controller.read(),"centering");
    assert.deepEqual(controls.read(),{brake:100,throttle:0,steering:0,reset:false});
    exit();
    assert.deepEqual(controls.read(),{brake:0,throttle:0,steering:0,reset:false});
    selected.axes[0]=selected.buttons[7].value=0;
    assert.equal(touch.poll(),undefined);
    assert.equal(touch.controller.read(),"centering");
    selected.buttons[5].pressed=false;
    assert.equal(touch.poll()?.up,false);
    assert.equal(touch.controller.read(),"active");
    selected.buttons[7].value=.76;
    assert.equal(controls.read().throttle,75);
  }
  const exit=touch.hold("map"),away=touch.hold("away");
  exit();
  assert.equal(controls.read().brake,100);
  away();
  assert.equal(touch.controller.read(),"off");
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

test("a power slider adjustment only rearms the gamepad throttle, including at idle",()=>{
  const {selected}=install();
  const pilot=pilotController();
  pilot.configure({...defaultFlightControls,gamepadZone:20});
  pilot.start();
  pilot.flight();
  selected.axes=[.6,-.6,0,-1];
  selected.buttons[7].value=.52;
  selected.buttons[0].value=.76;
  const active={...pilot.flight()!};
  assert.equal(active.lever,1);
  assert.ok(active.roll>.4 && active.pitch<-.4 && active.yaw>.4 && active.brake>.7);
  pilot.takePower();
  for(const y of [-1,-.6,.99,.21]){
    selected.axes[3]=y;
    assert.deepEqual(pilot.flight(),{...active,lever:0});
    assert.equal(pilot.read(),"active");
  }
  selected.buttons[5].pressed=true;
  assert.equal(pilot.flight()!.flaps,1);
  selected.axes[3]=.2;
  assert.ok(pilot.flight()!.lever===0);
  selected.axes[3]=1;
  assert.equal(pilot.flight()!.lever,-1);
  pilot.takePower();
  assert.equal(pilot.flight()!.lever,0);
  pilot.rearm();
  assert.equal(pilot.flight(),undefined);
  selected.axes.fill(0);
  for(const b of selected.buttons){b.value=0;b.pressed=false;}
  assert.ok(pilot.flight()!.lever===0);
  selected.axes[3]=-1;
  assert.equal(pilot.flight()!.lever,1);
  pilot.stop();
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

test("an unfocused car brakes until visible and focused, even across page restoration",()=>{
  const {doc,win,selected}=install();
  let focused=true;
  Object.assign(doc,{hasFocus:()=>focused});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const held={throttle:0,brake:100,steering:0,reset:false};
  const idle={...held,brake:0};
  touch.controller.start();
  controls.read();
  selected.buttons[7].value=1;
  assert.equal(controls.read().throttle,100);
  focused=false;
  win.dispatchEvent(new Event("blur"));
  assert.ok(touch.away());
  assert.deepEqual(controls.read(),held);
  assert.equal(touch.controller.read(),"off");
  doc.hidden=true;
  doc.dispatchEvent(new Event("visibilitychange"));
  win.dispatchEvent(new Event("pagehide"));
  touch.moveStick(0,0);
  touch.set("throttle",100);
  assert.deepEqual(controls.read(),held);
  focused=true;
  win.dispatchEvent(new Event("focus"));
  assert.deepEqual(controls.read(),held);
  doc.hidden=false;
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.deepEqual(controls.read(),idle);
  assert.equal(touch.away(),false);
  touch.set("throttle",40);
  assert.equal(controls.read().throttle,40);
  win.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(controls.read(),held);
  win.dispatchEvent(new Event("pageshow"));
  assert.deepEqual(controls.read(),idle);
  controls.dispose();
});

test("map, settings and background brake holds release independently and only affect Drive",()=>{
  const {doc,win}=install();
  Object.assign(doc,{hasFocus:()=>false});
  const touch=roadPad();
  let driving=false;
  const controls=createDriveControls({touch,isEnabled:()=>driving});
  win.dispatchEvent(new Event("blur"));
  assert.equal(touch.held(),false);
  win.dispatchEvent(new Event("focus"));
  driving=true;
  const close=touch.hold("map");
  doc.hidden=true;
  doc.dispatchEvent(new Event("visibilitychange"));
  doc.hidden=false;
  doc.dispatchEvent(new Event("visibilitychange"));
  close();
  assert.equal(controls.read().brake,100);
  const done=touch.hold("settings");
  win.dispatchEvent(new Event("focus"));
  assert.equal(controls.read().brake,100);
  done();
  assert.equal(controls.read().brake,0);
  win.dispatchEvent(new Event("blur"));
  assert.ok(touch.held());
  controls.dispose();
  assert.equal(touch.held(),false);
  win.dispatchEvent(new Event("blur"));
  assert.equal(touch.held(),false);
});

test("the engineering drawer holds the car between deliberate pedal gestures",()=>{
  const {win}=install();
  Object.assign(globalThis,{HTMLElement:class {},HTMLInputElement:class {},
    HTMLTextAreaElement:class {},HTMLSelectElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const key=(key:string,repeat=false)=>win.dispatchEvent(Object.assign(new Event("keydown"),{key,repeat}));
  const parked={throttle:0,brake:100,steering:0,reset:false};
  key("w"); key("r");
  touch.set("steering",1);
  touch.set("throttle",65);
  const close=touch.hold("panel");
  key("a");
  touch.set("throttle",100);
  touch.set("steering",1,"panel");
  touch.moveStick(1,0);
  assert.deepEqual(controls.read(),parked);
  touch.set("throttle",55,"panel");
  assert.deepEqual(controls.read(),{...parked,throttle:55,brake:0});
  touch.set("brake",27,"panel");
  assert.deepEqual(controls.read(),{...parked,brake:27});
  touch.set("brake",0,"panel");
  assert.deepEqual(controls.read(),parked);
  for(const reason of ["map","settings","away"] as const) {
    touch.set("throttle",36,"panel");
    const resume=touch.hold(reason);
    touch.set("throttle",83,"panel");
    assert.deepEqual(controls.read(),parked);
    resume();
    assert.deepEqual(controls.read(),parked);
  }
  touch.set("throttle",36,"panel");
  close();
  key("w",true);
  assert.deepEqual(controls.read(),{...parked,brake:0});
  key("w");
  assert.equal(controls.read().throttle,100);
  controls.dispose();
});

test("ignition off requires a fresh trigger squeeze or key press and keeps braking and steering",()=>{
  const {win,selected}=install();
  Object.assign(globalThis,{HTMLElement:class {},HTMLInputElement:class {},HTMLSelectElement:class {},HTMLTextAreaElement:class {}});
  const touch=roadPad();
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const key=(key:string,repeat=false)=>win.dispatchEvent(Object.assign(new Event("keydown"),{key,repeat}));
  touch.controller.start();
  controls.read();
  selected.axes[0]=.56;
  selected.buttons[7].value=.52;
  assert.equal(controls.read().throttle,50);
  key("w");
  key("ArrowUp");
  controls.cutPower();
  key("w",true);
  key("ArrowUp",true);
  selected.buttons[7].value=.75;
  assert.deepEqual(controls.read(),{steering:.45,throttle:0,brake:0,reset:false});
  selected.buttons[6].value=.76;
  controls.read();
  controls.cutPower();
  assert.equal(controls.read().brake,75);
  selected.buttons[6].value=0;
  assert.equal(controls.read().throttle,0);
  selected.buttons[7].value=.03;
  controls.read();
  controls.cutPower();
  selected.buttons[7].value=.52;
  assert.equal(controls.read().throttle,50);
  controls.cutPower();
  key("d");
  key("s");
  controls.cutPower();
  assert.deepEqual(controls.read(),{steering:1,throttle:0,brake:100,reset:false});
  win.dispatchEvent(Object.assign(new Event("keyup"),{key:"s"}));
  key("w");
  assert.equal(controls.read().throttle,100);
  controls.dispose();
});
