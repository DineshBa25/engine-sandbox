import {test} from "node:test";
import assert from "node:assert/strict";
import {createAudioEngine} from "../src/engineAudio";

test("audio stays dormant at startup and releases exactly one graph on vehicle swap",()=>{
  let created=0, closed=0, stopped=0;
  const sink:any=new Proxy(()=>sink,{get:(_,key)=>{
    if (key==="state") return "running";
    if (key==="length" || key==="currentTime") return 0;
    if (key==="close") return async()=>{closed++;};
    if (key==="stop") return (when?:number)=>{if (when===undefined) stopped++;};
    return sink;
  }});
  globalThis.window=Object.assign(new EventTarget(),{
    AudioContext:class {constructor(){created++;return sink;}},
  }) as unknown as Window & typeof globalThis;
  const audio=createAudioEngine();
  audio.cancelStartup();
  audio.update({rpm:0,cylinders:4,running:false,throttle:0,volume:0,audioMode:"SYNTH",
    resonance:0,rumble:0,growl:0,burble:0,dirt:0,noise:0,combustion:0,exhaust:""});
  assert.equal(created,0);
  audio.triggerStartup(.45,.75,.9);
  audio.cancelStartup();
  audio.cancelStartup();
  assert.equal(stopped,7);
  audio.resume();
  assert.equal(created,1);
  assert.equal(closed,0);
  audio.dispose();
  audio.dispose();
  audio.resume();
  assert.equal(created,1);
  assert.equal(closed,1);
});

test("missing or blocked audio output cannot prevent a drive",()=>{
  Object.assign(globalThis,{window:{}});
  const silent=createAudioEngine();
  silent.triggerStartup(.45,.75,.9);
  silent.dispose();
  let attempts=0;
  Object.assign(window,{AudioContext:class { constructor(){ attempts++; throw new Error("busy"); } }});
  const audio=createAudioEngine();
  audio.triggerStartup(.45,.75,.9);
  audio.resume();
  audio.dispose();
  assert.equal(attempts,1);
});
