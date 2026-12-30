import { test } from "node:test";
import assert from "node:assert/strict";
import { pedestrianBrake } from "../src/components/powertrain/pedestrianBrake";
import { integraLayout, unitsPerMetre, vehicleLayout } from "../src/components/powertrain/layout";

const clear=()=>1;
for(const model of ["integra","sierra"] as const) {
  const rear=(model==="integra" ? integraLayout:vehicleLayout).rearAxleX/unitsPerMetre;
  test(model+" sees the wet Harbor Drive crossing beyond the old 11 m collision radius",()=>{
    const assist=pedestrianBrake(model,rear);
    const person={x:-15,z:-1.9,facing:Math.PI/2,walking:true};
    const check=(grip:number,trace=clear)=>assist.update({people:[person]},trace,.05,0,0,0,true,20*.44704,0,grip);
    assert.equal(check(.74,()=>.5),undefined);
    assert.equal(check(1),"Ahead");
    assert.equal(check(.74),"Brake");
  });

  test(model+" warns for a tight crossing behind a walker without applying the brakes",()=>{
    const assist=pedestrianBrake(model,rear);
    // East approach on Harbor Drive. The walker is about to clear the
    // driver's half of the road when the nose reaches the crosswalk.
    const person={x:-1010.075,z:-1441.66,facing:Math.PI/2,walking:true};
    const check=(x:number,trace=clear)=>assist.update({people:[person]},trace,.05,x,-1441.85,0,true,8.7,0,.74);
    assert.equal(check(-995.22,()=>.7),undefined);
    assert.equal(check(-995.22),"Ahead");
    person.z=-1440.98;
    assert.equal(check(-1000.45),"Ahead");
    person.z=-1439.75;
    assert.equal(check(-1005.69),undefined);
    person.z=-1441.85;
    assert.equal(check(-1005.69),"Brake");
  });

  test(model+" holds the brakes as the stopping distance shrinks under a wet stop",()=>{
    const assist=pedestrianBrake(model,rear);
    const person={x:-15,z:-1.3,facing:Math.PI/2,walking:true};
    let velocity=8.9,x=0;
    const tick=()=>assist.update({people:[person]},clear,.05,x,0,0,true,velocity,0,.74);
    for(let i=0;i<42;i++){
      assert.equal(tick(),"Brake");
      x-=velocity*.05;
      velocity=Math.max(0,velocity-.25);
      person.z+=1.07*.05;
    }
    assert.equal(velocity,0);
    person.z=2;
    for(let i=0;i<12;i++)tick();
    assert.equal(assist.alert,undefined);
  });

  test(model+" warns, brakes and waits for a walker crossing the nose",()=>{
    const assist=pedestrianBrake(model,rear);
    const person={x:-9,z:-1.65,facing:Math.PI/2,walking:true};
    const check=(v=5)=>assist.update({people:[person]},clear,.05,0,0,0,true,v,0,1);
    assert.equal(check(),"Ahead");
    person.x=-6;
    assert.equal(check(),"Brake");
    person.x=-4;
    person.z=.8;
    for(let i=0;i<20;i++)assert.equal(check(0),"Brake");
    person.z=2;
    assert.equal(check(0),"Brake");
    for(let i=0;i<10;i++)check(0);
    assert.equal(assist.alert,undefined);
    assert.equal(check(5),undefined);
  });

  test(model+" ignores foot traffic outside the path, behind walls, or on a different floor",()=>{
    const assist=pedestrianBrake(model,rear);
    const p={x:0,z:-5,height:0};
    const check=(trace=clear,forward=true,v=6)=>assist.update({people:[p]},trace,.05,0,0,Math.PI/2,forward,v,0,1);
    assert.equal(check(()=>.6),undefined);
    assert.equal(check(clear,false),undefined);
    assert.equal(check(clear,true,.8),undefined);
    p.height=4;
    assert.equal(check(),undefined);
    p.height=0;
    p.x=2.1;
    assert.equal(check(),undefined);
    p.x=0;
    assert.equal(check(),"Brake");
    assert.equal(check(clear,false),undefined);
    assert.equal(assist.alert,undefined);
  });

  test(model+" follows the nose through a right turn and responds earlier on wet pavement",()=>{
    const assist=pedestrianBrake(model,rear);
    const p={x:-5,z:-3.8};
    const check=(k:number,grip=1)=>assist.update({people:[p]},clear,.05,0,0,0,true,5,k,grip);
    assert.equal(check(0),undefined);
    assert.equal(check(.15),"Brake");
    assist.clear();
    p.z=0;
    p.x=model==="integra" ? -7.9:-7.5;
    assert.equal(check(0),"Ahead");
    assert.equal(check(0,.74),"Brake");
  });
}
