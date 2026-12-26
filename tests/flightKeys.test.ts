import {test} from "node:test";
import assert from "node:assert/strict";
import { advance, flyover, skyhawkPedals } from "../src/aircraft/flight";
import { flightKeys, flightShortcut } from "../src/aircraft/flightKeys";

test("slider arrows and native editing keys do not control either aircraft",()=>{
  class Element {
    isContentEditable=false;
    focused=false;
    matches() {return this.focused;}
  }
  class Input extends Element {type="range";}
  class Select extends Element {}
  class TextArea extends Element {}
  Object.assign(globalThis,{HTMLElement:Element,HTMLInputElement:Input,HTMLSelectElement:Select,HTMLTextAreaElement:TextArea});
  const range=new Input(), stage=new Element();
  const accepts=(code:string,target:Element,options={})=>flightShortcut({code,target,...options} as unknown as KeyboardEvent);
  for (const code of ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"]) {
    assert.equal(accepts(code,range),false);
    assert.equal(accepts(code,stage),true);
  }
  assert.ok(accepts("KeyW",range));
  range.type="text";
  for (const target of [new Select(),new TextArea(),range,Object.assign(new Element(),{isContentEditable:true})])
    assert.equal(accepts("KeyW",target),false);
  assert.equal(accepts("Space",Object.assign(new Element(),{focused:true})),false);
  for (const modifier of ["defaultPrevented","altKey","metaKey","ctrlKey"])
    assert.equal(accepts("KeyF",stage,{[modifier]:true}),false);
  assert.ok(accepts("KeyF",stage,{shiftKey:true}));
});

test("opening a chart drops captured flight inputs and repeated keys, preserving the aircraft",()=>{
  const keys=flightKeys();
  const s=flyover(260,-555);
  Object.assign(s,{stickX:.4,stickY:-.4,yawInput:.6,brakeInput:.3});
  for(const code of ["ArrowLeft","ArrowUp","KeyE","KeyW","KeyX","BracketRight"])
    assert.ok(keys.press(code,false));
  advance(s,keys.held,1/60);
  assert.ok(s.keyRoll && s.keyPitch && s.keyYaw);
  const saved={...s};
  keys.reset(s);
  assert.deepEqual(s,{...saved,stickX:0,stickY:0,yawInput:0,brakeInput:0,keyRoll:0,keyPitch:0,keyYaw:0,keyBrake:0});
  assert.equal(keys.held.size,0);
  for(const code of ["KeyW","KeyX","BracketRight","ArrowLeft"])assert.ok(!keys.press(code,true));
  advance(s,keys.held,1/60);
  assert.equal(s.throttle,saved.throttle);
  assert.ok(keys.press("KeyW",false));
  advance(s,keys.held,1/60);
  assert.ok(s.throttle>saved.throttle);
});

test("Skyhawk pedals show pilot commands and preserve the individual slider settings",()=>{
  const keys=flightKeys();
  const s=flyover(260,-555);
  Object.assign(s,{rudderHeld:true,yawInput:-.6,brakeInput:.05});
  for(const key of ["KeyX","KeyE","ShiftLeft"])keys.press(key,false);
  for(let i=0;i<36;i++)advance(s,keys.held,1/60);
  const command=skyhawkPedals(s);
  assert.equal(command.brake,.3);
  assert.equal(Math.round(command.yaw*100),24);
  assert.equal(command.brakeInput,.05);
  assert.equal(command.yawInput,-.6);
  s.brakeInput=.8;
  assert.equal(skyhawkPedals(s).brake,.8);
  for(const key of ["KeyX","KeyE","ShiftLeft"])keys.release(key);
  for(let i=0;i<14;i++)advance(s,keys.held,1/60);
  assert.equal(skyhawkPedals(s).yaw,-.6);
  keys.reset(s);
  s.brake=true;
  s.stickX=1;
  advance(s,keys.held,1/60);
  assert.deepEqual(skyhawkPedals(s),{brake:0,yaw:0,held:false,yawInput:0,brakeInput:0});
});

test("the Skyhawk keeps a shared key axis until both keys are up and allows deliberate trim repeat",()=>{
  const keys=flightKeys();
  keys.press("KeyA",false);
  keys.press("ArrowLeft",false);
  keys.release("KeyA");
  assert.ok(keys.held.has("left"));
  keys.release("ArrowLeft");
  assert.ok(!keys.held.has("left"));
  assert.ok(keys.press("BracketLeft",false));
  assert.ok(keys.press("BracketLeft",true));
  keys.release("BracketLeft");
  assert.ok(!keys.press("BracketLeft",true));
  assert.ok(!keys.press("Escape",false));
});
