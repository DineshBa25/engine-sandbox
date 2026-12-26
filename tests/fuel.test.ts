import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {capacity,forecourt,fuelRate,fuelSystem,gallon,pumps,station} from "../src/city/fuel";
import {fillingStation} from "../src/city/fillingStation";
import {scenery} from "../src/city/scenery";
import {directions} from "../src/city/navigation";
import {blocks,home} from "../src/city/plan";
import {stoppedTelemetry} from "../src/components/powertrain/layout";

const car={...home.truck,x:pumps[0].x,z:pumps[0].z+2.85};
const off=stoppedTelemetry;
const idle={...off,running:true,engineRpm:820};

test("Library Street has two through driveways, accessible pump lanes and a walk-in store",t=>{
  const document=globalThis.document;
  t.after(()=>Object.assign(globalThis,{document}));
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  fillingStation(city,blocks.find(b=>b.x===station.x && b.z===-270)!);
  for(const pump of pumps) {
    assert.ok(city.solids.blocked(pump.x,pump.z));
    for(const dir of [-1,1]) {
      const p={...car,x:pump.x,z:pump.z+dir*2.85};
      for(let x=station.x-46.9;x<=station.x+46.9;x+=.3) {
        assert.ok(!city.solids.blocked(x,p.z,0,1.2));
        const y=city.pavingTops.height(x,p.z);
        assert.ok(y!==undefined && y<=.06);
      }
      assert.ok(fuelSystem("sierra").step(p,off,0,false)?.take);
    }
  }
  for(let z=station.z+12;z<station.z+22;z+=.1)
    assert.ok(!city.solids.blocked(station.x,z,0,.38));
  assert.ok(city.solids.blocked(station.x+3,station.z+16.1,0,.38));
  assert.ok(city.solids.blocked(station.x,station.z,5.2,.1));
  const navigation=directions(station.name);
  navigation.update(home.truck);
  assert.ok(navigation.state.metres>500);
  navigation.update({...car,x:-1003.55,z:station.z-8,heading:-Math.PI/2});
  assert.equal(navigation.state.instruction,"Turn right");
  navigation.update(forecourt);
  assert.equal(navigation.state.instruction,"Arrived");
});

test("the pump meters actual litres, stops at capacity and cuts out on movement or ignition",t=>{
  const localStorage=globalThis.localStorage;
  const saved=new Map();
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>saved.get(k),setItem:(k:string,s:string)=>saved.set(k,s)}});
  t.after(()=>Object.assign(globalThis,{localStorage}));
  for(const kind of ["integra","sierra"] as const) {
    const f=fuelSystem(kind);
    assert.equal(capacity(kind),(kind==="integra" ? 12.4:24)*gallon);
    assert.equal(f.step(car,idle,.05,false)?.take,undefined);
    assert.equal(f.step(forecourt,off,.05,false),undefined);
    assert.equal(f.step(car,off,.05,true),undefined);
    const start=f.litres;
    f.step(car,off,.05,false)!.take!();
    f.step(car,off,1,false);
    assert.ok(Math.abs(f.litres-start-9*gallon/60)<1e-6);
    f.step(car,{...off,vehicleSpeed:.55},.1,false);
    const before=f.litres;
    assert.equal(fuelSystem(kind).litres,before);
    f.step(car,off,1,false);
    assert.equal(f.litres,before);
    f.step(car,off,1,false)!.take!();
    f.step(car,idle,1,false);
    assert.ok(f.litres<before);
    f.step(car,off,.05,false)!.take!();
    assert.match(f.step(car,off,150,false)!.detail,/Full/);
    assert.equal(f.litres,capacity(kind));
    assert.equal(fuelSystem(kind).litres,capacity(kind));
    assert.equal(f.step(car,off,.05,false)?.take,undefined);
  }
});

test("fuel use follows shaft load, ignition and closed-throttle overrun",()=>{
  const cruise={...idle,engineRpm:2400,vehicleSpeed:20,throttle:23,inputTorque:78};
  assert.equal(fuelRate("sierra",off),0);
  assert.ok(fuelRate("sierra",idle)>fuelRate("integra",idle));
  assert.ok(fuelRate("integra",cruise)>fuelRate("integra",idle));
  assert.equal(fuelRate("integra",{...cruise,throttle:0}),0);
  const f=fuelSystem("integra");
  const help=f.step(forecourt,{...idle,inputTorque:180},50000,false);
  assert.equal(f.litres,0);
  help!.take!();
  assert.equal(f.litres,5);
});
