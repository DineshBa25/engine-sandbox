import test from "node:test";
import assert from "node:assert/strict";
import { stoppedTelemetry } from "../src/components/powertrain/layout";
import { roadMph, shifterChanged, studioReadoutChanged, travelCue } from "../src/components/powertrain/driveReadings";

test("a parked studio skips only identical readings and notices optional controls in both directions",()=>{
  const parked={...stoppedTelemetry,status:"Off",throttleTarget:0};
  assert.equal(studioReadoutChanged(parked,{...parked}),false);
  for (const change of [
    {status:"Start"}, {throttleTarget:5}, {brake:2}, {parkingBrake:true}, {gear:2},
    {manual:true}, {clutchPressure:.1}, {rollingGear:"R" as const}, {timeScale:.5}
  ]) {
    const next={...parked,...change};
    assert.ok(studioReadoutChanged(parked,next));
    assert.ok(studioReadoutChanged(next,parked));
    assert.equal(studioReadoutChanged(next,{...next}),false);
  }
});

test("running, moving and spinning down retain regular studio updates",()=>{
  for (const change of [{running:true},{engineRpm:35},{vehicleSpeed:.01}]) {
    const active={...stoppedTelemetry,...change};
    assert.ok(studioReadoutChanged(active,{...active}));
    assert.ok(studioReadoutChanged(active,stoppedTelemetry));
  }
});

test("the speed display distinguishes the direction of travel from the selected gear",()=>{
  const forward={...stoppedTelemetry,vehicleSpeed:2};
  const backward={...forward,rollingGear:"R" as const};
  assert.equal(travelCue(forward),undefined);
  assert.equal(travelCue({...backward,transmission:"R"}),undefined);
  assert.equal(travelCue({...forward,manual:true,transmission:"R"}),"Forward");
  assert.equal(travelCue({...backward,manual:true}),"Backward");
  assert.equal(travelCue({...forward,transmission:"N"}),"Forward");
  assert.equal(travelCue({...backward,transmission:"N"}),"Backward");
  const coast={...backward,transmission:"N" as const,vehicleSpeed:.22};
  assert.equal(roadMph(coast),0);
  assert.equal(travelCue(coast),undefined);
  assert.equal(roadMph({...coast,vehicleSpeed:.23}),1);
  assert.equal(travelCue({...coast,vehicleSpeed:.23}),"Backward");
  assert.equal(travelCue({...coast,vehicleSpeed:0}),undefined);
});

test("a slipping parking brake warns even before the speed rounds up to 1 mph",()=>{
  const held={...stoppedTelemetry,parkingBrake:true};
  for (const rollingGear of ["D","R"] as const) {
    const moving={...held,vehicleSpeed:.12,rollingGear};
    assert.equal(roadMph(moving),0);
    assert.equal(travelCue(moving),"Sliding");
    assert.ok(shifterChanged(held,moving) && shifterChanged(moving,held));
    assert.equal(travelCue({...moving,vehicleSpeed:0}),undefined);
  }
});

test("gear, clutch, parking and travel changes bypass the usual speed and RPM sampling interval",()=>{
  const previous={...stoppedTelemetry,manual:true,clutchDown:false,clutchPressure:0};
  for(const next of [
    {...previous,parkingBrake:true}, {...previous,vehicleSpeed:.16},
    {...previous,manual:false}, {...previous,gear:2}, {...previous,transmission:"N" as const},
    {...previous,clutchDown:true}, {...previous,vehicleSpeed:1,rollingGear:"R" as const},
  ]) {
    assert.ok(shifterChanged(previous,next));
    assert.ok(shifterChanged(next,previous));
  }
  const normal={...previous,vehicleSpeed:4,engineRpm:2000,clutchPressure:.44};
  assert.equal(shifterChanged({...previous,vehicleSpeed:.16},normal),false);
  const coasting={...normal,transmission:"N" as const};
  assert.equal(shifterChanged(coasting,{...coasting,vehicleSpeed:3}),false);
  assert.ok(shifterChanged(coasting,{...coasting,rollingGear:"R"}));
  assert.ok(shifterChanged(coasting,{...coasting,vehicleSpeed:0}));
});
