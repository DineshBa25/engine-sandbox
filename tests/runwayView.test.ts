import { test } from "node:test";
import assert from "node:assert/strict";
import { jetRunwayView, skyhawkRunwayView } from "../src/aircraft/runwayView";
import { defaultFlightControls, loadFlightControls, runwayCameras } from "../src/controls/flight";

test("each airframe keeps its own default or uses the selected manual start camera",()=>{
  assert.equal(skyhawkRunwayView("Auto","cockpit"),"cockpit");
  assert.equal(skyhawkRunwayView("Auto","nose"),"nose");
  for(const current of ["exterior","side","engine","chase"] as const)
    assert.equal(skyhawkRunwayView("Auto",current),"chase");
  assert.equal(jetRunwayView("Auto"),"Pilot");
  for(const choice of ["Nose","Cockpit","Chase"] as const){
    assert.equal(skyhawkRunwayView(choice,"cockpit"),choice.toLowerCase());
    assert.equal(jetRunwayView(choice),choice==="Cockpit" ? "Pilot":choice);
  }
});

test("runway preferences reject unknown cameras without losing the other pilot settings",()=>{
  let value:unknown;
  Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({runwayCamera:value,swap:true})}});
  for(value of [undefined,null,0,"Exterior","nose","Pilot","toString",{},["Nose"]])
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,swap:true});
  for(value of runwayCameras)assert.equal(loadFlightControls().runwayCamera,value);
});
