import assert from "node:assert/strict";
import {test} from "node:test";
import {flightClock} from "../src/aircraft/flightClock";

function install(focused=true) {
  const win=new EventTarget();
  const doc=Object.assign(new EventTarget(),{hidden:false,focused,hasFocus:()=>doc.focused});
  Object.assign(globalThis,{window:win,document:doc});
  return {win,doc};
}

test("a visible but unfocused aircraft neither advances nor catches up on return",()=>{
  const {win,doc}=install();
  for(const limit of [.1,.125]) {
    let count=0;
    const clock=flightClock(limit,()=>count++);
    // Keep exact tick assertions independent of the host's fractional timestamp.
    const now=Math.ceil(performance.now())+1000;
    assert.equal(clock.tick(now),limit);
    assert.equal(clock.tick(now+16),.016);
    doc.focused=false;
    win.dispatchEvent(new Event("blur"));
    assert.ok(clock.away());
    assert.equal(clock.tick(now+1000),undefined);
    win.dispatchEvent(new Event("pagehide"));
    win.dispatchEvent(new Event("pageshow"));
    assert.equal(count,1);
    assert.equal(clock.tick(now+3000),undefined);
    doc.focused=true;
    win.dispatchEvent(new Event("focus"));
    assert.equal(clock.tick(now+60000),0);
    assert.equal(clock.tick(now+60016),.016);
    clock.dispose();
    win.dispatchEvent(new Event("blur"));
    assert.equal(count,1);
  }
});

test("a background launch waits for both visibility and focus",()=>{
  const {win,doc}=install(false);
  let count=0;
  const clock=flightClock(.1,()=>count++);
  assert.equal(clock.tick(1000),undefined);
  doc.hidden=true;
  doc.dispatchEvent(new Event("visibilitychange"));
  doc.focused=true;
  win.dispatchEvent(new Event("focus"));
  assert.ok(clock.away());
  doc.hidden=false;
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(clock.tick(2000),0);
  assert.equal(count,1);
  assert.equal(clock.tick(2024),.024);
  clock.dispose();
});
