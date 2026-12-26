import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { fieldEdges } from "../src/city/aviation/fieldEdges";
import { scenery } from "../src/city/scenery";
import { curbHeight } from "../src/city/paving";

test("the field fence keeps both public sidewalks and the apron entrance clear",t=>{
  const document=globalThis.document;
  t.after(()=>Object.assign(globalThis,{document}));
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  fieldEdges(city);
  for(const side of [-1,1]){
    const at=(d:number)=>(side===1 ? -216:108)+side*d;
    for(let x=-1740;x<=140;x++){
      const gate=side===1 && x>=-35 && x<=-19;
      if(gate)continue;
      assert.ok(!city.solids.blocked(x,at(9.1),0,.65));
      assert.equal(city.pavingTops.height(x,at(9.1)),curbHeight);
    }
    assert.ok(city.solids.blocked(-1128,at(14.4),0,.28));
    assert.equal(city.solids.beamReach(-1128,1,at(9),-1128,1,at(18)),1);
    assert.ok(!city.solids.blocked(-1128,at(14.4),3,.28));
  }
  for(let z=-208;z<=-178;z+=.25){
    for(const x of [-30,-27,-24]){
      assert.ok(!city.solids.blocked(x,z,0,1.2));
      assert.equal(city.pavingTops.height(x,z),undefined);
    }
    for(const x of [-276,-83,-36,-18])assert.ok(!city.solids.blocked(x,z,0,.4));
  }
  for(let x=-1750;x<=150;x+=5)assert.ok(!city.solids.blocked(x,0,0,20));
  assert.ok(city.solids.blocked(-1267,96.51,0,.3));
  assert.ok(!city.solids.blocked(-1270,96.51,0,.6));
});
