import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {advanceJet,jetFlight,sticks} from "../src/aircraft/jet/flight";
import {lightCycle,exteriorLights} from "../src/aircraft/jet/exteriorLights";
import {lightSwitches} from "../src/aircraft/jet/lightSwitches";
import {lightHousings} from "../src/aircraft/jet/wingLights";
import {leadingEdge} from "../src/aircraft/jet/leadingEdge";
import {model} from "../src/city/harbor/model";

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

test("the 738 changes beams for the tow, runway, climb, rollout and stand",()=>{
  const stand=jetFlight("b2");
  stand.tug!.phase="push";
  assert.ok(lightSwitches(stand).beacon);
  assert.ok(!lightSwitches(stand).taxi && !lightSwitches(stand).turnL);
  const s=jetFlight("runway");
  assert.ok(lightSwitches(s).taxi && lightSwitches(s).turnR && !lightSwitches(s).landL);
  s.brake=false;s.throttle=1;
  assert.ok(lightSwitches(s).landL && lightSwitches(s).landR);
  s.height=470;s.gearDown=false;
  assert.ok(lightSwitches(s).landR && !lightSwitches(s).turnR && !lightSwitches(s).taxi);
  const j=jetFlight("final");
  assert.ok(lightSwitches(j).turnL && lightSwitches(j).landL && !lightSwitches(j).taxi);
  j.leg="Rollout";j.ias=20;j.speed=10;j.height=0;
  assert.ok(lightSwitches(j).landL && lightSwitches(j).taxi);
  j.leg="Taxi C";j.speed=3;
  assert.ok(!lightSwitches(j).landR && lightSwitches(j).turnL && lightSwitches(j).taxi);
  j.brake=true;j.speed=0;
  assert.ok(!lightSwitches(j).taxi && !lightSwitches(j).turnL);
});

test("fixed beam housings stay inboard of both folding Krueger assemblies",()=>{
  const s=jetFlight("runway");
  for(const side of [-1,1]){
    const b=model(),root=new T.Group(),actions:((state:typeof s)=>void)[]=[];
    lightHousings(b,side);
    const housing=b.finish();
    housing.computeBoundingBox();
    leadingEdge(root,model(),side,false,actions);
    const leaf=root.getObjectByName("Krueger flaps")!;
    for(let i=0;i<=40;i++){
      s.leading=i/40;
      actions.forEach(move=>move(s));
      root.updateMatrixWorld(true);
      const bounds=new T.Box3().setFromObject(leaf,true);
      const gap=side>0 ? bounds.min.z-housing.boundingBox!.max.z:housing.boundingBox!.min.z-bounds.max.z;
      assert.ok(gap>.05);
    }
  }
});

test("crew changes preserve individual overrides until automatic lighting is restored",()=>{
  const s=jetFlight("final");
  s.lights={landL:false,turnR:false,strobe:false,beacon:false,position:false};
  const selected=lightSwitches(s);
  assert.ok(!selected.landL && selected.landR && selected.turnL && !selected.turnR && !selected.position);
  assert.deepEqual(lightCycle(s,true),{white:0,red:0});
  s.height=3200;
  assert.ok(!lightSwitches(s).landR);
  s.height=140;
  assert.ok(!lightSwitches(s).landL && lightSwitches(s).landR);
  s.lights={};
  assert.deepEqual(lightSwitches(s),lightSwitches(jetFlight("final")));
});

test("a tug and the folding nose leg interlock manual switches without losing the selection",()=>{
  const s=jetFlight("stand");
  s.lights={taxi:true,turnL:true,turnR:true,landL:true,landR:true,strobe:true,beacon:true};
  s.tug!.phase="push";
  const locked=lightSwitches(s);
  assert.ok(locked.beacon && !locked.taxi && !locked.turnL && !locked.turnR && !locked.landL && !locked.landR && !locked.strobe);
  s.tug!.phase="clear";
  assert.ok(lightSwitches(s).taxi && lightSwitches(s).strobe);
  s.gearDown=false;
  assert.ok(!lightSwitches(s).taxi);
  s.gear=.84;s.gearDown=true;
  assert.ok(!lightSwitches(s).taxi && lightSwitches(s).turnR);
  s.gear=1;
  assert.ok(lightSwitches(s).taxi);
});
