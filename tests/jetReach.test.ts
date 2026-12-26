import {test} from "node:test";
import assert from "node:assert/strict";
import {limitJetInset} from "../src/aircraft/jet/reach";
import {loadFlightControls,defaultFlightControls,flightKey} from "../src/controls/flight";
import {roadSettings,roadKey} from "../src/controls/road";
import {savePreferences} from "../src/controls/analog";

test("compact tilt buttons are optional and independent of controller and road preferences",t=>{
  const previous=globalThis.localStorage;
  t.after(()=>Object.assign(globalThis,{localStorage:previous}));
  const values=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{
    getItem:(k:string)=>values.get(k), setItem:(k:string,v:string)=>values.set(k,v),
  }});
  assert.equal(defaultFlightControls.compactTilt,false);
  savePreferences(roadKey,{stickOnly:true});
  for(const value of [1,"true",true,false,undefined,null]){
    savePreferences(flightKey,{compactTilt:value,compactGamepad:true,swap:true});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,compactTilt:value===true,compactGamepad:true,swap:true});
    assert.ok(roadSettings().stickOnly);
  }
});

test("jet distance persists separately from the driver's preference and defaults safely", t=>{
  const previous=globalThis.localStorage;
  const values=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{
    getItem:(k:string)=>values.get(k), setItem:(k:string,v:string)=>values.set(k,v),
  }});
  t.after(()=>Object.assign(globalThis,{localStorage:previous}));
  savePreferences(roadKey,{inset:32});
  for(const jetInset of [undefined,65,-4,null,"32",false]) {
    savePreferences(flightKey,{swap:true,jetInset});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,swap:true});
  }
  for(const jetInset of [0,4,36,64]) {
    savePreferences(flightKey,{jetInset,large:true});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,jetInset,large:true});
    assert.equal(roadSettings().inset,32);
  }
});

test("Skyhawk spacing preserves the jet setting in old and new profiles", t=>{
  const previous=globalThis.localStorage;
  let stored="";
  Object.assign(globalThis,{localStorage:{
    getItem:()=>stored, setItem:(_key:string,value:string)=>{stored=value;},
  }});
  t.after(()=>Object.assign(globalThis,{localStorage:previous}));
  for(const skyhawkInset of [undefined,65,-4,null,"32",false]) {
    savePreferences(flightKey,{jetInset:20,swap:true,skyhawkInset});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,jetInset:20,swap:true});
  }
  for(const skyhawkInset of [0,4,32,64]) {
    savePreferences(flightKey,{...loadFlightControls(),skyhawkInset});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,jetInset:20,swap:true,skyhawkInset});
  }
});

test("flight control height is independent for each aircraft and leaves the side spacing intact", t=>{
  const previous=globalThis.localStorage;
  let stored="";
  Object.assign(globalThis,{localStorage:{
    getItem:()=>stored, setItem:(_key:string,value:string)=>{stored=value;},
  }});
  t.after(()=>Object.assign(globalThis,{localStorage:previous}));
  const spacing={jetInset:12,skyhawkInset:32};
  for(const invalid of [undefined,65,-4,null,"32",false]) {
    savePreferences(flightKey,{...spacing,jetLift:invalid,skyhawkLift:invalid});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,...spacing});
  }
  for(const jetLift of [0,4,36,64]) {
    const skyhawkLift=64-jetLift;
    savePreferences(flightKey,{...loadFlightControls(),skyhawkLift});
    savePreferences(flightKey,{...loadFlightControls(),jetLift});
    assert.deepEqual(loadFlightControls(),{...defaultFlightControls,...spacing,jetLift,skyhawkLift});
  }
});

test("keep a central gesture gap and respect actual cabin button bounds in either hand layout",()=>{
  const row={left:9,right:559,top:125,bottom:195};
  const cabin={left:174,right:405,top:162,bottom:191};
  for(const [stick,pedal] of [[104,110],[110,104]]) {
    assert.equal(limitJetInset(64,row,stick,pedal),64);
    assert.equal(limitJetInset(64,row,stick,pedal,cabin),38);
    assert.equal(limitJetInset(12,row,stick,pedal,cabin),12);
    assert.equal(limitJetInset(64,row,stick,pedal,{...cabin,top:206,bottom:240}),64);
    assert.equal(limitJetInset(64,row,stick,pedal,{...cabin,left:120}),0);
    assert.equal(limitJetInset(64,{...row,right:315},stick,pedal),34);
  }
  assert.equal(limitJetInset(64,{...row,right:315},122,122),19);
  assert.equal(limitJetInset(64,{...row,right:315},150,150),0);
});
