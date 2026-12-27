import {test} from "node:test";
import assert from "node:assert/strict";
import {knots} from "../src/aircraft/flight";
import {advanceJet,jetFlight,sticks} from "../src/aircraft/jet/flight";
import {applyJetSwitch} from "../src/aircraft/jet/inputs";
import {noseStation,onJetPavement,taxiCue,taxiSteering} from "../src/aircraft/jet/taxi";
import {exits,jetStand} from "../src/aircraft/taxiways";

test("738 tiller assistance fades to pedal travel by 25 knots",()=>{
  const rad=Math.PI/180;
  assert.ok(Math.abs(taxiSteering(-1,0)+78*rad)<1e-7);
  assert.ok(Math.abs(taxiSteering(1,25/knots)-7*rad)<1e-7);
  assert.ok(taxiSteering(.1,0)<7*rad);
  assert.ok(taxiSteering(1,60/knots)<7*rad);
});

test("a taxi exit supports all three gears only at ground taxi speeds",()=>{
  for(const exit of exits){
    const s={...jetFlight("runway"),x:exit.x,z:-31,heading:Math.PI/2,speed:4};
    assert.ok(onJetPavement(s,true));
    assert.equal(taxiCue(s),"Taxi "+exit.name);
    assert.ok(!onJetPavement(s,false));
    assert.ok(!onJetPavement({...s,speed:30/knots},true));
    // The nose tire is on asphalt but the outboard main tire is over grass.
    assert.ok(!onJetPavement({...s,x:exit.x+7},true));
    assert.ok(!onJetPavement({...s,x:jetStand.x},true));
  }
});

for(const grip of [1,.74]){
  test("738 taxis from runway 36 to J1 and parks on "+(grip===1?"dry":"wet")+" pavement",()=>{
    const s=jetFlight("runway");
    function roll(seconds:number,yaw=0,brakes=0){
      advanceJet(s,{...sticks(),yaw,rudderHeld:!!yaw,brakes},seconds,grip);
      assert.equal(s.failed,"");
    }
    roll(1);
    s.brake=false;
    roll(45.7);
    roll(8.5,1);
    roll(13);
    assert.ok(s.noseRoll>s.groundRoll);
    roll(9.1,-1);
    roll(grip===1?39.6:39.5);
    roll(grip===1 ? .8:1.1,0,1);
    roll(5.2);
    roll(8.5,1);
    roll(5.2);
    roll(3,0,1);
    assert.equal(s.speed,0);
    assert.ok(Math.abs(s.x+noseStation*Math.cos(s.heading)-jetStand.x)<.5);
    assert.ok(Math.abs(s.z+noseStation*Math.sin(s.heading)-jetStand.stop)<.5);
    assert.equal(taxiCue(s),"J1 · Stop");
    applyJetSwitch(s,"KeyB");
    assert.equal(taxiCue(s),"J1 · Parked");
    assert.equal(taxiCue({...s,x:s.x+3}),"J1 · Align");
    assert.equal(taxiCue({...s,z:s.z-3}),"J1 · Past stop");
    assert.ok(!onJetPavement({...s,x:s.x+40},true));
  });
}
