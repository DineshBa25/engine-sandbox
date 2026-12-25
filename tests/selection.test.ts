import { test } from "node:test";
import assert from "node:assert/strict";
import { selectedVehicle } from "../src/components/powertrain/vehicles";

function select(search:string,model:string|null="miata",paint:string|null="C11B28") {
  Object.assign(globalThis,{location:{search},localStorage:{getItem:(key:string)=>
    key==="sim.model" ? model : key==="sim.paint" ? paint : null}});
  return selectedVehicle();
}

test("returning from flight restores the car and paint together",()=>{
  const last={model:"miata",paint:"c11b28"};
  assert.deepEqual(select("?city"),last);
  assert.deepEqual(select(""),last);
  assert.deepEqual(select("?city&ride=ferry"),last);
  assert.deepEqual(select("?city&vehicle=integra&paint=1F467F"),{model:"integra",paint:"1f467f"});
  assert.deepEqual(select("?paint=E5E5DC"),{model:"miata",paint:"e5e5dc"});
});

test("stock links and missing or invalid colors never borrow a finish from another vehicle",()=>{
  assert.deepEqual(select("?city&vehicle=mini"),{model:"mini",paint:""});
  assert.deepEqual(select("?city&vehicle=miata"),{model:"miata",paint:""});
  assert.deepEqual(select("?city&paint="),{model:"miata",paint:""});
  assert.deepEqual(select("?city&vehicle=carrera&paint=bad"),{model:"carrera",paint:""});
  assert.deepEqual(select("?city",null),{model:"sierra",paint:""});
  assert.deepEqual(select("?city","constructor"),{model:"sierra",paint:""});
  assert.deepEqual(select("?city","sierra","invalid"),{model:"sierra",paint:""});
  assert.deepEqual(select("?city","mustang",null),{model:"mustang",paint:""});
});

test("blocked storage still permits custom finishes from the fleet browser",()=>{
  Object.assign(globalThis,{location:{search:"?city"},localStorage:{getItem:()=>{throw Error("denied");}}});
  assert.deepEqual(selectedVehicle(),{model:"sierra",paint:""});
  location.search="?city&vehicle=integra&paint=363940";
  assert.deepEqual(selectedVehicle(),{model:"integra",paint:"363940"});
});
