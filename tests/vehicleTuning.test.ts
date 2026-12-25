import { test } from "node:test";
import assert from "node:assert/strict";
import { tuningKeys, tuningRanges, vehicleTuning } from "../src/controls/vehicleTuning";
import { steeringDefaults } from "../src/components/powertrain/dynamics";
import { roadDefaults } from "../src/components/powertrain/tractiveForce";
import { vehicles, type VehicleModel } from "../src/components/powertrain/vehicles";

function storage() {
  const data = new Map<string,string>();
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:(key:string)=>data.get(key) ?? null,
    setItem:(key:string,value:string)=>data.set(key,value),
  }});
  return data;
}

test("tuning preserves stock steering, gearing limits and throttle behavior across the fleet",()=>{
  storage();
  for (const model of Object.keys(vehicles) as VehicleModel[]) {
    const t=vehicleTuning(model).read();
    assert.deepEqual(t.steering,steeringDefaults);
    assert.deepEqual({...roadDefaults,...t.road},roadDefaults);
    assert.equal(t.rampUp,112);
    assert.equal(t.rampDown,120*1.6*1.6);
    assert.equal(t.coastFactor,.18);
    for(const id of tuningKeys) {
      const r=tuningRanges[id];
      assert.ok(t.values[id]>=r.min && t.values[id]<=r.max && r.format(t.values[id]).length>0);
    }
  }
});

test("model settings persist, reset independently and only notify on a real change",()=>{
  storage();
  const truck=vehicleTuning("sierra");
  const stock=truck.read();
  let notifications=0;
  const cleanup=truck.subscribe(()=>notifications++);
  truck.set("driveBrakeForce",100);
  assert.equal(truck.read(),stock);
  truck.set("driveBrakeForce",40);
  truck.set("driveBrakeForce",40);
  assert.equal(notifications,1);
  cleanup();
  truck.set("driveSteeringResponse",7.5);
  truck.set("driveReturnSpeed",175);
  truck.set("throttleRampUp",30);
  const sedan=vehicleTuning("integra");
  assert.deepEqual(sedan.read(),stock);
  sedan.set("driveCreep",0);
  const restored=vehicleTuning("sierra");
  assert.equal(restored.read().road.brakeForce,.4);
  assert.equal(restored.read().steering.response,7.5);
  assert.equal(restored.read().steering.returnRate,1.75);
  assert.equal(restored.read().rampUp,48);
  restored.reset();
  assert.deepEqual(vehicleTuning("sierra").read(),stock);
  assert.equal(vehicleTuning("integra").read().road.creep,0);
  assert.equal(notifications,1);
});

test("corrupt tuning cannot bypass slider ranges, inject grip or mix old values into another vehicle",()=>{
  const data=storage();
  const truck=vehicleTuning("sierra");
  truck.set("driveBrakeForce",145);
  const [key]=data.keys();
  data.set(key,JSON.stringify({driveBrakeForce:400,driveHighSpeedSteer:"26",throttleRampUp:null,
    driveSteeringResponse:7.44,driveLaunchGain:90,grip:0,gear:4}));
  const restored=vehicleTuning("sierra");
  assert.equal(restored.read().road.brakeForce,1);
  assert.equal(restored.read().steering.authority,.45);
  assert.equal(restored.read().rampUp,112);
  assert.equal(restored.read().steering.response,7.5);
  assert.equal(restored.read().road.launchGain,.9);
  assert.ok(!("grip" in restored.read().road));
  assert.ok(!("gear" in restored.read().values));
  restored.set("driveLaunchGain",NaN);
  assert.equal(restored.read().road.launchGain,1);
  data.set(key,"!");
  assert.equal(vehicleTuning("sierra").read().steering.response,8);
});

test("unavailable storage keeps live changes usable",()=>{
  Object.defineProperty(globalThis,"localStorage",{configurable:true,get(){throw Error("blocked");}});
  const tuning=vehicleTuning("miata");
  tuning.set("driveSteeringLock",21);
  assert.equal(tuning.read().steering.lock,21);
  assert.equal(vehicleTuning("miata").read().steering.lock,32);
  tuning.reset();
  assert.equal(tuning.read().steering.lock,32);
});
