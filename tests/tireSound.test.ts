import {test} from "node:test";
import assert from "node:assert/strict";
import {rollingLevels,type TireContact} from "../src/city/tireSound";
import {forecourtRide,type JointHit} from "../src/city/forecourtRide";
import {grateRide} from "../src/city/drainage";
import {station} from "../src/city/fuel";
import {home} from "../src/city/plan";
import {integraLayout,vehicleLayout,unitsPerMetre as scale} from "../src/components/powertrain/layout";

const sedan:TireContact={speed:20,radius:.322,lateral:0,slip:0,brakeSlip:0,bump:0,gravel:false,cabin:false};
test("street inlet strikes follow the near wheels in both directions, including fast passes",()=>{
  for(const layout of [integraLayout,vehicleLayout])for(const sign of [-1,1])for(const speed of [5,36]) {
    const axles={front:layout.frontAxleX/scale,rear:layout.rearAxleX/scale,half:layout.wheelCenterZ/scale};
    const ride=grateRide(axles);
    const driver={...home.truck,heading:Math.PI/2,x:-992.345-axles.half};
    const hits:(JointHit&{time:number})[]=[];
    for(let i=0;i<=Math.ceil(12/(.03*speed));i++){
      driver.z=-404+sign*(6-i*.03*speed);
      for(const hit of ride(driver,.03,speed))hits.push({...hit,time:i*.03+hit.delay});
    }
    assert.equal(hits.length,4);
    assert.ok(hits.every(h=>h.steel && h.side===-1));
    assert.equal(hits[0].front,sign>0);
    assert.ok(Math.abs((hits[1].time-hits[0].time)*speed-.68)<1e-6);
    assert.ok(Math.abs((hits[2].time-hits[0].time)*speed-(axles.rear-axles.front))<1e-6);
  }
});

test("a transverse crossing on Market Street stays silent off the grate, when parked or after a warp",()=>{
  const ride=grateRide({front:-1.4,rear:1.4,half:.8});
  const driver={...home.truck,x:-982,z:-413.145,heading:0};
  assert.equal(ride(driver,.05,24).length,0);
  driver.x-=1.2;
  const hit=ride(driver,.05,24);
  assert.equal(hit.length,2);
  assert.ok(hit.every(h=>h.front && h.side===1));
  driver.x+=1.2;
  assert.equal(ride(driver,.05,0).length,0);
  driver.x-=10;
  assert.equal(ride(driver,.05,6).length,0);
  driver.z=-416.45;
  for(let i=0;i<20;i++){
    driver.x+=.6;
    assert.equal(ride(driver,.05,12).length,0);
  }
});

test("the tyre strikes at both ends of the pad follow each wheelbase in either direction",()=>{
  for(const layout of [integraLayout,vehicleLayout])for(const direction of [-1,1]) {
    const axles={front:layout.frontAxleX/scale,rear:layout.rearAxleX/scale,half:layout.wheelCenterZ/scale};
    const ride=forecourtRide(axles);
    const driver={...home.truck,heading:0,z:station.z-2.8,height:0};
    const hits:(JointHit&{time:number})[]=[];
    for(let i=0;i<=200;i++) {
      driver.x=station.x+direction*(-18+.18*i);
      const contact=ride(driver,.03,6)!;
      for(const hit of contact.hits)hits.push({...hit,time:i*.03+hit.delay});
      if(i===100)assert.equal(contact.concrete,1);
      if(i===0)assert.equal(contact.concrete,0);
    }
    const lips=hits.filter(h=>h.steel && h.side===1);
    assert.equal(lips.length,8);
    assert.equal(hits.filter(h=>!h.steel).length,20);
    assert.equal(lips[0].front,direction<0);
    assert.ok(Math.abs(lips[2].time-lips[0].time-(axles.rear-axles.front)/6)<1e-6);
  }
});

test("a fast sample catches both steel edges but parking, stepping out and warping stay quiet",()=>{
  const ride=forecourtRide({front:-1.4,rear:1.4,half:.8});
  const pose={...home.truck,heading:0,x:station.x+14,z:station.z-2.8,height:0};
  assert.equal(ride(pose,.1,12)!.hits.length,0);
  pose.x-=1.2;
  const hits=ride(pose,.1,12)!.hits;
  assert.equal(hits.length,4);
  assert.ok(hits.every(h=>h.front && h.steel && h.delay>=0 && h.delay<=.036));
  assert.equal(ride(pose,.05,0)!.hits.length,0);
  pose.x-=20;
  assert.equal(ride(pose,.05,5)!.hits.length,0);
  assert.equal(ride({...pose,x:0},.05,4),undefined);
  assert.equal(ride({...pose,x:station.x+4},.05,4)!.hits.length,0);
});

test("rolling sound follows the wheels on lift, through reverse and down to rest",()=>{
  const dry=rollingLevels(sedan,0);
  const stop=rollingLevels({...sedan,speed:0,brakeSlip:.15,slip:.4,bump:.81,gravel:true},1);
  for(const k of ["low","wind","tread","spray","stones","squeal","bump"] as const)assert.equal(stop[k],0);
  assert.deepEqual(rollingLevels({...sedan,speed:-20},0),dry);
  const fast=rollingLevels({...sedan,speed:30},0);
  assert.ok(fast.tread>dry.tread && fast.wind>2*dry.wind);
  assert.equal(dry.spray+dry.stones+dry.squeal+dry.bump,0);
  const truck=rollingLevels({...sedan,radius:.45},0);
  assert.ok(truck.cavity<dry.cavity && truck.low>dry.low);
});

test("rumble strip pitch follows distance along the grooves in either gear",()=>{
  const crossing={...sedan,speed:15.24,grooves:{right:1,left:0,alignment:1}};
  const v=rollingLevels(crossing,1);
  assert.ok(v.side>0 && v.rumble>0 && Math.abs(v.impacts-50)<1e-6);
  assert.deepEqual(rollingLevels({...crossing,speed:-15.24},1),v);
  for(const contact of [{speed:0},{gravel:true},{grooves:{...crossing.grooves,alignment:0}}]) {
    assert.equal(rollingLevels({...crossing,...contact},0).rumble,0);
  }
});

test("wetness, slip, weight transfer and suspension compression affect separate layers",()=>{
  const side=rollingLevels({...sedan,lateral:6,slip:.11},0);
  const wet=rollingLevels({...sedan,lateral:-6,slip:.11},1);
  assert.ok(side.squeal>wet.squeal && wet.spray>0);
  assert.equal(wet.pan,-side.pan);
  const pass=rollingLevels({...sedan,gravel:true,bump:.62,slip:.2},.4);
  assert.ok(pass.stones>0 && pass.bump>0 && pass.squeal===0);
  const easy=rollingLevels({...sedan,brakeSlip:.03},0);
  const stop=rollingLevels({...sedan,brakeSlip:.14},0);
  assert.ok(stop.squeal>easy.squeal && easy.squeal===0);
});
