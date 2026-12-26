import {test} from "node:test";
import assert from "node:assert/strict";
import {bench} from "./driveBench";
import {cvt} from "../src/components/powertrain/vehicles";

test("priming leaves the crank still, then the starter disengages as the engine catches",()=>{
  for(const model of ["sierra","integra"] as const) {
    const {drive,step,stop}=bench(model,60);
    try {
      drive(1,0);
      step();
      drive(0,0);
      const read=Array.from({length:150},step);
      assert.ok(read.slice(0,8).every(t=>t.engineRpm===0 && t.crankAngle===0));
      const starter=read[27].engineRpm;
      const peak=Math.max(...read.map(t=>t.engineRpm));
      assert.ok(starter>145 && starter<280);
      assert.ok(peak>1150 && peak<2050);
      assert.ok(read[149].engineRpm>600 && read[149].engineRpm<840);
      assert.ok(read.slice(0,57).every(t=>t.vehicleSpeed===0 && t.inputTorque===0));
    }finally{stop();}
  }
});

test("Integra Step Shift changes the physical ratio and avoids limiter hunting",()=>{
  for(const hz of [20,50,120]){
    const {drive,step,stop}=bench("integra",hz);
    try{
      drive(100,0);
      const trace=Array.from({length:hz*8},step);
      let crest=0,previous=0,shifts=0;
      for(const t of trace){
        if(t.throttle<90)continue;
        assert.ok(t.engineRpm<6300);
        assert.ok(t.reduction!<=cvt.low*cvt.final+.001 && t.reduction!>=cvt.high*cvt.final-.001);
        assert.ok(Math.abs(t.turbineRpm-t.outputRpm*t.reduction!)<.001);
        if(t.engineRpm>crest){crest=t.engineRpm;previous=t.reduction!;}
        if(crest-t.engineRpm>650){
          assert.ok(t.reduction!<previous*.91 && t.inputTorque>0);
          shifts++;
          crest=t.engineRpm;
          previous=t.reduction!;
        }
      }
      assert.ok(shifts>=2 && shifts<=4);
      drive(0,0);
      const lift=Array.from({length:hz},step).at(-1)!;
      assert.ok(lift.engineRpm>1900 && lift.engineRpm<3800 && lift.inputTorque===0);
      drive(0,100);
      const brake=Array.from({length:hz},step).at(-1)!;
      assert.ok(brake.vehicleSpeed<lift.vehicleSpeed && brake.reduction!>lift.reduction!);
    }finally{stop();}
  }
});
