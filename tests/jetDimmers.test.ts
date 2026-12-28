import test from "node:test";
import assert from "node:assert/strict";
import {dialAt,dialsAt,dimmerDefaults,displayGain,displayKeys,knobAngle,plates,plateSize,stationFor,stations} from "../src/aircraft/jet/dimmers";
import {jetFlight} from "../src/aircraft/jet/flight";

test("all twelve physical dimmers match their touch targets and the mirrored right panel",()=>{
  const all=stations.flatMap(station=>{
    const keys=dialsAt(station);
    for(const {key,x,y} of keys){
      assert.equal(stationFor(key),station);
      assert.equal(dialAt(station,x,y),key);
    }
    assert.equal(dialAt(station,1,.25),undefined);
    assert.equal(dialAt(station,.2,-.01),undefined);
    return keys.map(d=>d.key);
  });
  assert.deepEqual(all.sort(),Object.keys(dimmerDefaults).sort());
  assert.equal(dialAt("Captain",.12,.8),"outboard");
  assert.equal(dialAt("First officer",.12,.8),"rightIn");
  assert.equal(dialAt("Captain",.4,.22),"main");
  for(const [w,h] of [[320,480],[568,320],[390,844],[768,1024],[1366,768]]){
    for(const s of stations){
      const {x,y}=plateSize(s,w,h);
      const {rows}=plates[s];
      assert.ok(x<=w-20 && y<=h-153);
      assert.ok(x/rows[0].length>=44 && y/rows.length>=44);
    }
  }
});

test("hangar selections carry into the flight and all six screens keep independent settings",()=>{
  const hangar=jetFlight();
  displayKeys.forEach((key,i)=>{hangar.dimmers[key]=10+i*12;});
  const s=jetFlight("runway",hangar);
  assert.deepEqual(s.dimmers,hangar.dimmers);
  s.dimmers.rightOut=36;
  assert.equal(s.dimmers.outboard,10);
  assert.equal(hangar.dimmers.rightOut,58);
  assert.deepEqual(jetFlight("gannet",hangar).dimmers,hangar.dimmers);
  assert.deepEqual(jetFlight().dimmers,dimmerDefaults);
});

test("rotary pointers and light output run continuously across both stops",()=>{
  assert.ok(displayGain(0,1)>0);
  for(let i=1;i<=100;i++){
    assert.ok(knobAngle(i)<knobAngle(i-1));
    assert.ok(displayGain(i,0)>displayGain(i,.5));
    assert.ok(displayGain(i,.5)>displayGain(i,1));
    assert.ok(displayGain(i,1)>displayGain(i-1,1));
  }
});
