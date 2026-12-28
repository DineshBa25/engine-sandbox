import assert from "node:assert/strict";
import test from "node:test";
import {Box3,Vector3} from "three";
import {bay} from "../src/aircraft/gannet";
import {behindSeat} from "../src/aircraft/jet/cabin";
import {advanceJet,beginGoAround,jetFlight,sticks} from "../src/aircraft/jet/flight";
import {westbound} from "../src/aircraft/jet/homeCourse";
import {cabinData,passengerProjection} from "../src/aircraft/jet/passengerMap";
import {forecast,routePosition} from "../src/aircraft/jet/progress";
import {passengerEye} from "../src/aircraft/jet/seatback";
import {cabinRows} from "../src/aircraft/jet/shape";

test("the passenger clock follows the active runway forecast in both directions",()=>{
  const s=jetFlight("gannet");
  assert.equal(cabinData(s).seconds,undefined);
  advanceJet(s,sticks(),236);
  for(const home of [false,true]){
    if(home){
      const {x,course}=westbound(s.z);
      Object.assign(s,{x,heading:course,returning:true,gannet:false});
    }
    const data=cabinData(s),p=routePosition(s)!;
    const legs=forecast(s,p);
    assert.ok(data.seconds!>60);
    assert.equal(data.seconds,legs[legs.length-1].seconds);
    assert.equal(data.east,!home);
    assert.equal(data.remaining,p.remaining/1000);
    assert.equal(cabinData({...s,x:s.x-4500}).seconds,undefined);
    assert.equal(cabinData({...s,stalled:true}).seconds,undefined);
  }
});

test("the cabin uses ground velocity, places the aircraft north up and keeps it on the glass",()=>{
  const s=jetFlight("gannet");
  Object.assign(s,{heading:Math.PI/2,speed:100,height:900,x:bay.x,z:-38000,windZ:-10});
  const data=cabinData(s);
  assert.equal(data.track,"090");
  assert.equal(data.speed,396);
  assert.equal(data.air,360);
  const middle=passengerProjection(s,data);
  assert.equal(middle.u,384);
  assert.ok(middle.v<202);
  for(const z of [-76000,-42000,0,22000]){
    const {u,v}=passengerProjection({...s,z,x:6500},data);
    assert.ok(u>25 && u<743 && v>92 && v<314);
  }
});

test("a go-around swaps the crossing for the local pattern and drops the stale prediction",()=>{
  const s=jetFlight("gannet");
  advanceJet(s,sticks(),747);
  assert.ok(cabinData(s).seconds!>0);
  assert.ok(beginGoAround(s));
  const data=cabinData(s);
  assert.equal(data.crossing,false);
  assert.equal(data.seconds,undefined);
  assert.match(data.title,/Gannet Bay.*Go-around/);
  const {u,v}=passengerProjection(s,data);
  assert.ok(u>25 && u<743 && v>92 && v<314);
});

test("a seat shell can hide distant rows but never clips an adjacent headrest or the aisle",()=>{
  for(const chair of ["10A","24F"] as const){
    const eye=new Vector3(...passengerEye(chair));
    const x=cabinRows[parseInt(chair)-2],z=eye.z;
    const box=(distance:number,across:number)=>new Box3(new Vector3(x-distance-.26,3.05,across-.23),
      new Vector3(x-distance+.47,4.30,across+.28));
    assert.ok(behindSeat(eye,x,z,box(6,z)));
    assert.ok(!behindSeat(eye,x,z,box(.809,z)));
    assert.ok(!behindSeat(eye,x,z,box(1.62,0)));
    assert.ok(!behindSeat(eye,x,z,box(0,z)));
    eye.z=0;
    assert.ok(!behindSeat(eye,x,z,box(6,z)));
  }
});
