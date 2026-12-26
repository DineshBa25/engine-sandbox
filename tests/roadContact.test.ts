import {test} from "node:test";
import assert from "node:assert/strict";
import {Vector3} from "three";
import {roadContact} from "../src/components/powertrain/roadContact";
import {bench} from "./driveBench";

test("coasting into an obstacle stops once and releases when the path opens",()=>{
  for (const hz of [20,60,120]) for(const direction of [-1,1]) {
    const {step,drive,select,stop}=bench("runner",hz,.5328);
    const signal=(detail:object)=>window.dispatchEvent(new CustomEvent("engine:drive-input",{detail}));
    let present=true,clears=0;
    const tree=roadContact((p,yaw)=>present && p.z*direction>=1 && yaw===.5,()=>{
      signal({blockedTravel:null});
      clears++;
    });
    try {
      select("N");
      drive(0,0,-.155*direction);
      const location=new Vector3();
      for(let i=0;i<hz;i++)step();
      const moving=step();
      assert.ok(moving.vehicleSpeed>1);
      assert.equal(tree.hit(location,.5,direction),null);
      location.z=direction;
      const blockedTravel=tree.hit(location,.5,direction*moving.vehicleSpeed);
      assert.equal(blockedTravel,direction===1 ? "D":"R");
      signal({reset:true,blockedTravel});
      location.z=direction*.99;
      for(let i=0;i<hz*3;i++) {
        const stationary=step();
        assert.equal(stationary.vehicleSpeed,0);
        assert.equal(stationary.outputRpm,0);
        assert.equal(stationary.brake,0);
        assert.equal(tree.hit(location,0,0),null);
      }
      assert.equal(clears,0);
      present=false;
      assert.equal(tree.hit(location,0,0),null);
      assert.equal(clears,1);
      for(let i=0;i<hz;i++)step();
      const free=step();
      assert.ok(free.vehicleSpeed>1);
      assert.equal(free.rollingGear,blockedTravel);
    } finally {stop();}
  }
});

test("contact allows escape against gravity and a second impact after backing away",()=>{
  for(const into of ["D","R"]) {
    const {step,drive,select,stop}=bench("runner",60);
    const sign=into==="D" ? 1:-1;
    const signal=(detail:object)=>window.dispatchEvent(new CustomEvent("engine:drive-input",{detail}));
    const wall=roadContact(p=>p.z*sign>=1,()=>signal({blockedTravel:null}));
    const location=new Vector3(0,0,sign);
    try {
      signal({reset:true,blockedTravel:wall.hit(location,0,sign)});
      select(into);
      drive(100,0,-.08*sign);
      for(let i=0;i<240;i++)assert.equal(step().outputRpm,0);
      const away=sign>0 ? "R":"D";
      select(away);
      for(let i=0;i<90;i++)step();
      const backing=step();
      assert.equal(backing.rollingGear,away);
      assert.ok(backing.vehicleSpeed>.4);
      location.z=0;
      assert.equal(wall.hit(location,0,-sign),null);
      drive(0,100,-.08*sign);
      for(let i=0;i<120;i++)step();
      select("N");
      drive(0,0,-.08*sign);
      for(let i=0;i<120;i++)step();
      assert.equal(step().rollingGear,into);
      assert.ok(step().vehicleSpeed>.4);
      location.z=sign;
      assert.equal(wall.hit(location,0,sign),into);
    } finally {stop();}
  }
});

test("a vehicle reset removes a stationary contact in either direction",()=>{
  for(const sign of [1,-1]) {
    const {step,drive,select,stop}=bench("integra",60);
    const signal=(detail:object)=>window.dispatchEvent(new CustomEvent("engine:drive-input",{detail}));
    try {
      signal({reset:true,blockedTravel:"both"});
      select("N");
      drive(0,0,.12*sign);
      for(let i=0;i<60;i++)assert.equal(step().vehicleSpeed,0);
      signal({reset:true});
      for(let i=0;i<60;i++)step();
      assert.ok(step().vehicleSpeed>.5);
    } finally {stop();}
  }
});

test("an obstacle reaching a stationary car holds both directions until cleared or relocated",()=>{
  let present=true,clears=0;
  const crossing=roadContact(()=>present,()=>clears++);
  const location=new Vector3();
  assert.equal(crossing.hit(location,0,0),"both");
  for(let i=0;i<120;i++)assert.equal(crossing.hit(location,0,0),null);
  assert.equal(clears,0);
  present=false;
  assert.equal(crossing.hit(location,0,0),null);
  assert.equal(clears,1);
  present=true;
  assert.equal(crossing.hit(location,0,0),"both");
  crossing.clear();
  crossing.clear();
  assert.equal(clears,2);
});
