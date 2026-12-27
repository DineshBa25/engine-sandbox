import test from "node:test";
import assert from "node:assert/strict";
import { tireGrip } from "../src/city/weather/conditions";
import { chassisFor } from "../src/components/powertrain/dynamics";
import { acceleration, roadDefaults } from "../src/components/powertrain/tractiveForce";
import { vehicles, type VehicleModel } from "../src/components/powertrain/vehicles";
import { bench } from "./driveBench";

const wet=tireGrip(1);
const wetTrail=wet*.72;

test("rear parking grip depends on which way the car faces on a wet incline",()=>{
  const car=chassisFor("integra");
  for (const grade of [.19,.20]) {
    const road={...roadDefaults,grip:wetTrail,grade};
    // The same patch of trail transfers weight to the downhill axle.
    assert.ok(acceleration(car,road,0,"N",0,0,0,true,true)===0);
    assert.ok(acceleration(car,{...road,grade:-grade},0,"N",0,0,0,true,true)>.1);
    assert.equal(acceleration(car,{...road,grade:-grade},0,"N",0,1,0,true,true),0);
    assert.equal(acceleration(car,{...road,grade:-grade,grip:.72},0,"N",0,0,0,true,true),0);
  }
});

test("the service brakes use only the tire load normal to the road",()=>{
  const car=chassisFor("sierra");
  for (const grade of [-.32,0,.32]) {
    const road={...roadDefaults,grip:wetTrail,grade};
    const normal=9.81*Math.sqrt(1-grade*grade);
    const decel=car.mu*wetTrail*normal+.012*normal+car.drag*100/car.mass;
    for(const sign of [-1,1]) {
      const actual=acceleration(car,road,10*sign,"N",0,1,0,true);
      assert.ok(Math.abs(actual+sign*decel+9.81*grade)<1e-6);
    }
  }
});

function stopFrom20(model:VehicleModel,grip:number,hz:number) {
  const {drive,step,stop}=bench(model,hz,grip);
  try {
    drive(15,100);
    for (let i=0;i<3*hz;i++) step();
    drive(100,0);
    let speed=0;
    for (let i=0;i<25*hz && speed<20;i++) speed=step().vehicleSpeed;
    assert.ok(speed>=20 && speed<20.5,model+" failed to reach the test speed");
    drive(0,100);
    let distance=0;
    for (let i=0;i<15*hz;i++) {
      const next=step().vehicleSpeed;
      distance+=(next+speed)/(2*hz);
      if (next===0) return distance;
      speed=next;
    }
    assert.fail(model+" failed to stop");
  } finally { stop(); }
}

test("each automatic stops sooner on dry streets than on rain or wet dirt at the same target speed",()=>{
  for (const model of Object.keys(vehicles) as VehicleModel[]) {
    const distances=[1,wet,wetTrail].map(grip=>{
      const samples=[20,60,120].map(hz=>stopFrom20(model,grip,hz));
      assert.ok(Math.max(...samples)-Math.min(...samples)<1,model+" braking depends on frame rate");
      return samples[1];
    });
    const [dry,rain,trail]=distances;
    assert.ok(dry>19 && rain>dry+4 && trail>rain+6 && trail<50,model+" "+distances.join(", "));
  }
});

test("hydraulic releases follow wheel slip while the pedal stays down on Ridge Highway",()=>{
  for(const model of ["sierra","integra"] as const) {
    const chassis=chassisFor(model);
    for(const grip of [1,wet])for(const grade of [-.12,.12]) {
      const {drive,step,stop}=bench(model,60,grip);
      try {
        drive(100,0);
        let car=step();
        for(let i=0;i<900 && car.vehicleSpeed<16;i++)car=step();
        assert.ok(car.vehicleSpeed>=16);
        drive(0,30,grade);
        for(let i=0;i<18;i++)car=step();
        assert.ok(!car.absActive && car.brakeSlip!<.065);
        drive(0,100,grade);
        let pulses=0,low=1,high=0;
        for(let i=0;i<300 && car.vehicleSpeed;i++) {
          car=step();
          const tread=car.outputRpm*Math.PI*chassis.radius/30;
          assert.ok(Math.abs(tread-car.vehicleSpeed*(1-car.brakeSlip!))<1e-7);
          assert.ok(car.brakeSlip!<.22);
          if(car.brake===100 && car.absActive) {
            pulses=car.absPulses!;
            low=Math.min(low,car.brakePressure!);
            high=Math.max(high,car.brakePressure!);
          }
        }
        assert.ok(pulses>3 && high-low>.035);
        assert.ok(!car.absActive && car.brakeSlip===0 && car.brakePressure===1);
        assert.equal(car.vehicleSpeed,0);
        assert.equal(step().vehicleSpeed,0);
      } finally { stop(); }
    }
  }
});
