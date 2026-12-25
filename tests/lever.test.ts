import { test } from "node:test";
import assert from "node:assert/strict";
import { leverPosition, savePreferences } from "../src/controls/analog";
import { defaultFlightControls, flightKey, loadFlightControls } from "../src/controls/flight";

test("a fine power drag starts at the current setting and holds at both stops", () => {
  for(const width of [70,95,120,240]) {
    assert.equal(leverPosition(23.5,0,width),23.5);
    assert.equal(leverPosition(25,12,width),30);
    assert.equal(leverPosition(25,-12,width),20);
    assert.equal(leverPosition(95,24,width),100);
    assert.equal(leverPosition(5,-24,width),0);
    assert.equal(leverPosition(0,240,width),100);
    assert.equal(leverPosition(100,-240,width),0);
  }
  assert.equal(leverPosition(0,180,372),50);
});

test("a compact trim track can reach every quarter degree from neutral", () => {
  for(let i=-40;i<=40;i++) assert.equal(leverPosition(0,i*3,74,true),i/4);
  assert.equal(leverPosition(-.25,3,74,true),0);
  assert.equal(leverPosition(1.25,500,74,true),10);
  assert.equal(leverPosition(-1.25,-500,74,true),-10);
});

test("absolute flight levers are the default and only an explicit opt-in enables fine control", () => {
  let saved="";
  Object.assign(globalThis,{localStorage:{getItem:()=>saved,setItem:(_:string,s:string)=>{saved=s;}}});
  for(const fineLevers of [undefined,"true",1,null,false,true]) {
    savePreferences(flightKey,{fineLevers,centerRudder:true,large:true});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,centerRudder:true,large:true,fineLevers:fineLevers===true});
  }
});
