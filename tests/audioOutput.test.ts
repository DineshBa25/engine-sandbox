import {test} from "node:test";
import assert from "node:assert/strict";
import {audioOutput} from "../src/audioOutput";
import {streetAudio} from "../src/city/ambience";

test("missing or rejected output leaves sound off and a later gesture can retry",()=>{
  let attempts=0,closed=0,errors=0;
  const win=Object.assign(new EventTarget(),{AudioContext:undefined as unknown});
  Object.assign(globalThis,{window:win});
  const sound=audioOutput(()=>({name:"cockpit"}),()=>errors++);
  assert.equal(sound.current,undefined);
  assert.equal(sound.start(),undefined);
  win.AudioContext=class {constructor(){attempts++;throw Error("output busy");}};
  assert.equal(sound.start(),undefined);
  assert.equal(sound.current,undefined);
  assert.equal(errors,2);
  win.AudioContext=class {
    state="running";
    constructor(){attempts++;}
    async close(){closed++;}
  };
  const live=sound.start();
  assert.equal(live?.name,"cockpit");
  assert.equal(sound.start(),live);
  assert.equal(sound.current,live);
  assert.equal(attempts,2);
  sound.dispose();
  sound.dispose();
  assert.equal(closed,1);
  assert.equal(sound.current,undefined);
});

test("partially constructed graphs close even when the browser rejects close",async()=>{
  let closed=0,errors=0;
  Object.assign(globalThis,{window:{webkitAudioContext:class {
    state="running";
    async close(){closed++;throw Error("already released");}
  }}});
  const sound=audioOutput(()=>{throw Error("unsupported panner");},()=>errors++);
  assert.equal(sound.start(),undefined);
  assert.equal(sound.current,undefined);
  await Promise.resolve();
  assert.equal(errors,1);
  assert.equal(closed,1);
});

test("a suspended graph resumes once and late rejections do not mute the replacement",async()=>{
  let closed=0,errors=0;
  const failures:Array<()=>void>=[];
  Object.assign(globalThis,{window:{AudioContext:class {
    state="suspended";
    resume(){return new Promise<void>((_,reject)=>failures.push(()=>reject(Error("blocked"))));}
    async close(){closed++;}
  }}});
  const sound=audioOutput(()=>({}),()=>errors++);
  const old=sound.start();
  assert.equal(sound.start(),old);
  assert.equal(failures.length,1);
  sound.dispose();
  const replacement=sound.start();
  failures[0]();
  await Promise.resolve();
  assert.equal(sound.current,replacement);
  assert.equal(closed,1);
  assert.equal(errors,0);
  failures[1]();
  await Promise.resolve();
  assert.equal(sound.current,undefined);
  assert.equal(closed,2);
  assert.equal(errors,1);
});

test("synchronous resume failures and interrupted close calls cannot escape into the flight controls",()=>{
  let closed=0,errors=0;
  Object.assign(globalThis,{window:{AudioContext:class {
    state="suspended";
    resume(){throw Error("denied");}
    close(){closed++;throw Error("device gone");}
  }}});
  const sound=audioOutput(()=>({}),()=>errors++);
  assert.equal(sound.start(),undefined);
  assert.equal(sound.current,undefined);
  assert.equal(errors,1);
  assert.equal(closed,1);
});

test("a device interruption can resume without replacing the graph or closing twice",async()=>{
  let resumed=0, closed=0, releases=0;
  Object.assign(globalThis,{window:{AudioContext:class {
    state="interrupted";
    async resume(){resumed++;this.state="running";}
    async close(){closed++;}
  }}});
  const audio=audioOutput(()=>({}),()=>assert.fail(),()=>{releases++;throw Error("already stopped");});
  const original=audio.start();
  await Promise.resolve();
  assert.equal(resumed,1);
  assert.equal(audio.start(),original);
  audio.dispose();
  audio.dispose();
  assert.deepEqual([closed,releases],[1,1]);
});

test("a blocked street soundscape waits for unmute and removes its listener on disposal",()=>{
  let attempts=0;
  const win=Object.assign(new EventTarget(),{AudioContext:class {
    constructor(){attempts++;throw Error("audio disabled");}
  }});
  Object.assign(globalThis,{window:win,document:new EventTarget()});
  const street=streetAudio();
  assert.equal(attempts,0);
  win.dispatchEvent(new Event("pointerdown"));
  win.dispatchEvent(new Event("keydown"));
  win.dispatchEvent(new Event("pointerdown"));
  assert.equal(attempts,1);
  assert.equal(street.current,undefined);
  win.dispatchEvent(new Event("engine:unmute"));
  win.dispatchEvent(new Event("pointerdown"));
  assert.equal(attempts,2);
  street.dispose();
  win.dispatchEvent(new Event("engine:unmute"));
  const next=streetAudio();
  next.dispose();
  win.dispatchEvent(new Event("pointerdown"));
  win.dispatchEvent(new Event("engine:unmute"));
  assert.equal(attempts,2);
});
