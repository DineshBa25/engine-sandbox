import {test} from "node:test";
import assert from "node:assert/strict";
import {createAudioEngine} from "../src/engineAudio";
import {roadSound} from "../src/engineVoice";

test("only a running engine coasts to rest after the stop button",()=>{
  let level=0;
  const ctx={
    currentTime:0,
    createGain:()=>({gain:{value:0,setTargetAtTime(v:number){level=v;}},connect(){},disconnect(){}}),
  } as unknown as AudioContext;
  const sound=roadSound(ctx,"integra");
  const input={rpm:210,cylinders:4,running:true,throttle:0,volume:.55,audioMode:"SYNTH" as const,
    resonance:.4,rumble:.7,growl:.5,burble:.6,dirt:.5,noise:.35,combustion:0,exhaust:"STOCK"};
  sound.update({...input,stage:"crank",firing:false});
  sound.cancelStartup();
  sound.update({...input,running:false});
  assert.equal(level,0);
  sound.update({...input,rpm:760});
  sound.cancelStartup();
  sound.update({...input,running:false});
  assert.ok(level>0);
  sound.update({...input,running:false,volume:0});
  assert.equal(level,0);
  sound.update({...input,running:false,rpm:60});
  assert.equal(level,0);
  sound.dispose();
});

test("audio stays dormant at startup and releases exactly one graph on vehicle swap",()=>{
  let created=0, closed=0, stopped=0;
  const sink:any=new Proxy(()=>sink,{get:(_,key)=>{
    if (key==="state") return "running";
    if (key==="sampleRate") return 48000;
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

test("explicit unmute retries failed engine output without restarting a disposed car",async()=>{
  let attempts=0,closed=0;
  const win={AudioContext:class {
    constructor(){
      attempts++;
      if(attempts===1)throw Error("busy");
      const sink:any=new Proxy(()=>sink,{get:(_,key)=>{
        if(key==="state")return attempts<4 ? "suspended":"running";
        if(key==="resume")return ()=>{
          if(attempts===2)throw Error("denied");
          return Promise.reject(Error("device disconnected"));
        };
        if(key==="sampleRate")return 44100;
        if(key==="length" || key==="currentTime")return 0;
        if(key==="close")return async()=>{closed++;};
        return sink;
      }});
      return sink;
    }
  }};
  Object.assign(globalThis,{window:win});
  const audio=createAudioEngine("sierra");
  audio.retry();
  assert.equal(attempts,0);
  audio.triggerStartup(.45,.75,.9);
  audio.resume();
  assert.equal(attempts,1);
  audio.retry();
  assert.deepEqual([attempts,closed],[2,1]);
  audio.retry();
  await Promise.resolve();
  audio.resume();
  assert.deepEqual([attempts,closed],[3,2]);
  audio.retry();
  audio.retry();
  audio.resume();
  assert.deepEqual([attempts,closed],[4,2]);
  audio.dispose();
  audio.retry();
  assert.deepEqual([attempts,closed],[4,3]);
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
