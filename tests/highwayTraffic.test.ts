import {test} from "node:test";
import assert from "node:assert/strict";
import {cityTraffic, locate, touchesCar, turnCurvature, turnSignal} from "../src/city/mobility";
import {crossingCenter, lanes, ridgeJunction, stopBar} from "../src/city/junctions";
import {trafficBody} from "../src/city/fleet/specs";
import {driverBody} from "../src/city/fleet/footprint";
import {weatherFront} from "../src/city/weather/conditions";
import {downhill, uphill} from "../src/city/highlands/highwayTraffic";
import {highwayEdges, normalScale, passTurn, speedChange} from "../src/city/highlands/highway";
import {center, groundAt} from "../src/city/highlands/route";

const approach=(dx:number)=>lanes.find(l=>l.to===ridgeJunction && l.dx===dx)!;
const library=approach(0);

test("a Library Street car follows both grades, signals around the island and returns to Westview",()=>{
  const flow=cityTraffic();
  flow.cars.length=1;
  const c=flow.cars[0];
  Object.assign(c,{lane:library,next:uphill,distance:library.length-60,speed:9});
  locate(c);
  let outbound=false,inbound=false,signal=false,apex=false;
  for(let tick=0;tick<7000;tick++) {
    const {x,z}=c;
    flow.step(.1,tick/10);
    assert.ok(Math.abs(Math.hypot(c.x-x,c.z-z)-c.speed*.1)<.003);
    if(c.lane===downhill)inbound=true;
    if(inbound && c.lane!==downhill)break;
    if(c.lane===uphill)outbound=true;
    if(!c.motion)continue;
    assert.equal(c.floor,groundAt(c.x,c.z));
    if(c.z<speedChange)assert.ok(c.speed<=25*.44704+.01);
    if(c.z>=passTurn.z) {
      assert.ok(Math.abs(Math.hypot(c.x-ridgeJunction.x,c.z-passTurn.z)-passTurn.radius)<.001);
      assert.ok(c.speed<4 && turnCurvature(c)<-.15);
      if(c.x>=ridgeJunction.x)apex=true;
    } else {
      const {inner,outer}=highwayEdges(c.z);
      const d=(c.x-center(c.z))*normalScale(c.z);
      assert.ok(Math.abs(Math.abs(d)-(inner+outer)/2)<.025);
      if(c.z<passTurn.start)assert.equal(Math.sign(d),inbound ? 1:-1);
      if(c.z>passTurn.z-30 && !apex && turnSignal(c,tick/10)<0)signal=true;
    }
  }
  assert.ok(outbound && inbound && signal && apex && c.odometer>6900);
  assert.equal(c.lane.from,ridgeJunction);
  assert.equal(c.floor,0);
  assert.equal(c.motion,undefined);
});

test("Westview drivers wait for a short gap and turn into a clear one in rain",()=>{
  for(const dx of [1,-1]) {
    const flow=cityTraffic();
    flow.cars.length=2;
    const [joining,priority]=flow.cars,lane=approach(dx);
    const line=lane.length-stopBar-trafficBody(joining).length/2;
    Object.assign(joining,{lane,next:uphill,distance:line,speed:0,wait:1});
    Object.assign(priority,{lane:library,next:uphill,distance:library.length-47,speed:9});
    locate(joining);
    locate(priority);
    const rain=weatherFront("Rain");
    let held=0;
    for(let i=0;i<540 && joining.lane===lane;i++) {
      flow.step(.05,i*.05,undefined,undefined,rain);
      if(priority.lane===library){
        assert.equal(joining.admitted,false);
        assert.ok(Math.abs(joining.distance-line)<.001);
        held++;
      }
      assert.ok(Math.hypot(joining.x-priority.x,joining.z-priority.z)>5);
    }
    assert.ok(held>70);
    assert.equal(joining.lane,uphill);
    assert.ok(joining.distance<priority.distance-6);
  }
});

test("the forest crossing holds a downhill car and traffic clears when the walker leaves",()=>{
  const flow=cityTraffic();
  flow.cars.length=1;
  const c=flow.cars[0],walker={x:ridgeJunction.x,z:ridgeJunction.z+crossingCenter};
  Object.assign(c,{lane:downhill,next:ridgeJunction.exits.find(l=>l.dz===-1),distance:downhill.length-48,speed:10});
  locate(c);
  for(let i=0;i<160;i++)flow.step(.05,i*.05,undefined,walker);
  assert.equal(c.speed,0);
  assert.ok(c.z-trafficBody(c).length/2>=ridgeJunction.z+stopBar-.01);
  for(let i=160;i<320;i++)flow.step(.05,i*.05);
  assert.equal(c.lane.from,ridgeJunction);
});

test("a driver behind a stationary pickup brakes on a high bend and keeps the same pose after handoff",()=>{
  const flow=cityTraffic([],true),copy=cityTraffic([],true);
  const c=flow.cars.find(car=>car.lane===uphill && car.z>2770)!;
  const lead={...c,motion:undefined,distance:c.distance+60};
  locate(lead);
  const p=driverBody({...lead,heading:lead.heading+Math.PI},"sierra");
  assert.ok(copy.restore(flow.snapshot()));
  const remote=copy.cars[c.id];
  assert.ok(Math.hypot(remote.x-c.x,remote.z-c.z)<.001 && remote.floor!>50);
  assert.ok(touchesCar(remote,remote.x,remote.z,1,remote.floor));
  assert.ok(!touchesCar(remote,remote.x,remote.z,1,0));
  flow.cars.splice(0,flow.cars.length,c);
  const weather=weatherFront("Rain");
  for(let i=0;i<200;i++)flow.step(.05,i*.05,p,undefined,weather);
  assert.ok(c.blockedByPlayer && c.speed<1e-8 && lead.distance-c.distance>6);
  for(let i=200;i<280;i++)flow.step(.05,i*.05);
  assert.ok(c.speed>5 && c.distance>lead.distance+5);
});
