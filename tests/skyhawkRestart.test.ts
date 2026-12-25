import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, engineAction, newFlight } from "../src/aircraft/flight";

test("cutoff shuts the engine down and full rich leaves ignition and controls alone", () => {
  const s = { ...newFlight(), runway:true, ignition:true, mixture:5, throttle:23, trim:1.25 };
  advance(s, new Set(), .05);
  assert.equal(s.ignition, false);
  const stopped = { ...s };
  const rich = engineAction(s);
  assert.equal(rich.label, "Set full rich");
  Object.assign(s, rich.change);
  assert.deepEqual(s, { ...stopped, mixture:100 });
  advance(s, new Set(), .05);
  assert.equal(s.flow, 0);
  Object.assign(s, engineAction(s).change);
  advance(s, new Set(), .05);
  assert.ok(s.ignition && s.rpm > 0 && s.flow > 0);
  assert.deepEqual(engineAction(s).change, { ignition:false });
});

test("empty tanks cannot be replenished with the mixture control", () => {
  for (const mixture of [0, 5, 6, 100]) {
    const action = engineAction({ fuel:0, mixture, ignition:false });
    assert.equal(action.change, undefined);
    assert.equal(action.label, "Empty tank");
  }
  assert.deepEqual(engineAction({ fuel:1, mixture:6, ignition:false }).change, { ignition:true });
});
