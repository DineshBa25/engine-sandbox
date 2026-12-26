import { test } from "node:test";
import assert from "node:assert/strict";
import { pedestrianBrake } from "../src/components/powertrain/pedestrianBrake";
import { integraLayout, unitsPerMetre, vehicleLayout } from "../src/components/powertrain/layout";

const clear=()=>1;
for(const model of ["integra","sierra"] as const) {
  const rear=(model==="integra" ? integraLayout:vehicleLayout).rearAxleX/unitsPerMetre;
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
