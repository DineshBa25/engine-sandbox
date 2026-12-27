import {test} from "node:test";
import assert from "node:assert/strict";
import {knots} from "../src/aircraft/flight";
import {advanceJet,enginePrompt,jetFlight,startParkedEngines,sticks} from "../src/aircraft/jet/flight";
import {applyJetSwitch} from "../src/aircraft/jet/inputs";
import {noseStation,onJetPavement,taxiCue,taxiSteering} from "../src/aircraft/jet/taxi";
import {exits,jetStand,taxi} from "../src/aircraft/taxiways";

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

test("J1 pushback holds on request, tracks the tow pin and waits for the brake before disconnect",()=>{
  const s=jetFlight("stand"),t=s.tug!;
  const c=sticks();
  assert.ok(s.brake && s.engines.every(e=>!e.enabled && !e.lit && !e.n1 && !e.n2));
  assert.equal(s.flaps,0);
  assert.equal(t.phase,"ready");
  assert.equal(applyJetSwitch(s,"KeyV"),false);
  assert.equal(applyJetSwitch(s,"Digit2"),false);
  assert.equal(enginePrompt(s),undefined);
  assert.ok(applyJetSwitch(s,"KeyB"));
  assert.ok(!s.brake);
  advanceJet(s,{...c,throttle:1,yaw:1},16);
  assert.equal(s.throttle,0);
  assert.ok(s.steer<0 && s.groundRoll<0 && s.noseRoll<s.groundRoll);
  advanceJet(s,{...c,brakes:1},4);
  assert.equal(t.phase,"hold");
  const stopped=[s.x,s.z,s.heading];
  advanceJet(s,c,2);
  assert.deepEqual([s.x,s.z,s.heading],stopped);
  assert.ok(applyJetSwitch(s,"KeyB"));
  for(let i=0;i<450;i++){
    const x=t.x,z=t.z;
    advanceJet(s,c,.1);
    assert.equal(s.failed,"");
    assert.ok(Math.hypot(t.x-x,t.z-z)*36<5);
    assert.ok(Math.abs(t.x-s.x-noseStation*Math.cos(s.heading))<1e-6);
    assert.ok(Math.abs(t.z-s.z-noseStation*Math.sin(s.heading))<1e-6);
  }
  assert.equal(t.phase,"set");
  assert.equal(s.speed,0);
  assert.equal(s.heading,Math.PI);
  assert.ok(Math.abs(s.z-taxi.parallel)<.01);
  assert.ok(applyJetSwitch(s,"KeyB"));
  assert.ok(s.brake && !applyJetSwitch(s,"KeyB"));
  startParkedEngines(s);
  assert.ok(s.engines.every(e=>!e.enabled));
  const fixed=[s.x,s.z,s.heading];
  advanceJet(s,c,28);
  assert.equal(t.phase,"clear");
  assert.ok(Math.abs(t.x-jetStand.x)>8 && t.z<taxi.parallel-25);
  assert.deepEqual([s.x,s.z,s.heading],fixed);
  startParkedEngines(s);
  advanceJet(s,c,40);
  assert.ok(s.engines.every(e=>e.lit && e.n1>20));
  assert.ok(applyJetSwitch(s,"KeyB"));
  advanceJet(s,c,30);
  assert.ok(s.x>fixed[0]+15 && taxiCue(s)?.startsWith("Taxi A"));
  assert.equal(s.failed,"");
});
