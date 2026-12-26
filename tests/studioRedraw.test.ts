import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera } from "three";
import { stoppedTelemetry as stopped } from "../src/components/powertrain/layout";
import { studioRedraw } from "../src/components/powertrain/studioRedraw";

test("a parked studio wakes on orbit, zoom, lens shift, resize and context restoration",()=>{
  const camera=new PerspectiveCamera(34,1,.1,1000);
  const studio=studioRedraw(camera);
  function once() {
    assert.ok(studio.needed(stopped,false));
    assert.equal(studio.needed({...stopped},false),false);
  }
  once();
  camera.position.x+=0.0000003;
  assert.equal(studio.needed(stopped,false),false);
  camera.position.x+=0.0000008;
  once();
  camera.rotateY(.03);
  once();
  camera.zoom=1.3;
  camera.updateProjectionMatrix();
  once();
  camera.setViewOffset(400,320,5,0,400,320);
  once();
  studio.invalidate();
  once();
});

test("animation, coasting and shutdown draw the final pose before the studio rests",()=>{
  const studio=studioRedraw(new PerspectiveCamera());
  for(const patch of [{running:true},{engineRpm:3},{vehicleSpeed:.07},{turbineRpm:7},{outputRpm:1},{}]) {
    const motion=Object.keys(patch).length===0;
    for(let i=0;i<3;i++) assert.ok(studio.needed({...stopped,...patch},motion));
    assert.ok(studio.needed(stopped,false));
    assert.equal(studio.needed(stopped,false),false);
  }
  for(const patch of [{manual:true},{gear:2},{transmission:"R" as const},{brake:85},{clutchPressure:.5}]) {
    assert.ok(studio.needed({...stopped,...patch},false));
    assert.equal(studio.needed({...stopped,...patch},false),false);
    assert.ok(studio.needed(stopped,false));
  }
});
