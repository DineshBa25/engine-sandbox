import {missedLeg} from "../src/aircraft/jet/missed";
import {harborTurn,hubTurn,turnRadius} from "../src/aircraft/jet/guidance";
import {mapRange,stepRange} from "../src/aircraft/jet/ranges";
import {test} from "node:test";
import assert from "node:assert/strict";
import {bay} from "../src/aircraft/gannet";
import {strip} from "../src/aircraft/flight";
import {computerKey,openComputer} from "../src/aircraft/jet/dispatch";
import {advanceJet,beginGoAround,jetFlight,startParkedEngines,sticks} from "../src/aircraft/jet/flight";
import {applyJetSwitch} from "../src/aircraft/jet/inputs";
import {distanceToThreshold,pathHeight} from "../src/aircraft/jet/ils";
import {navigationData} from "../src/aircraft/jet/navigation";
import {forecast,routePosition} from "../src/aircraft/jet/progress";
import {beginTaxiOut,beginLineup} from "../src/aircraft/jet/taxiGuide";

for(const home of [false,true])test("738 progress follows the flown route to "+(home ? "36":"09L"),()=>{
  const s=jetFlight(home ? "b2":"gannet"),c=sticks();
  if(home){
    applyJetSwitch(s,"KeyB");
    advanceJet(s,c,134);
    applyJetSwitch(s,"KeyB");
    advanceJet(s,c,53);
    startParkedEngines(s);
    advanceJet(s,c,40);
    assert.ok(beginTaxiOut(s));
    advanceJet(s,c,300);
    assert.ok(beginLineup(s));
  }
  assert.equal(routePosition(s),undefined);
  const sequence=new Set<string>();
  const estimates:{eta:number;fuel:number}[]=[];
  let last=Infinity;
  for(let i=0;i<4000 && !s.failed;i++){
    advanceJet(s,c,.25);
    if(!s.height)continue;
    if(home ? s.x<=strip.start && s.z> -2:s.z<=bay.z)break;
    const p=routePosition(s);
    assert.ok(p);
    assert.ok(p.remaining<last);
    last=p.remaining;
    sequence.add(p.to.name);
    if(i%20 || !["Cruise","Descent","Final"].includes(s.leg))continue;
    const legs=forecast(s,p),arrival=legs[legs.length-1];
    assert.ok(legs.every(f=>f.seconds!>=0 && f.fuel!<=s.fuel));
    assert.ok(Math.abs(legs[0].nm*1852-p.distance)<.01);
    if(home && s.leg==="Cruise")assert.ok(arrival.nm>navigationData(s).range+3);
    estimates.push({eta:s.elapsed+arrival.seconds!,fuel:arrival.fuel!});
  }
  assert.deepEqual([...sequence],home ? ["SOUND","T/D","INTC","INLET","RW36"]:["HARBOR","SOUND","T/D","INTC","RW09L"]);
  // The first sample over the sill can be a quarter second beyond
  // it. Check against the selected runway's path at that position.
  assert.ok(!s.failed && Math.abs(s.height-pathHeight(distanceToThreshold(s),!home))<1);
  assert.equal(routePosition(s),undefined);
  assert.ok(estimates.length>110);
  for(const f of estimates){
    assert.ok(Math.abs(f.eta-s.elapsed)<8);
    assert.ok(Math.abs(f.fuel-s.fuel)<20);
  }
});

test("Hand flight keeps the active fix and actual wind without writing to either pilot's controls",()=>{
  const s=jetFlight("gannet");
  advanceJet(s,sticks(),212);
  s.auto=false;
  const before=structuredClone(s),cdu=openComputer(s,1);
  const p=routePosition(s)!;
  assert.equal(p.to.name,"T/D");
  computerKey(s,cdu,"NEXT");
  assert.ok(cdu.engines);
  computerKey(s,cdu,"PREV");
  assert.ok(!cdu.engines);
  const calm=forecast(s,p);
  const tailwind=forecast({...s,windZ:-3},p);
  assert.ok(tailwind[0].seconds!<calm[0].seconds! && tailwind[0].fuel!>calm[0].fuel!);
  assert.deepEqual(s,before);
  assert.equal(routePosition({...s,heading:s.heading+Math.PI}),undefined);
  assert.equal(routePosition({...s,x:s.x+2200}),undefined);
  s.engines[0].enabled=false;
  assert.ok(forecast(s,p).every(f=>f.fuel===undefined && f.seconds===undefined));
});

test("A missed 09L approach clears the previous estimate",()=>{
  const s=jetFlight("gannet");
  advanceJet(s,sticks(),747);
  assert.equal(routePosition(s)?.to.name,"RW09L");
  assert.ok(beginGoAround(s));
  assert.equal(routePosition(s),undefined);
  advanceJet(s,sticks(),68);
  assert.equal(routePosition(s),undefined);
});

for(const east of [false,true])test("The missed approach sequences a local circuit for "+(east ? "09L":"36"),()=>{
  const s=jetFlight(east ? "gannet":"final"),c=sticks();
  if(east)advanceJet(s,c,748);
  assert.equal(mapRange(s,0),5);
  assert.ok(beginGoAround(s));
  const first=missedLeg(s)!;
  assert.equal(first.to.name,"CLIMB");
  assert.equal(first.to.x,east ? bay.x:harborTurn);
  assert.equal(first.to.z,east ? bay.z+hubTurn-strip.start:0);
  assert.equal(first.fixes[1].x,east ? bay.x+2*turnRadius:harborTurn);
  const sequence=new Set<string>();
  for(let i=0;i<2000 && s.landingTime<0;i++){
    const p=missedLeg(s)!;
    assert.equal(routePosition(s),undefined);
    assert.ok(p.distance<=8750 && Number.isFinite(p.distance));
    sequence.add(p.to.name);
    assert.equal(missedLeg({...s,auto:false})?.index,p.index);
    advanceJet(s,c,.25);
  }
  assert.deepEqual([...sequence],["CLIMB","DWIND","BASE","FINAL",east ? "RW09L":"RW36"]);
  assert.ok(!s.failed && s.landingTime>=0);
  assert.equal(missedLeg(s),undefined);
});

test("A 738 crew range selection survives descent and a missed approach",()=>{
  const s=jetFlight("gannet"),c=sticks();
  const unselected=new Set<number>();
  stepRange(s,0,1);stepRange(s,1,1);
  for(let i=0;i<748;i++){
    advanceJet(s,c,1);
    unselected.add(mapRange({...s,mapRanges:[]},0));
    assert.equal(mapRange(s,0),80);
    assert.equal(mapRange(s,1),10);
  }
  assert.deepEqual([...unselected],[40,20,10,5]);
  assert.ok(beginGoAround(s));
  assert.equal(mapRange(s,0),80);
  assert.equal(mapRange(s,1),10);
});
