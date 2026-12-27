import {test} from "node:test";
import {vehicleTuning} from "../src/controls/vehicleTuning";
import assert from "node:assert/strict";
import * as T from "three";
import { chassisFor,handling } from "../src/components/powertrain/dynamics";
import { roadMotion } from "../src/components/powertrain/roadMotion";
import { suspension,bridgeJoint } from "../src/components/powertrain/suspension";
import { createTestCar } from "../src/components/powertrain/testCar";
import {tireGrip} from "../src/city/weather/conditions";
import { normalLoad,planetSpeeds,truckTorque } from "../src/components/powertrain/tractiveForce";
import { stoppedTelemetry } from "../src/components/powertrain/layout";
import { tailVapor,outlets } from "../src/components/powertrain/exhaust";
import { fleetPowertrain } from "../src/components/powertrain/fleetPowertrain";
import { createDriveControls } from "../src/components/powertrain/createDriveControls";
import {streetSession} from "../src/city/walk";
import { bench } from "./driveBench";
import { clutchCapacity, shift, sticks } from "../src/components/powertrain/manual";
import { stickModel } from "../src/components/powertrain/stickModel";
import {isTestDrive,vehicles,type VehicleModel} from "../src/components/powertrain/vehicles";
function run(model:VehicleModel,hz:number,grip=1) {
  const {step,drive,stop}=bench(model,hz,grip);
  drive(100,0);
  let to60=0,peak=0,gear=0;
  for(let i=0;i<19*hz;i++) {
    const s=step();
    assert.ok(Math.abs(s.vehicleSpeed-s.outputRpm*vehicles[model].radius*Math.PI/30)<1e-6);
    peak=Math.max(peak,s.vehicleSpeed);
    gear=Math.max(gear,s.gear);
    if(!to60 && s.vehicleSpeed>=26.82) to60=i/hz;
  }
  drive(0,100);
  let stopping=0;
  for(let i=0;i<10*hz;i++) stopping+=step().vehicleSpeed/hz;
  const stopped=step();
  drive(0,0);
  for(let i=0;i<4*hz;i++)step();
  const creep=step().vehicleSpeed;
  stop();
  return {to60,peak,gear,stopping,creep,stopped};
}

function park(held:boolean | "toggle") {
  window.dispatchEvent(new CustomEvent("engine:drive-input",{detail:{parkingBrake:held}}));
}

test("controller parking toggles use live speed and cut power on release",()=>{
  const {step,drive,stop}=bench("integra",60);
  try {
    park("toggle");
    drive(70,0);
    assert.ok(step().parkingBrake);
    assert.equal(step().throttleTarget,0);
    park("toggle");
    const free=step();
    assert.ok(!free.parkingBrake && !free.throttleTarget && !free.running);
    drive(85,0);
    for(let i=0;i<200;i++)step();
    assert.ok(step().vehicleSpeed>1);
    park("toggle");
    const moving=step();
    assert.ok(!moving.parkingBrake && moving.throttleTarget===85);
  } finally { stop(); }
});

test("the parking brake holds each vehicle on a grade without pedal pressure or an automatic restart",()=>{
  for(const model of Object.keys(vehicles) as VehicleModel[]) {
    for(const gear of ["D","R"] as const) for(const manual of (sticks[model] ? [true,false]:[false])) {
      const {step,drive,stop,select}=bench(model,60);
      const grade=gear==="D" ? .12:-.12;
      const id=[model,gear,manual].join(" ");
      try {
        if(manual)shift("toggle");
        select(gear);
        drive(0,100,grade);
        for(let n=0;n<45;n++)step();
        park(true);
        drive(100,0,grade);
        for(let n=0;n<120;n++) {
          const car=step();
          assert.ok(car.parkingBrake && !car.running && !car.throttleTarget,id);
          assert.equal(car.vehicleSpeed,0,id);
        }
        assert.equal(step().brake,0,id);
        park(false);
        drive(1,100,0);
        for(let n=0;n<120;n++)step();
        park(true);
        drive(100,0,grade);
        for(let n=0;n<180;n++) {
          const car=step();
          assert.ok(car.running && car.parkingBrake && !car.throttleTarget && !car.throttle,id);
          assert.equal(car.vehicleSpeed,0,id);
          assert.equal(car.transmission,gear,id);
          assert.equal(car.manual,manual,id);
        }
        assert.equal(step().brake,0,id);
        park(false);
        const free=step();
        assert.ok(!free.parkingBrake && !free.throttleTarget,id);
        drive(90,0,grade);
        for(let n=0;n<180;n++)step();
        const rolling=step();
        assert.ok(rolling.vehicleSpeed>1 && rolling.rollingGear===gear,id);
        park(true);
        const protectedCar=step();
        assert.ok(!protectedCar.parkingBrake && protectedCar.throttleTarget===90,id);
      } finally { stop(); }
    }
  }
});

test("a parking brake cannot hold a grade that exceeds the grip of the rear tires",()=>{
  const {select,drive,step,stop}=bench("integra",60,.5);
  try {
    select("N");
    park(true);
    drive(0,0,.4);
    for(let i=0;i<60;i++)step();
    const car=step();
    assert.ok(car.parkingBrake && car.vehicleSpeed>1 && car.rollingGear==="R");
    park(false);
    assert.equal(step().parkingBrake,false);
  } finally { stop(); }
});

test("in neutral, gravity starts the wheels downhill regardless of the previous gear",()=>{
  for(const model of Object.keys(sticks) as VehicleModel[]) {
    const slopes:number[]=[];
    for(const grade of [-.16,.16]) {
      const {step,drive,stop}=bench(model,60);
      try {
        shift("toggle");
        if(grade<0)shift(-1);
        shift(0);
        drive(0,100);
        for(let n=0;n<60;n++)step();
        drive(0,100,grade);
        for(let n=0;n<60;n++)assert.equal(step().vehicleSpeed,0);
        drive(0,0,grade);
        for(let n=0;n<480;n++)step();
        const car=step();
        assert.equal(car.transmission,"N");
        assert.equal(car.rollingGear,grade>0 ? "R":"D",model+" grade "+grade);
        assert.ok(car.vehicleSpeed>10 && car.outputRpm>0);
        assert.ok(Math.abs(car.outputRpm*vehicles[model].radius*Math.PI/30-car.vehicleSpeed)<1e-6);
        assert.equal(car.outputTorque,0);
        slopes.push(car.vehicleSpeed);
        shift(grade>0 ? 1:-1);
        assert.equal(step().transmission,"N","reject the opposing gear in motion");
        drive(0,100,grade);
        for(let n=0;n<180;n++)step();
        assert.equal(step().vehicleSpeed,0);
      } finally { stop(); }
    }
    assert.ok(Math.abs(slopes[0]-slopes[1])<.001,model+" neutral speed depends on direction");
  }
});

test("selecting an uphill gear at walking speed preserves wheel motion",()=>{
  for (const model of Object.keys(vehicles) as VehicleModel[]) {
    for (const manual of sticks[model] ? [true,false] : [false]) for (const uphill of ["D","R"] as const) {
      const {step,drive,select,stop}=bench(model,60);
      const grade=uphill==="D" ? .12 : -.12;
      const downhill=uphill==="D" ? "R" : "D";
      const id=[model,manual ? "manual" : "automatic",uphill].join(" ");
      try {
        if (manual) {
          shift("toggle");
          shift("press");
        }
        select("N");
        drive(0,0,grade);
        let car=step();
        for (let n=0;n<60 && car.vehicleSpeed<.42;n++) car=step();
        assert.ok(car.vehicleSpeed>=.42 && car.vehicleSpeed<.5,id);
        assert.equal(car.rollingGear,downhill,id);
        for (let tap=0;tap<2;tap++) {
          const before=car;
          select(uphill);
          car=step();
          assert.equal(car.transmission,uphill,id);
          assert.equal(car.rollingGear,downhill,id);
          assert.ok(car.vehicleSpeed>=before.vehicleSpeed && car.outputRpm>=before.outputRpm,
            id+" lost momentum from "+before.vehicleSpeed+" to "+car.vehicleSpeed);
        }
        select("N");
        for (let n=0;n<30;n++) car=step();
        assert.ok(car.vehicleSpeed>.65,id);
        select(uphill);
        assert.equal(step().transmission,"N",id);
        drive(0,100,grade);
        for (let n=0;n<60;n++) car=step();
        assert.equal(car.vehicleSpeed,0,id);
        select(uphill);
        car=step();
        assert.equal(car.transmission,uphill,id);
        assert.equal(car.rollingGear,uphill,id);
      } finally { stop(); }
    }
  }
});

test("neutral coasting slows to a stop before reversing on a hill",()=>{
  const {step,drive,stop}=bench("integra",60);
  try {
    shift("toggle");
    shift(0);
    drive(15,0,-.12);
    for(let n=0;n<120;n++)step();
    let previous=step();
    assert.ok(previous.running && previous.vehicleSpeed>1.5);
    drive(0,0,.12);
    let reversed=false;
    for(let n=0;n<240;n++) {
      const car=step();
      if(car.rollingGear!==previous.rollingGear) {
        assert.ok(!reversed && previous.vehicleSpeed<.04 && car.vehicleSpeed<.04);
        reversed=true;
      }
      previous=car;
    }
    assert.ok(reversed && previous.rollingGear==="R" && previous.vehicleSpeed>1);
    assert.equal(previous.transmission,"N");
    assert.equal(previous.outputTorque,0);
  } finally { stop(); }
});

test("the first city view cannot inherit studio speed or gain speed during a long load",()=>{
  for(const gear of ["D","R"] as const) {
    const {step,drive,stop,select}=bench("integra",60);
    const opening=(openingRoad:boolean)=>window.dispatchEvent(
      new CustomEvent("engine:drive-input",{detail:{openingRoad}}));
    const grade=gear==="D" ? -.12:.12;
    try {
      select(gear);
      drive(80,0);
      for(let n=0;n<180;n++)step();
      assert.ok(step().vehicleSpeed>1);
      opening(true);
      drive(80,0,grade);
      for(let n=0;n<300;n++) {
        const car=step();
        assert.equal(car.vehicleSpeed,0);
        assert.equal(car.outputRpm,0);
        assert.equal(car.transmission,gear);
        assert.ok(car.running && !car.parkingBrake && !car.throttleTarget);
      }
      opening(false);
      assert.equal(step().vehicleSpeed,0,"first playable frame");
      for(let n=0;n<60;n++)step();
      assert.ok(step().vehicleSpeed>1);
      opening(true);
      park(true);
      opening(false);
      for(let n=0;n<60;n++)step();
      const hold=step();
      assert.ok(hold.parkingBrake && !hold.vehicleSpeed);
    } finally { stop(); }
  }
});

test("Drive and Reverse cannot hold an unpowered automatic against gravity",()=>{
  for(const model of Object.keys(vehicles) as VehicleModel[]) {
    for(const gear of ["D","R"] as const) for(const cranking of [false,true]) {
      const {step,drive,select,stop}=bench(model,60);
      const grade=gear==="D" ? .12:-.12;
      const id=[model,gear,cranking].join(" ");
      try {
        select(gear);
        park(true);
        drive(0,0,grade);
        for(let n=0;n<30;n++)assert.equal(step().vehicleSpeed,0,id);
        park(false);
        if(cranking)drive(20,0,grade);
        for(let n=0;n<20;n++) {
          const car=step();
          assert.equal(car.running,cranking,id);
          assert.equal(car.transmission,gear,id);
          assert.ok(car.vehicleSpeed>0 && car.rollingGear!==gear,id);
          assert.equal(car.outputTorque,0,id);
          assert.equal(car.inputTorque,0,id);
          assert.equal(car.lockup,0,id);
          assert.ok(Math.abs(car.outputRpm*vehicles[model].radius*Math.PI/30-car.vehicleSpeed)<1e-6,id);
        }
        drive(0,100,grade);
        for(let n=0;n<50;n++)step();
        assert.equal(step().vehicleSpeed,0,id);
      } finally { stop(); }
    }
  }
});

test("an automatic rolls against idle creep on steep hills and pulls away in the selected gear",()=>{
  for(const model of Object.keys(vehicles) as VehicleModel[]) {
    for(const gear of ["D","R"] as const) {
      const {step,drive,stop,select}=bench(model,60);
      const grade=gear==="D" ? .12:-.12;
      const id=model+" "+gear;
      try {
        select(gear);
        drive(0,100);
        for(let n=0;n<60;n++)step();
        drive(1,100,grade);
        for(let n=0;n<120;n++)assert.equal(step().vehicleSpeed,0,id);
        drive(0,0,grade);
        for(let n=0;n<150;n++)step();
        let car=step();
        assert.equal(car.transmission,gear);
        assert.ok(car.running && car.vehicleSpeed>.7 && car.rollingGear!==gear,id);
        assert.ok(car.turbineRpm<0 && Math.abs(car.turbineRpm+car.outputRpm*car.reduction!)<1e-6,id);
        assert.equal(car.lockup,0);
        assert.equal(car.speedRatio,0);
        assert.ok(car.outputTorque>0 && car.slipRpm>car.engineRpm,id);
        drive(90,0,grade);
        let crossed=false;
        for(let n=0;n<210;n++) {
          const prev=car;
          car=step();
          if(car.rollingGear!==prev.rollingGear) {
            assert.ok(!crossed && Math.max(car.vehicleSpeed,prev.vehicleSpeed)<.16,id);
            crossed=true;
          }
          assert.equal(car.transmission,gear);
          if(car.rollingGear!==gear)assert.equal(car.lockup,0);
        }
        assert.ok(crossed && car.rollingGear===gear && car.vehicleSpeed>1 && car.turbineRpm>0,id);
        drive(0,100,grade);
        for(let n=0;n<240;n++)step();
        assert.equal(step().vehicleSpeed,0,id);
      } finally { stop(); }
    }
  }
});

test("an open clutch rolls downhill in first or reverse and transmits uphill torque on release",()=>{
  for(const model of Object.keys(sticks) as VehicleModel[]) {
    for(const grade of [-.12,.12]) {
      const {step,drive,stop}=bench(model,60);
      const selected=grade>0 ? "D":"R";
      const downhill=grade>0 ? "R":"D";
      try {
        shift("toggle");
        if(grade<0)shift(-1);
        drive(0,100);
        for(let frame=0;frame<60;frame++)step();
        assert.equal(step().brake,100);
        shift({clutch:1});
        drive(0,100,grade);
        for(let frame=0;frame<60;frame++)assert.equal(step().vehicleSpeed,0);
        drive(0,0,grade);
        for(let frame=0;frame<120;frame++)step();
        let car=step();
        assert.equal(car.transmission,selected);
        assert.equal(car.rollingGear,downhill,model);
        assert.ok(car.vehicleSpeed>1 && !car.running && !car.outputTorque);
        assert.ok(car.turbineRpm<0 && Math.abs(car.turbineRpm+car.outputRpm*car.reduction!)<1e-6);
        drive(85,0,grade);
        for(let frame=0;frame<132;frame++)step();
        car=step();
        assert.ok(car.running && !car.outputTorque && !car.lockup && car.vehicleSpeed>3);
        assert.ok(Math.abs(car.turbineRpm+car.outputRpm*car.reduction!)<1e-6);
        shift({clutch:.5});
        for(let frame=0;frame<30;frame++)step();
        const slipping=step();
        assert.ok(slipping.outputTorque>0 && slipping.vehicleSpeed<car.vehicleSpeed,model);
        shift({clutch:0});
        let reversed=false, previous=slipping;
        for(let frame=0;frame<240;frame++) {
          car=step();
          if(car.rollingGear!==previous.rollingGear) {
            assert.ok(!reversed && previous.vehicleSpeed<.16 && car.vehicleSpeed<.16);
            reversed=true;
          }
          assert.equal(car.transmission,selected);
          assert.ok(car.engineRpm>600);
          previous=car;
        }
        assert.ok(reversed && car.rollingGear===selected && car.vehicleSpeed>1,model);
        assert.ok(car.turbineRpm>0);
        drive(0,100,grade);
        for(let frame=0;frame<240;frame++)step();
        assert.equal(step().vehicleSpeed,0);
        drive(90,0,grade);
        for(let frame=0;frame<180;frame++)step();
        const launch=step();
        assert.ok(launch.rollingGear===selected && launch.vehicleSpeed>1);
      } finally { stop(); }
    }
  }
});

test("wheel brakes hold the disengaged manual car and do not flip its wheel direction",()=>{
  for(const hz of [30,60,120]) {
    const {step,drive,stop}=bench("integra",hz);
    try {
      shift("toggle");
      shift("press");
      drive(0,100,.15);
      for(let frame=0;frame<hz;frame++)step();
      assert.equal(step().vehicleSpeed,0);
      drive(0,0,.15);
      for(let frame=0;frame<hz*2;frame++)step();
      const moving=step();
      assert.equal(moving.rollingGear,"R");
      assert.ok(moving.vehicleSpeed>1);
      shift("up");
      assert.equal(step().gear,1);
      drive(0,100,.15);
      for(let frame=0;frame<hz;frame++)step();
      const stopped=step();
      assert.equal(stopped.vehicleSpeed,0);
      assert.equal(stopped.rollingGear,"R");
      shift("release");
      drive(0,0,.15);
      for(let frame=0;frame<hz;frame++)step();
      assert.equal(step().vehicleSpeed,0);
    } finally { stop(); }
  }
});

test("clutch pressure limits launch torque across every manual gearbox",()=>{
  for(const model of Object.keys(sticks) as VehicleModel[]) {
    for(const pressure of [1,.75,.5,.25,0]) {
      const {step,drive,stop}=bench(model,60);
      shift("toggle");
      shift({clutch:1});
      drive(60,0);
      for(let i=0;i<180;i++)step();
      assert.equal(step().vehicleSpeed,0);
      shift({clutch:pressure});
      let s=step();
      for(let frame=0;frame<36;frame++){
        if(frame)s=step();
        assert.equal(s.clutchPressure,pressure);
        assert.ok(s.lockup<=clutchCapacity(pressure));
        assert.ok(s.engineRpm>700,model+" locked to a shaft below idle");
        if(s.turbineRpm<700)assert.ok(s.lockup<1);
      }
      if(pressure===1)assert.equal(s.outputTorque,0);
      else assert.ok(s.vehicleSpeed>0 && s.outputTorque>0);
      if(pressure===.5)assert.ok(Math.abs(s.outputTorque/s.inputTorque-.5)<.001);
      stop();
    }
  }
});

test("a partial clutch survives keyboard input, cuts torque on press and clears on interruption",()=>{
  const {step,drive,stop}=bench("integra",60);
  shift("toggle");
  drive(60,0);
  for(let i=0;i<300;i++)step();
  assert.equal(step().lockup,1);
  shift({clutch:.5});
  const slipped=step();
  assert.ok(slipped.clutchDown && slipped.lockup===.5 && slipped.outputTorque>0);
  shift("press");
  assert.equal(step().outputTorque,0);
  shift({clutch:.75});
  assert.equal(step().clutchPressure,1);
  shift("release");
  assert.equal(step().clutchPressure,.75);
  shift({clutch:NaN});
  assert.equal(step().clutchPressure,.75);
  shift({clutch:1.2});
  assert.equal(step().clutchPressure,1);
  window.dispatchEvent(new Event("blur"));
  assert.equal(step().clutchPressure,0);
  shift({clutch:.65});
  shift("clearClutch");
  assert.ok(!step().clutchDown);
  stop();
});

test("manual cars hold the selected gear, obey clutch, reject unsafe shifts and return to automatic",()=>{
  for(const model of Object.keys(sticks) as VehicleModel[]) {
    const {step,drive,stop}=bench(model,60);
    const next=(n:number)=>{for(let i=1;i<n;i++) step();return step();};
    const spec=sticks[model]!;
    shift("toggle");
    drive(100,0);
    const first=next(420);
    assert.ok(first.manual && first.gear===1 && first.vehicleSpeed>10,model+JSON.stringify(first));
    assert.equal(first.lockup,1);
    assert.equal(first.reduction,spec.gears[0]*spec.final);
    assert.ok(Math.abs(first.turbineRpm-first.outputRpm*first.reduction!)<1e-6);
    shift("up");
    assert.equal(step().outputTorque,0);
    const second=next(120);
    assert.ok(second.gear===2 && second.vehicleSpeed>first.vehicleSpeed+2,model);
    assert.ok(Math.abs(second.engineRpm-second.outputRpm*spec.gears[1]*spec.final)<.001);
    shift("down");
    shift(-1);
    shift("toggle");
    const held=step();
    assert.ok(held.manual && held.gear===2 && held.transmission==="D");
    shift("press");
    const free=next(30);
    assert.ok(free.clutchDown && !free.outputTorque && !free.lockup && free.vehicleSpeed<held.vehicleSpeed);
    shift(3);
    shift("release");
    assert.equal(next(45).gear,3);
    shift(0);
    shift(-1);
    const coast=next(12);
    assert.equal(coast.transmission,"N");
    assert.equal(coast.outputTorque,0);
    drive(0,100);
    assert.equal(next(300).vehicleSpeed,0);
    shift("down");
    drive(100,0);
    const reverse=next(120);
    assert.ok(reverse.vehicleSpeed>1 && reverse.transmission==="R" && reverse.rollingGear==="R");
    drive(0,100);
    next(120);
    shift("toggle");
    const auto=step();
    assert.ok(!auto.manual && auto.transmission==="D");
    stop();
  }
  const truck=bench("sierra",60);
  shift("toggle");
  assert.ok(!truck.step().manual);
  truck.stop();
});

test("a manual cutaway shows the selected ratio with independently moving clutch halves",()=>{
  const box=stickModel("integra");
  box.update(stoppedTelemetry,0,0);
  assert.ok(!box.root.visible);
  box.update({...stoppedTelemetry,manual:true,gear:4,lockup:0,turbineRpm:1200},30,.01);
  assert.ok(box.root.visible && box.disc.rotation.x>0);
  const open=box.disc.position.x;
  box.update({...stoppedTelemetry,manual:true,gear:4,lockup:1},30,.01);
  assert.ok(box.disc.position.x<open);
});

test("the actual engine loop accelerates, shifts under load, brakes and creeps without relaunching",()=>{
  for(const id of Object.keys(vehicles) as VehicleModel[]) {
    const drive=run(id,30);
    assert.ok(drive.to60>3 && drive.to60<14,id);
    assert.ok(drive.peak<=36 && drive.stopped.vehicleSpeed===0 && drive.stopped.gear===1,id);
    assert.ok(drive.creep>.4 && drive.creep<1.6,id);
    assert.ok(drive.stopping>52 && drive.stopping<90,id);
  }
  const dry=run("sierra",60),wet=run("sierra",60,.74);
  assert.ok(dry.gear>=3 && wet.stopping>dry.stopping+15 && wet.to60>dry.to60);
  assert.ok(Math.abs(dry.to60-run("sierra",20).to60)<.12);
  assert.equal(truckTorque(2800,true),583);
  assert.ok(truckTorque(5200,true)<430);
});

function rig(id:VehicleModel) {
  const car=chassisFor(id);
  const wheels=roadMotion(car.wheelbase,.8,car.frontDrive,"lock" in car ? car.lock:undefined);
  return {wheels,car,d:handling(car,wheels,.8)};
}
test("steering return rate changes self-centering independently of turn-in",()=>{
  const sample=(rate:number)=>{
    const tuning=vehicleTuning("sierra");
    tuning.set("driveReturnSpeed",rate);
    const {d,wheels}=rig("sierra");
    d.step(.3,3,1,1,tuning.read().steering);
    const turn=wheels.steer;
    d.step(.1,3,0,1,tuning.read().steering);
    return {turn,remaining:Math.abs(wheels.steer)};
  };
  const slow=sample(50),normal=sample(100),fast=sample(200);
  assert.equal(slow.turn,fast.turn);
  assert.ok(slow.remaining>normal.remaining && normal.remaining>fast.remaining);
  assert.equal(fast.remaining,0);
});

test("live tuning changes real throttle rise and braking within one engine session",()=>{
  function sample(rise:number,force:number) {
    const {drive,step,stop,tuning}=bench("sierra",60);
    const advance=(n:number)=>{for(let i=1;i<n;i++) step(); return step();};
    drive(5,0);
    advance(240);
    drive(0,0);
    advance(30);
    tuning.set("throttleRampUp",rise);
    drive(100,0);
    const throttle=advance(15).throttle;
    tuning.reset();
    advance(270);
    tuning.set("driveBrakeForce",force);
    drive(0,100);
    const speed=advance(30).vehicleSpeed;
    const deceleration=speed-advance(30).vehicleSpeed;
    stop();
    return {throttle,deceleration};
  }
  const soft=sample(30,40),firm=sample(140,180);
  assert.ok(Math.abs(soft.throttle-12)<1 && Math.abs(firm.throttle-56)<1);
  assert.ok(firm.deceleration>soft.deceleration+1);
});
test("taps, reverse and steering at a standstill preserve the rear pivot",()=>{
  const {d,wheels}=rig("sierra");
  d.step(.08,0,1,1);
  assert.ok(-wheels.steer>0 && -wheels.steer<.12);
  d.step(.5,0,1,1);
  assert.ok(-wheels.steer>.5);
  assert.equal(d.rotation,0);
  assert.equal(d.distance,0);
  d.step(.1,-2,1,1);
  assert.ok(d.rotation<0 && d.distance<0);
  assert.ok(Math.abs(d.drift)<.00001);
  d.reset();
  assert.ok(wheels.steer===0);
  d.step(1,-9,1,.65);
  assert.ok(Math.abs(d.lateral)<=chassisFor("sierra").mu*9.81*.65+.001);
});

test("wet-trail steering stays within tire grip as parking turns blend into cornering",()=>{
  const wetDirt=.72*tireGrip(1)*normalLoad(.2);
  const strong={lock:40,response:8,returnRate:1,authority:.8,gain:1.8};
  const dt=1/150;
  for(const id of Object.keys(vehicles) as VehicleModel[]) {
    const {car,d,wheels}=rig(id);
    const driven=car.frontDrive ? "front":"rear";
    const limit=car.mu*9.81*wetDirt;
    for(const speed of [-6,3.5,5.75,6.5,8,14]) for(const turn of [-1,1]) {
      d.reset();
      for(let i=0;i<180;i++) {
        d.step(dt,speed,turn,wetDirt,turn<0 ? strong:undefined);
        assert.ok(Math.abs(d.lateral)<=limit+1e-6,id+" lateral force at "+speed);
        // Use the distance covered by the vehicle. The driven axle spins
        // at a different rate during a tight front-wheel-drive turn.
        const turning=Math.abs(d.rotation*d.distance)/(dt*dt);
        assert.ok(turning<=limit+1e-6,id+" cornering at "+speed+" m/s reached "+turning);
        assert.ok(Math.abs(wheels.left[driven]+wheels.right[driven]-2)<1e-6);
      }
      assert.ok(Math.sign(d.rotation)===Math.sign(turn*speed),id);
    }
  }
});

test("loose ground lowers turning rate without changing steering lock on the way into a bend",()=>{
  function bend(id:VehicleModel,grip:number,speed:number) {
    const {d,wheels}=rig(id);
    for(let i=0;i<72;i++)d.step(1/60,speed,1,grip);
    const state=d.step(.02,speed,1,grip);
    return {wheel:wheels.steer,yaw:state.rotation/.02};
  }
  for(const id of ["runner","integra"] as const) {
    const wet=.72*tireGrip(1);
    const dryTurn=bend(id,1,5.75), wetTurn=bend(id,wet,5.75);
    assert.equal(dryTurn.wheel,wetTurn.wheel);
    assert.ok(wetTurn.yaw<dryTurn.yaw,id);
    assert.deepEqual(bend(id,1,2),bend(id,wet,2));
  }
});

test("lateral forces, springs and wheel speeds stay bounded through a highway bend",()=>{
  for(const id of Object.keys(vehicles) as VehicleModel[]) {
    const {car,d,wheels}=rig(id);
    const driven=car.frontDrive ? "front":"rear";
    for(let i=0;i<180;i++) {
      d.step(1/60,28,i<60 ? 0:1,.74);
      assert.ok(Math.abs(d.rotation*60*28)<=car.mu*9.81*.74+.01,id);
      assert.ok(Math.abs(wheels.left[driven]+wheels.right[driven]-2)<.00001,id);
    }
    assert.ok(d.rotation>0 && wheels.right.steer<0 && wheels.left.front>wheels.right.front,id);
    assert.ok(d.ride.roll>0 && d.ride.roll<.1,id);
    d.step(2,28,0,1);
    assert.ok(Math.abs(d.ride.roll)<.001 && Math.abs(d.lateral)<.02,id);
  }
});

test("springs squat under acceleration, dive under braking and leave all hubs on the road",()=>{
  const {d,car}=rig("miata");
  const {root,layout}=createTestCar("miata","");
  const assembly=new T.Group();
  assembly.add(root);
  const hubs=root.children.filter(c=>c.name==="wheel");
  const centers=hubs.map(h=>h.getWorldPosition(new T.Vector3()));
  const ride=suspension(assembly,hubs,layout,car);
  for(let i=1;i<=90;i++) d.step(1/60,4*i/60,0,1);
  assert.ok(d.ride.pitch<-.01);
  for(let i=1;i<=30;i++) d.step(1/60,6-7*i/60,1,1);
  assert.ok(d.ride.pitch>.01);
  ride(d.ride);
  assert.equal(hubs.length,4);
  hubs.forEach((h,i)=>assert.ok(h.getWorldPosition(new T.Vector3()).distanceTo(centers[i])<1e-6));
  const rise=bridgeJoint(-768,-420);
  d.step(.1,2.5,0,1,undefined,rise,0);
  assert.ok(d.ride.heave>0);
  assert.equal(bridgeJoint(-768,0),0);
});

test("planetary gear teeth satisfy the speed constraint even in reverse",()=>{
  for(const carrier of [-12,0,25,100]) {
    const {ring,planet}=planetSpeeds(100,carrier,13,11);
    assert.ok(Math.abs((100-carrier)*13+(ring-carrier)*35)<1e-8);
    assert.ok(Math.abs((100-carrier)*13+planet*11)<1e-8);
  }
});

test("keyboard inputs yield to braking, fine control, and loss of focus",()=>{
  const street=streetSession();
  const events=new EventTarget(),touch=street.drivePad;
  const gears:string[]=[];
  Object.assign(globalThis,{window:events,HTMLElement:class {},HTMLInputElement:class {},
    HTMLTextAreaElement:class {},HTMLSelectElement:class {},
    document:Object.assign(new EventTarget(),{querySelector:(q:string)=>({click:()=>gears.push(q)})})});
  const controls=createDriveControls({touch,isEnabled:()=>true});
  const press=(key:string,repeat=false)=>events.dispatchEvent(Object.assign(new Event("keydown"),{key,repeat}));
  press("1");press("1",true);press("2");press("3");
  assert.deepEqual(gears,["R","N","D"].map(g=>'[data-group="trans"] [data-value="'+g+'"]'));
  press("Shift");press("W");press("ArrowLeft");
  assert.deepEqual(controls.read(),{throttle:30,brake:0,steering:-.5,reset:false});
  touch.set("brake",17);press("s");press("r");
  assert.deepEqual(controls.read(),{throttle:0,brake:32,steering:-.5,reset:true});
  assert.equal(controls.read().reset,false);
  street.keys.add("w");
  controls.clear();
  assert.ok(street.keys.has("w"),"the parking brake must not release a walking key");
  assert.equal(controls.read().throttle,0);
  touch.set("throttle",42);
  touch.set("steering",-.23);
  assert.deepEqual(controls.read(),{throttle:42,brake:0,steering:-.23,reset:false});
  press("s");
  assert.deepEqual(controls.read(),{throttle:0,brake:100,steering:-.23,reset:false});
  events.dispatchEvent(Object.assign(new Event("keyup"),{key:"s"}));
  assert.equal(controls.read().throttle,0);
  press("W");
  touch.set("brake",16);
  assert.deepEqual(controls.read(),{throttle:0,brake:16,steering:-.23,reset:false});
  events.dispatchEvent(new Event("blur"));
  assert.deepEqual(controls.read(),{throttle:0,brake:100,steering:0,reset:false});
  events.dispatchEvent(new Event("focus"));
  press("W",true);
  assert.deepEqual(controls.read(),{throttle:0,brake:0,steering:0,reset:false});
  controls.dispose();
  press("w");
  assert.equal(controls.read().throttle,0);
});

test("fleet cutaways follow the crank and opposed piston pairs move together",()=>{
  for(const id of Object.keys(vehicles) as VehicleModel[]) {
    if(!isTestDrive(id)) continue;
    const {layout,preset}=createTestCar(id,"");
    const root=new T.Group();
    const update=fleetPowertrain(id,root,layout,()=>{});
    const pistons=Array.from({length:preset.cylinders},(_,i)=>root.getObjectByName("Piston "+(i+1))!);
    assert.ok(root.getObjectByName("Muffler"));
    for(let i=0;i<12;i++) {
      update({...stoppedTelemetry,crankAngle:i*Math.PI/6},1/60,12,true);
      for(const piston of pistons) assert.ok(piston.position.y>.106 && piston.position.y<.192,id);
      if(preset.layout==="Flat") {
        for(let j=0;j<3;j++) assert.ok(Math.abs(pistons[j].position.y-pistons[j+3].position.y)<1e-8);
      }
      assert.ok(new T.Box3().setFromObject(root).min.y>0,id);
    }
    update(stoppedTelemetry,1/60,0,false);
    assert.ok(root.children.every(child=>!child.visible));
  }
});

test("the reference cars report crank load under power and cut combustion on overrun",()=>{
  for(const [model,peak] of [["integra",260],["sierra",519.3]] as const) {
    const {step,drive,stop}=bench(model,60);
    try {
      drive(100,0);
      for(let i=0;i<420;i++){
        const t=step();
        if(t.throttle>98){
          assert.ok(t.firing && t.load!==undefined,model);
          assert.ok(Math.abs(t.load-t.inputTorque/peak)<.0001);
        }
      }
      drive(0,0);
      for(let i=0;i<54;i++)step();
      const coast=step();
      assert.ok(coast.running && coast.engineRpm>1550 && coast.vehicleSpeed>2);
      assert.equal(coast.firing,false);
      assert.equal(coast.load,0);
      drive(25,0);
      for(let i=0;i<30;i++)step();
      assert.ok(step().firing);
    } finally {stop();}
  }
});

test("exhaust leaves the actual outlets, stays behind the moving car, then clears",()=>{
  for(const id of Object.keys(vehicles) as VehicleModel[]) {
    const scene=new T.Scene(),assembly=new T.Group();
    const emit=tailVapor(scene,assembly,id);
    const vapor=scene.getObjectByName("Tailpipe vapor") as T.InstancedMesh;
    const matrix=new T.Matrix4();
    emit({...stoppedTelemetry,running:true,engineRpm:800},.1,true);
    assert.ok(vapor.visible && vapor.count===outlets[id].length,id);
    vapor.getMatrixAt(0,matrix);
    const previous=new T.Vector3().setFromMatrixPosition(matrix);
    assembly.position.x-=20;
    emit(stoppedTelemetry,.01,true);
    vapor.getMatrixAt(0,matrix);
    assert.ok(new T.Vector3().setFromMatrixPosition(matrix).distanceTo(previous)<.1,id);
    emit({...stoppedTelemetry,running:true,engineRpm:3100,firing:false},1,true);
    assert.ok(!vapor.visible);
  }
});

test("gravity alone does not squat the springs while braking on a slope loads the downhill axle",()=>{
  const {d,car}=rig("sierra");
  for(const sign of [1,-1]){
    d.reset();
    const grade=.12*sign;
    const step=(v:number)=>d.step(1/60,v,0,normalLoad(grade),undefined,0,0,grade);
    let speed=0;
    for(let i=0;i<180;i++){
      speed-=(9.81*grade+car.drag*speed*Math.abs(speed)/car.mass)/60;
      step(speed);
    }
    assert.ok(Math.abs(d.ride.pitch)<.0001);
    for(let i=0;i<180;i++)step(0);
    assert.ok(sign*d.ride.pitch<-.003);
  }
});
