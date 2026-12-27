import {test} from "node:test";
import assert from "node:assert/strict";
import {rollingLevels,type TireContact} from "../src/city/tireSound";

const sedan:TireContact={speed:20,radius:.322,lateral:0,slip:0,brake:0,bump:0,gravel:false,cabin:false};
test("rolling sound follows the wheels on lift, through reverse and down to rest",()=>{
  const dry=rollingLevels(sedan,0);
  const stop=rollingLevels({...sedan,speed:0,brake:1,slip:.4,bump:.81,gravel:true},1);
  for(const k of ["low","wind","tread","spray","stones","squeal","bump"] as const)assert.equal(stop[k],0);
  assert.deepEqual(rollingLevels({...sedan,speed:-20},0),dry);
  const fast=rollingLevels({...sedan,speed:30},0);
  assert.ok(fast.tread>dry.tread && fast.wind>2*dry.wind);
  assert.equal(dry.spray+dry.stones+dry.squeal+dry.bump,0);
  const truck=rollingLevels({...sedan,radius:.45},0);
  assert.ok(truck.cavity<dry.cavity && truck.low>dry.low);
});

test("rumble strip pitch follows distance along the grooves in either gear",()=>{
  const crossing={...sedan,speed:15.24,grooves:{right:1,left:0,alignment:1}};
  const v=rollingLevels(crossing,1);
  assert.ok(v.side>0 && v.rumble>0 && Math.abs(v.impacts-50)<1e-6);
  assert.deepEqual(rollingLevels({...crossing,speed:-15.24},1),v);
  for(const contact of [{speed:0},{gravel:true},{grooves:{...crossing.grooves,alignment:0}}]) {
    assert.equal(rollingLevels({...crossing,...contact},0).rumble,0);
  }
});

test("wetness, slip, weight transfer and suspension compression affect separate layers",()=>{
  const side=rollingLevels({...sedan,lateral:6,slip:.11},0);
  const wet=rollingLevels({...sedan,lateral:-6,slip:.11},1);
  assert.ok(side.squeal>wet.squeal && wet.spray>0);
  assert.equal(wet.pan,-side.pan);
  const pass=rollingLevels({...sedan,gravel:true,bump:.62,slip:.2},.4);
  assert.ok(pass.stones>0 && pass.bump>0 && pass.squeal===0);
  const easy=rollingLevels({...sedan,brake:.3},0);
  const stop=rollingLevels({...sedan,brake:.97},0);
  assert.ok(stop.squeal>easy.squeal && easy.squeal===0);
});
