import assert from "node:assert/strict";
import test from "node:test";
import { leverPercent, leverPosition } from "../src/controls/analog";
import { advanceJet, enginePrompt, jetFlight, startParkedEngines, sticks } from "../src/aircraft/jet/flight";
import { hangarReadout } from "../src/aircraft/jet/hangarReadout";

test("a steady 738 keeps spinning while independent hangar displays wait for changed readings",()=>{
  const jet=jetFlight(),controls=sticks();
  const gauges=hangarReadout(),screens=hangarReadout();
  advanceJet(jet,controls,8);
  const {fanAngle,coreAngle}=jet.engines[0], fuel=jet.fuel;
  assert.ok(gauges.changed(jet) && screens.changed(jet));
  advanceJet(jet,controls,1.8);
  assert.notEqual(jet.engines[0].fanAngle,fanAngle);
  assert.notEqual(jet.engines[0].coreAngle,coreAngle);
  assert.ok(jet.fuel<fuel);
  assert.equal(gauges.changed(jet),false);
  assert.equal(screens.changed(jet),false);
  gauges.invalidate();
  assert.ok(gauges.changed(jet));
  assert.equal(screens.changed(jet),false);
  controls.throttle=1;
  advanceJet(jet,controls,.2);
  assert.ok(gauges.changed(jet) && screens.changed(jet));
});

test("both engine switches, light-off and each hangar reading can wake the panel",()=>{
  const jet=jetFlight(),display=hangarReadout();
  assert.ok(display.changed(jet));
  jet.throttle+=.01;
  assert.ok(display.changed(jet));
  for (const engine of jet.engines) {
    for (const key of ["enabled","lit"] as const) {
      engine[key]=!engine[key];
      assert.ok(display.changed(jet),key);
      assert.equal(display.changed(jet),false);
    }
    for (const key of ["n1","n2","egt","flow","thrust"] as const) {
      engine[key]+=key==="thrust" ? 100:key==="flow" || key==="egt" ? 1:.1;
      assert.ok(display.changed(jet),key);
      assert.equal(display.changed(jet),false);
    }
  }
});

test("the hangar gear reverses on its flight timer without overriding the runway interlock",()=>{
  const jet=jetFlight(),controls=sticks(),display=hangarReadout();
  advanceJet(jet,controls,8);
  display.changed(jet);
  jet.gearDown=false;
  advanceJet(jet,controls,3);
  assert.ok(Math.abs(jet.gear-.58)<1e-6 && display.changed(jet));
  jet.gearDown=true;
  advanceJet(jet,controls,1);
  assert.ok(Math.abs(jet.gear-.715)<1e-6 && display.changed(jet));
  jet.gearDown=false;
  advanceJet(jet,controls,6);
  assert.equal(jet.gear,0);
  const flight=jetFlight("runway",jet);
  assert.ok(flight.gearDown && flight.gear===1);
  flight.gearDown=false;
  advanceJet(flight,controls,3);
  assert.equal(flight.gear,1);
});

test("the flap meter settles even when the last fraction rounds to the target",()=>{
  const jet=jetFlight(),display=hangarReadout();
  assert.ok(display.changed(jet));
  jet.flaps=5;
  for(const angle of [0,2,4.99,5]){
    jet.flapAngle=angle;
    assert.ok(display.changed(jet));
    assert.equal(display.changed(jet),false);
  }
});

test("the leading-edge meter keeps moving after the trailing edge reaches Flaps 1",()=>{
  const jet=jetFlight(),controls=sticks(),display=hangarReadout();
  jet.flaps=1;
  advanceJet(jet,controls,1);
  assert.equal(jet.flapAngle,1);
  assert.ok(jet.leading>0 && jet.leading<1);
  assert.ok(display.changed(jet));
  advanceJet(jet,controls,2);
  assert.equal(jet.leading,1);
  assert.ok(display.changed(jet));
  assert.equal(display.changed(jet),false);
});

test("only true idle reads zero and permits a parked 738 start",()=>{
  const jet=jetFlight("runway");
  for(const engine of jet.engines)engine.enabled=false;
  advanceJet(jet,{...sticks(),throttle:.25},.04);
  assert.ok(Math.abs(jet.throttle*100-.312)<1e-6);
  assert.equal(Math.round(jet.throttle*100),0);
  assert.equal(leverPercent(jet.throttle*100),"<1");
  assert.equal(enginePrompt(jet)?.text,"Idle thrust");
  startParkedEngines(jet);
  assert.ok(jet.engines.every(e=>!e.enabled));
  jet.throttle=leverPosition(1,-22,112)/100;
  assert.equal(leverPercent(jet.throttle*100),0);
  assert.ok(enginePrompt(jet)?.start);
  startParkedEngines(jet);
  assert.ok(jet.engines.every(e=>e.enabled));
});

test("the hangar tracks transitions between zero, fractional thrust and one percent",()=>{
  const s=jetFlight(),display=hangarReadout();
  for(const [percent,changed] of [[0,true],[.001,true],[.8,false],[1,true],[1.4,false],[.9,true],[0,true]] as const) {
    s.throttle=percent/100;
    assert.equal(display.changed(s),changed);
  }
  assert.deepEqual([0,.001,.75,.999,1,1.499,1.51,67.86,100].map(leverPercent),[0,"<1","<1","<1",1,1,2,68,100]);
});

test("repeat visits repaint the hangar and every flight sample remains live",()=>{
  const display=hangarReadout(),hangar=jetFlight();
  assert.ok(display.changed(hangar));
  assert.equal(display.changed(hangar),false);
  assert.ok(display.changed(jetFlight()));
  for (const start of ["runway","departure","city","final"] as const) {
    const jet=jetFlight(start);
    assert.ok(display.changed(jet) && display.changed(jet));
  }
  assert.ok(display.changed(hangar));
});
