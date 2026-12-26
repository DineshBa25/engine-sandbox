import assert from "node:assert/strict";
import test from "node:test";
import { advanceJet, jetFlight, sticks } from "../src/aircraft/jet/flight";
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
