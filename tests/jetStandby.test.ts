import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {strip} from "../src/aircraft/flight";
import {bay} from "../src/aircraft/gannet";
import {jetFlight} from "../src/aircraft/jet/flight";
import {landingSignal,pathHeight} from "../src/aircraft/jet/ils";
import {changeStandby,standbyData} from "../src/aircraft/jet/standby";
import {pickStandby} from "../src/aircraft/jet/standbyDisplay";

test("standby pressure survives STD and a change of units without moving the aircraft",()=>{
  const s=jetFlight("hangar");
  assert.equal(standbyData(s).setting,"29.92 IN");
  assert.equal(standbyData(s).speed,undefined);
  changeStandby(s,"units");
  for(let i=0;i<7;i++)changeStandby(s,"increase");
  assert.equal(standbyData(s).setting,"1020 HPA");
  assert.equal(standbyData(s).altitude,180);
  changeStandby(s,"standard");
  assert.equal(standbyData(s).setting,"STD");
  assert.equal(standbyData(s).altitude,0);
  changeStandby(s,"units");
  changeStandby(s,"standard");
  assert.equal(standbyData(s).altitude,180);
  assert.equal(standbyData(s).setting,"30.12 IN");
  assert.equal(s.height,0);
  const jet=jetFlight("runway",s);
  changeStandby(jet,"decrease");
  assert.equal(standbyData(jet).setting,"30.11 IN");
  assert.equal(standbyData(s).setting,"30.12 IN");
});

test("standby APP uses each runway beam, BCRS reverses only localizer sensing and a go-around clears both needles",()=>{
  for(const east of [false,true]){
    const s=jetFlight("final");
    s.x=east ? bay.x-30:strip.start+2500;
    s.z=east ? bay.z+2500:30;
    s.height=pathHeight(2500,east)-12;
    s.heading=east ? Math.PI/2:0;
    s.gannet=east;
    const signal=landingSignal(s)!;
    assert.ok(signal.loc>0 && signal.glide!>0);
    assert.equal(standbyData(s).loc,undefined);
    changeStandby(s,"approach");
    const front=standbyData(s);
    assert.equal(front.heading,east ? 90:0);
    assert.equal(front.loc,signal.loc);
    assert.equal(front.glide,signal.glide);
    changeStandby(s,"approach");
    assert.equal(standbyData(s).loc,-signal.loc);
    assert.equal(standbyData(s).glide,undefined);
    assert.deepEqual(landingSignal(s),signal);
    changeStandby(s,"approach");
    assert.equal(standbyData(s).loc,undefined);
    changeStandby(s,"approach");
    s.leg="Go-around";
    assert.equal(standbyData(s).loc,undefined);
    assert.equal(standbyData(s).glide,undefined);
  }
});

test("standby attitude returns after ten simulated seconds, preserving pressure, heading and airspeed",()=>{
  const s=jetFlight("city");
  s.heading=-Math.PI/2;
  s.ias=29.9;
  assert.equal(standbyData(s).speed,undefined);
  s.ias=30;
  const data=standbyData(s);
  assert.equal(data.speed,30);
  assert.equal(data.heading,270);
  changeStandby(s,"reset");
  assert.equal(standbyData(s).aligning,10);
  s.elapsed+=9.8;
  assert.equal(standbyData(s).aligning,1);
  s.elapsed+=.2;
  assert.deepEqual(standbyData(s),data);
});

test("the standby buttons stay on the tilted panel when the jet banks",()=>{
  const board=new T.Group();
  board.position.set(-15.874,3.686,0);
  board.rotation.set(.41,-1.36,.19);
  board.updateMatrixWorld();
  const eye=new T.Vector3(.77,.51,.57).applyMatrix4(board.matrixWorld);
  const hit=(x:number,y:number)=>{
    const point=new T.Vector3(.034,.062+(160-y)*.083/320,.1865+(160-x)*.083/320);
    return pickStandby(board,new T.Ray(eye,point.applyMatrix4(board.matrixWorld).sub(eye).normalize()));
  };
  assert.equal(hit(89,21),"approach");
  assert.equal(hit(224,21),"units");
  assert.equal(hit(22,102),"brighter");
  assert.equal(hit(22,201),"dimmer");
  assert.equal(hit(125,287),"reset");
  assert.equal(hit(255,288),"standard");
  assert.equal(hit(160,150),"glass");
  assert.equal(hit(-23,68),undefined);
});
