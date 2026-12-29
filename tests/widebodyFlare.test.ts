import assert from "node:assert/strict";
import {test} from "node:test";
import {bay} from "../src/aircraft/gannet";
import {Circuit} from "../src/aircraft/widebody/circuit";
import {canAssist,flareHeight} from "../src/aircraft/widebody/flare";
import {HeightCalls} from "../src/aircraft/widebody/heightCalls";

test("manual A380 flare moves the elevators with a centred stick and keeps the pilot's rollout",()=>{
  for(const wind of [0,10,-10]){
    const s=new Circuit();
    s.practice(true,wind);
    const f=s.manual!;
    assert.equal(f.inputs.flareAssist,false);
    f.inputs.flareAssist=true;
    s.step(67,1,1);
    assert.ok(s.height>flareHeight && !f.flareActive);
    s.step(.3,1,1);
    assert.ok(!f.flareActive && f.cue(s)==="Idle · Flare");
    f.throttle=0;
    s.step(.6,1,1);
    assert.ok(f.flareActive && s.controls.elevators.effort>.09 && s.pitch>.045);
    assert.equal(f.cue(s),"Flare assist");
    assert.equal(f.inputs.pitch,0);
    assert.equal(f.aligning,!!wind);
    s.step(6,1,1);
    assert.ok(!f.flareActive && !f.failed && f.touchdown && f.touchdown>120 && f.touchdown<340);
    assert.ok(s.u<bay.length-350 && s.u>bay.length-620 && Math.abs(s.v)<1);
    assert.ok(!f.throttle && !f.inputs.brakes && !f.reverse && !f.park);
    f.rewind(s);
    assert.ok(s.height>flareHeight && !f.flareActive && f.inputs.flareAssist);
  }
});

test("flare assist checks runway, configuration and pilot takeover every step",()=>{
  const s=new Circuit();
  s.practice(true);
  s.step(67.5);
  const f=s.manual!;
  f.throttle=0;
  assert.ok(!canAssist(s));
  f.inputs.flareAssist=true;
  for(const v of [0,bay.separation])for(const west of [true,false]){
    s.v=v;s.yaw=(west ? 1:-1)*Math.PI/2;s.u=west ? bay.length-200:200;
    assert.ok(canAssist(s));
  }
  s.yaw=Math.PI/2;s.u=300;
  assert.ok(!canAssist(s));
  s.u=bay.length-200;s.v=bay.width/2;
  assert.ok(!canAssist(s));
  s.v=0;
  for(const key of ["pitch","roll","throttle"] as const){
    f.inputs[key]=.15;
    assert.ok(!canAssist(s));
    f.inputs[key]=0;
  }
  f.gearDown=false;
  assert.ok(!canAssist(s));
  f.gearDown=true;
  s.step(.2);
  assert.ok(f.flareActive);
  f.inputs.pitch=-.1;s.step(.05);
  assert.ok(!f.flareActive);
  f.inputs.pitch=0;f.throttle=1;s.step(.05);
  assert.ok(!f.flareActive);
});

test("height calls follow descent once, use idle at twenty feet and discard skipped or rewound audio",()=>{
  const s=new Circuit(),calls=new HeightCalls();
  s.practice(true);
  function at(feet:number){
    s.elapsed+=.1;s.height=feet*.3048;
    return calls.update(s);
  }
  assert.deepEqual([110,100,98,50,40,41,39,30,20,10,5].map(at),
    [undefined,100,undefined,50,40,undefined,undefined,30,"retard",10,5]);
  s.elapsed=0;s.manual!.throttle=0;
  assert.deepEqual([110,49,18,17].map(at),[undefined,50,20,undefined]);
  s.climbRate=2;
  assert.equal(at(10),undefined);
  // Full thrust on a late go-around, still sinking through 20 ft.
  s.climbRate=-2;
  s.manual!.throttle=1;
  assert.deepEqual([35,30,20].map(at),[undefined,undefined,undefined]);
  assert.notEqual(s.manual!.cue(s),"Idle · Flare");
});
