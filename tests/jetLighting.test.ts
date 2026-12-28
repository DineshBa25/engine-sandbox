import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {advanceJet,jetFlight,sticks} from "../src/aircraft/jet/flight";
import {lightCycle,exteriorLights} from "../src/aircraft/jet/exteriorLights";

test("738 red beacons cover pushback and engine operation, white strobes stay off at the stand",()=>{
  const s=jetFlight("stand");
  assert.deepEqual(lightCycle(s,false),{white:0,red:0});
  s.tug!.phase="push";
  assert.deepEqual(lightCycle(s,false),{white:0,red:1});
  s.tug!.phase="clear";
  s.engines[1].enabled=true;
  assert.equal(lightCycle(s,false).red,1);
  s.lampTime=.6;
  assert.equal(lightCycle(s,false).white,0);
  s.brake=false;
  s.throttle=1;
  assert.equal(lightCycle(s,false).white,1);
});

test("4x cruise keeps the 738 white flash at 50 per real minute and reduced motion holds steady",()=>{
  const s=jetFlight("final"),input=sticks();
  const fixed=lightCycle(s,true);
  let flashes=0,previous=0;
  for(let i=0;i<360;i++){
    advanceJet(s,input,4/60,1,1,0,1/60);
    const {white,red}=lightCycle(s,false);
    if(white && !previous)flashes++;
    assert.equal(white*red,0);
    assert.deepEqual(lightCycle(s,true),fixed);
    previous=white;
  }
  assert.ok(Math.abs(s.elapsed-24)<.00001);
  assert.equal(flashes,5);
});

test("the position lights and white strobes follow only their own winglet",()=>{
  const plane=new T.Group(),tips=[new T.Group(),new T.Group()];
  const lights=exteriorLights(plane,tips);
  const sources=plane.getObjectByName("Aircraft signal lights") as T.InstancedMesh;
  const s=jetFlight("final"),matrix=new T.Matrix4();
  function locations(){
    lights(s,1);
    return Array.from({length:sources.count},(_,i)=>{
      sources.getMatrixAt(i,matrix);
      return new T.Vector3().setFromMatrixPosition(matrix);
    });
  }
  const before=locations();
  assert.equal(before.length,9);
  tips[0].matrix.makeRotationX(.062);
  const after=locations();
  for(const [i,p] of before.entries()){
    if(p.z<0)p.applyMatrix4(tips[0].matrix);
    assert.ok(p.distanceTo(after[i])<.00001);
  }
});
