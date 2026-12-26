import {test} from "node:test";
import assert from "node:assert/strict";
import {cylinderPhase,firingOrder,sliderCrank,pinRise,shaftY,wristOffset} from "../src/inlineFour";
import {phaseToCamAngle} from "../src/components/powertrain/geometry";
import {exhaustSpectrum} from "../src/engineVoice";

test("the four firing strokes and both cam noses follow the same two crank revolutions",()=>{
  for(const [event,id] of firingOrder.entries()) {
    const fire=Math.PI*event;
    const angle=fire+cylinderPhase(id-1);
    assert.ok(Math.abs(angle%(4*Math.PI)-2*Math.PI)<1e-9);
    for(const [stroke,delay] of [["intake",-1.5],["exhaust",1.5]] as const) {
      const cam=(fire+delay*Math.PI)/2+phaseToCamAngle(id-1,stroke);
      assert.ok(Math.cos(cam)<-.999999);
    }
  }
  for(const model of ["integra","sierra"] as const) {
    const {real,imag}=exhaustSpectrum(model);
    const strength=(i:number)=>Math.hypot(real[i],imag[i]);
    assert.ok(strength(4)>strength(8) && strength(8)>strength(3));
    assert.equal(strength(0),0);
  }
});

test("outer and inner pistons move as pairs and keep the wrist pin one rod length from the crank pin",()=>{
  for(const model of ["integra","sierra"] as const) {
    const {radius,length}=sliderCrank(model);
    const travel=[];
    for(let deg=0;deg<=720;deg++) {
      const row=[0,1,2,3].map(i=>{
        const angle=deg*Math.PI/180+cylinderPhase(i);
        const z=radius*Math.sin(angle),y=shaftY+radius*Math.cos(angle);
        const pin=y+pinRise(length,z);
        assert.ok(Math.abs(Math.hypot(pin-y,z)-length)<1e-10);
        return pin+wristOffset;
      });
      assert.ok(Math.abs(row[0]-row[3])<1e-9 && Math.abs(row[1]-row[2])<1e-9);
      travel.push(row[0]);
    }
    assert.ok(Math.abs(Math.max(...travel)-Math.min(...travel)-2*radius)<1e-9);
    assert.ok(Math.max(...travel)+.14<.76 && Math.min(...travel)-.14>-.51);
  }
});
