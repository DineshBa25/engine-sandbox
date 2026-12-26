import assert from "node:assert/strict";
import { test } from "node:test";
import { canTogglePark, groundCue } from "../src/aircraft/groundCue";
import { advance, depart, shortFinal } from "../src/aircraft/flight";
import { jetFlight, showRolloutControls, vRotate } from "../src/aircraft/jet/flight";

test("aircraft Park needs ground contact below three knots and can always be released",()=>{
  for(const airplane of [depart(),jetFlight("runway")]){
    for(const height of [0,.01,150]){
      for(const ias of [0,2.99,3,12,125]){
        const s={...airplane,height,ias,brake:false};
        assert.equal(canTogglePark(s),height===0 && ias<3);
        assert.equal(canTogglePark({...s,brake:true}),true);
      }
    }
  }
});

test("a rejected departure does not call for rotation or taxi at speed in either aircraft",()=>{
  for(const rotation of [55,vRotate]){
    const rolling={ias:rotation+1,landingTime:-20,pedal:.9};
    for(const power of [0,.15,1]) assert.equal(groundCue(rolling,power,rotation,"Pull up"),"Braking");
    rolling.pedal=0;
    assert.equal(groundCue(rolling,0,rotation),"Ground roll");
    assert.equal(groundCue(rolling,1,rotation,"Pull up"),"Pull up");
    rolling.ias=20;
    assert.equal(groundCue(rolling,.09,rotation),"Taxi");
  }
});

test("the Skyhawk cancels assisted rotation on either wheel brake but ignores airborne pedal input",()=>{
  for(const keyboard of [true,false]){
    const s={...depart(),speed:29,ias:56,brakeInput:keyboard ? 0:.3};
    advance(s,new Set(keyboard ? ["brakes"]:[]),1/60);
    assert.equal(s.autoClimb,false);
    assert.equal(s.elevator,0);
    assert.ok(s.pedal>0);
    s.brakeInput=0;
    advance(s,new Set(),1/60);
    assert.equal(s.autoClimb,false);
  }
  const airborne={...depart(),height:10,ias:72,speed:37,brakeInput:1};
  advance(airborne,new Set(),1/60);
  assert.ok(airborne.autoClimb);
});

test("spoilers and reverse are available after closing thrust at speed before a first landing",()=>{
  const s={...jetFlight("runway"),ias:59,brake:false};
  assert.ok(showRolloutControls(s));
  assert.ok(showRolloutControls({...s,throttle:.1}));
  assert.ok(!showRolloutControls({...s,throttle:.11}));
  assert.ok(!showRolloutControls({...s,height:.2}));
  assert.ok(!showRolloutControls({...s,ias:20}));
  assert.ok(showRolloutControls({...s,ias:10,reverse:true}));
  assert.ok(showRolloutControls({...s,ias:3,spoiler:true}));
  assert.ok(!showRolloutControls({...s,ias:2,spoiler:true}));
  assert.ok(showRolloutControls({...s,ias:8,landingTime:12,throttle:.15}));
  assert.ok(!showRolloutControls({...s,landingTime:12,throttle:.75}));
});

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
  const s={ias:45,landingTime:21,pedal:0};
  assert.equal(groundCue(s,.75,55),"Rotate 55 kt");
  s.ias=56;
  assert.equal(groundCue(s,1,55),"Rotate");
  assert.equal(groundCue({...s,landingTime:-10},1,vRotate),"Rotate 131 kt");
});
