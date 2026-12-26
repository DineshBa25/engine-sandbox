import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, newFlight, type Control } from "../src/aircraft/flight";
import { needsFlightReadout } from "../src/aircraft/flightReadout";

test("hangar time alone never republishes a stationary instrument panel",()=>{
  const s=newFlight(),keys=new Set<Control>();
  advance(s,keys,1/60);
  const last={...s};
  for(let i=0;i<300;i++) {
    advance(s,keys,1/60);
    assert.equal(needsFlightReadout(s,last),false);
  }
  assert.ok(s.elapsed>last.elapsed+4);
  for(const key of ["more","yawLeft","right","up","brakes"] as const) {
    const moving={...s};
    advance(moving,new Set([key]),1/60);
    assert.ok(needsFlightReadout(moving,last),key);
  }
});

test("hangar readouts include flap travel, control release and tiny accumulated yoke motion",()=>{
  const last={...newFlight(),flaps:10};
  const s={...last};
  advance(s,new Set(),1/60);
  assert.ok(needsFlightReadout(s,last));
  for(const key of ["brakeInput","yawInput","throttle","trim","mixture","keyBrake","keyYaw"] as const) {
    assert.ok(needsFlightReadout(last,{...last,[key]:last[key]+.00001}),key);
  }
  for(const key of ["brake","rudderHeld"] as const)
    assert.ok(needsFlightReadout(last,{...last,[key]:!last[key]}),key);
  for(const key of ["aileron","elevator","rudder","pedal"] as const) {
    assert.equal(needsFlightReadout({...last,[key]:.00008},last),false);
    assert.ok(needsFlightReadout({...last,[key]:.00016},last));
  }
});

test("runway, ignition, spin down and the final stop always reach the instruments",()=>{
  const idle=newFlight();
  for(const props of [{runway:true},{ignition:true},{rpm:1}]) {
    const active={...idle,...props};
    assert.ok(needsFlightReadout(active,active));
    assert.ok(needsFlightReadout(active,idle));
    assert.ok(needsFlightReadout(idle,active));
  }
});
