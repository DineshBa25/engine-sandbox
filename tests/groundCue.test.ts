import assert from "node:assert/strict";
import { test } from "node:test";
import { groundCue } from "../src/aircraft/groundCue";
import { shortFinal } from "../src/aircraft/flight";
import { jetFlight, vRotate } from "../src/aircraft/jet/flight";

test("the flare and braking roll cannot prompt another rotation at idle",()=>{
  for(const [aircraft,speed] of [[shortFinal(),55],[jetFlight("final"),vRotate]] as const){
    const s={...aircraft,ias:speed+4,landingTime:0,height:0};
    assert.equal(groundCue(s,0,speed),"Rollout");
    s.ias=speed-10;
    assert.equal(groundCue(s,.12,speed),"Rollout");
    s.ias=9;
    assert.equal(groundCue(s,.25,speed),"Taxi");
  }
});

test("takeoff guidance returns on a touch-and-go with power applied",()=>{
  const s={ias:45,landingTime:21};
  assert.equal(groundCue(s,.75,55),"Rotate 55 kt");
  s.ias=56;
  assert.equal(groundCue(s,1,55),"Rotate");
  assert.equal(groundCue({...s,landingTime:-10},1,vRotate),"Rotate 131 kt");
});
