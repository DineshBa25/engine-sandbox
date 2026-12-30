import assert from "node:assert/strict";
import {test} from "node:test";
import {bay,taxiExits} from "../src/aircraft/gannet";
import {Circuit} from "../src/aircraft/widebody/circuit";
import {landingOffer} from "../src/aircraft/widebody/circuitGuide";
import {flareHeight} from "../src/aircraft/widebody/flare";
import {glideGradient} from "../src/aircraft/widebody/ils";
import {groundTrack,knot} from "../src/aircraft/widebody/wind";

function approach(south:number){
  const s=new Circuit();
  s.motion.south=south;
  for(const wait of [9,82,42,180,55]){s.command();s.step(wait,1,1);}
  s.command();
  for(let i=0;i<600 && !s.canGoAround;i++)s.step(1,1,1);
  assert.ok(s.canGoAround && s.height>290);
  assert.equal(s.gear,1);
  assert.equal(s.highLift.flap,33);
  assert.ok(s.lever>.38 && s.lever<.46);
  return s;
}

test("27R is configured at 1,000 ft and holds approach speed after a calm handoff",()=>{
  const s=approach(0);
  s.takeControls();
  s.step(65);
  assert.ok(s.height>35 && s.height<90 && s.gear===1);
  assert.ok(Math.abs(s.airspeed/knot-140)<3);
});

test("guide landing recovers drift on either final and respects a later exit",()=>{
  for(const runway of ["09L","27R"] as const){
    const s=new Circuit(),east=runway==="09L";
    s.practice(true,east ? 10:-10,0,runway);
    const f=s.pilot!,exit=taxiExits[east ? 3:0];
    f.vacate.select(s,exit);
    s.step(2);
    f.inputs.roll=.13;f.inputs.pitch=east ? .09:-.09;
    s.step(1);
    f.inputs.roll=f.inputs.pitch=0;
    s.step(7);
    assert.ok(Math.abs(s.v)>5 && f.canRewind);
    const state=()=>[s.u,s.v,s.height,s.pitch,s.bank,s.yaw,s.speed,s.climbRate,s.gear,s.flaps,
      f.trim,f.throttle,f.vacate.exit,s.fuel.used,s.elapsed,...s.n1,groundTrack(s)];
    const before=state();
    assert.ok(s.beginLanding());
    assert.deepEqual(state(),before);
    assert.equal(s.caption,"Intercept · "+runway);
    assert.ok(!s.pilot && !s.goAround && !f.canRewind && !s.beginLanding());
    s.step(23,1,1);
    assert.equal(s.caption,"Approach · "+runway);
    assert.ok(Math.abs(s.v)<1 && s.canGoAround);
    const tracked=state();
    s.takeControls();
    assert.equal(s.pilot,f);
    assert.deepEqual(state(),tracked);
    assert.ok(s.beginLanding());
    for(let i=0;i<500 && s.height;i++)s.step(.1,1,1);
    assert.ok(f.touchdown && f.touchdown<320 && !f.failed && Math.abs(s.v)<2);
    assert.equal(f.vacate.exit,exit);
    s.step(220,1,1);
    assert.equal(s.phase,"clearRunway");
    assert.equal(s.u,exit);
  }
});

test("landing is optional and rechecks the current approach without resetting the pilot",()=>{
  const s=new Circuit();
  s.practice(true);
  const f=s.pilot!;
  assert.equal(landingOffer(s)?.reason,"");
  f.select(s,"KeyZ",true);
  assert.ok(!s.beginLanding());
  f.select(s,"KeyZ",true);
  s.v=bay.separation;
  assert.ok(!s.beginLanding());
  s.v=0;
  s.step(60);
  assert.ok(s.height<200*.3048 && s.canGoAround);
  const before=[s.u,s.height,s.elapsed,s.speed];
  assert.ok(!s.beginLanding() && f.canRewind && s.pilot===f);
  assert.deepEqual([s.u,s.height,s.elapsed,s.speed],before);
  assert.ok(s.beginGoAround() && !s.beginLanding());
});

test("A380 keeps its crab, track and thrust when the pilot takes a windy final",()=>{
  const s=approach(10);
  for(let i=0;i<600 && s.height>350*.3048;i++)s.step(.1,1,1);
  assert.ok(s.height>105 && s.height<107);
  const f=s.manual!;
  const state=()=>[s.u,s.v,s.yaw,s.pitch,s.bank,s.height,s.speed,s.climbRate,s.lever,...s.n1,groundTrack(s)];
  const before=state();
  assert.ok(!s.pilot && s.guide?.onFinal && !s.goAround);
  assert.ok(Math.abs(Math.cos(groundTrack(s).track))<.001 && Math.cos(s.yaw)>.06);
  s.takeControls();
  assert.equal(s.pilot,f);
  assert.deepEqual(state(),before);
  assert.equal(f.motion.south,10);
  f.inputs.flareAssist=true;
  for(let i=0;i<320 && s.height>flareHeight;i++)s.step(.1,1,1);
  assert.ok(Math.abs(s.v)<1 && Math.abs(s.airspeed/knot-138)<2);
  f.throttle=0;s.step(1,1,1);
  assert.ok(f.aligning && f.flareActive);
  s.step(5,1,1);
  assert.ok(!f.failed && f.touchdown && f.touchdown<330);
  assert.ok(Math.abs(s.v)<2 && s.u<bay.length-350 && s.u>bay.length-540);
});

test("the first windy circuit can land, vacate and return to B3 without a go-around",()=>{
  const s=approach(-10),f=s.manual!;
  assert.ok(Math.cos(s.yaw)<-.06);
  for(let i=0;i<210 && s.phase!=="clearRunway";i++)s.step(1,1,1);
  assert.equal(s.phase,"clearRunway");
  assert.ok(f.touchdown && f.touchdown<330 && !f.failed);
  assert.equal(s.u,bay.exit);
  assert.ok(!s.manual && !s.guide && !s.motion.lateral && !s.motion.slip);
  s.command();s.step(180,1,1);
  assert.equal(s.prompt,"Shut down");
  assert.equal(s.motion.south,-10);
});

test("Final 27R resolves headwind and tailwind along the same glide line",()=>{
  for(const east of [6,-6]){
    const s=new Circuit();s.practice(true,0,east);
    const ground=groundTrack(s);
    assert.ok(Math.abs(s.climbRate+ground.speed*glideGradient)<1e-8);
    assert.ok((s.speed-ground.speed)*east>0);
    const f=s.manual!;
    f.inputs.flareAssist=true;
    for(let i=0;i<750 && s.height>flareHeight;i++)s.step(.1);
    assert.ok(Math.abs(s.airspeed/knot-138)<2);
    f.throttle=0;
    for(let i=0;i<80 && s.height;i++)s.step(.1);
    assert.ok(f.touchdown && f.touchdown<330 && !f.failed);
    assert.ok(s.u<bay.length-350 && s.u>bay.length-540);
  }
});

test("09L practice reverses crab and headwind, and the left circuit recaptures the same course",()=>{
  for(const [south,east] of [[10,0],[-10,0],[0,6],[0,-6]]){
    const s=new Circuit();
    s.practice(true,south,east,"09L");
    const g=groundTrack(s);
    assert.equal(s.landingRunway,"09L");
    assert.ok(Math.abs(Math.sin(g.track)-1)<1e-8 && Math.abs(s.climbRate+g.speed*glideGradient)<1e-8);
    if(south)assert.ok(Math.cos(s.yaw)*south>0);
    if(east)assert.ok((g.speed-s.speed)*east>0);
    const f=s.pilot!;
    f.inputs.flareAssist=true;
    for(let i=0;i<800 && s.height>flareHeight;i++)s.step(.1);
    f.throttle=0;
    s.step(7);
    assert.ok(f.touchdown && f.touchdown<330 && s.u>350 && s.u<620 && Math.abs(s.v)<2);
  }
  const s=new Circuit();
  s.practice(true,-10,0,"09L");
  s.step(41);
  assert.ok(s.beginGoAround());
  assert.equal(s.caption,"Go-around · 09L");
  for(let i=0;i<600 && !s.canGoAround;i++)s.step(1);
  assert.ok(s.guide?.onFinal && s.canGoAround);
  assert.equal(s.landingRunway,"09L");
  assert.equal(s.manual?.vacate.name,"E3");
  const before=groundTrack(s);
  s.takeControls();
  assert.deepEqual(groundTrack(s),before);
  assert.ok(s.pilot && !s.guide && Math.sin(before.track)>.999);
});
