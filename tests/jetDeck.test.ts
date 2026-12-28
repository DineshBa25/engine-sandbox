import {mapRange,ranges,selectorAngle,stepRange} from "../src/aircraft/jet/ranges";
import {trendSeconds} from "../src/aircraft/jet/navigation";
import {homeLeg,homeStation,westbound} from "../src/aircraft/jet/homeCourse";
import {topOfDescent,intercept} from "../src/aircraft/jet/crossing";
import {test} from "node:test";
import assert from "node:assert/strict";
import {deckCautions} from "../src/aircraft/jet/avionics";
import {advanceJet,jetFlight,sticks} from "../src/aircraft/jet/flight";
import {applyJetSwitch} from "../src/aircraft/jet/inputs";

test("738 flight time runs only in the air while elapsed time includes the ground roll",()=>{
  const s=jetFlight("departure"),c=sticks();
  advanceJet(s,c,5);
  assert.ok(s.elapsed>4.99 && s.airborneTime===0);
  advanceJet(s,c,45);
  assert.ok(s.airborneTime>0 && s.airborneTime<s.elapsed);
  const j=jetFlight("final");
  advanceJet(j,c,52);
  assert.ok(!j.failed && j.landingTime>0 && Math.abs(j.landingTime-j.airborneTime)<.01);
  const t=j.airborneTime;
  advanceJet(j,c,3);
  assert.equal(j.airborneTime,t);
});

test("738 caution lamps follow airframe, fuel, engine and approach states",()=>{
  assert.equal(deckCautions(jetFlight("stand")).master,false);
  const s=jetFlight("final");
  assert.equal(deckCautions(s).master,false);
  for(const [key,state] of [["flight",{warning:true}],["gear",{gear:.7}],["fuel",{fuel:599}]] as const){
    const lamps=deckCautions({...s,...state});
    assert.ok(lamps[key] && lamps.master);
  }
  applyJetSwitch(s,"Digit1");
  assert.ok(deckCautions(s).engine && deckCautions(s).master);
  applyJetSwitch(s,"Digit1");
  assert.equal(deckCautions(s).master,false);
});

test("738 range collars follow independent, bounded selections without a flight mode change",()=>{
  const flight=jetFlight("gannet");
  assert.deepEqual([mapRange(flight,0),mapRange(flight,1)],[40,5]);
  assert.equal(mapRange(jetFlight("departure"),0),5);
  const knobs=ranges.map(selectorAngle);
  assert.ok(knobs.every((a,i)=>!i || a>knobs[i-1]));
  for(const target of ranges){
    assert.equal(mapRange(flight,1),target);
    stepRange(flight,1,1);
  }
  assert.equal(mapRange(flight,1),640);
  for(let i=0;i<4;i++)stepRange(flight,0,-1);
  assert.ok(flight.auto);
  flight.auto=false;
  assert.deepEqual([mapRange(flight,0),mapRange(flight,1)],[5,640]);
  assert.deepEqual(ranges.map(trendSeconds),[30,30,60,90,90,90,90,90]);
});

test("the home map marks descent and interception where the director begins each leg",()=>{
  for(const distance of [topOfDescent,intercept]){
    const {x,z}=homeStation(distance);
    assert.ok(Math.abs(homeLeg(x,z).d-distance)<1e-8);
    assert.equal(x,westbound(z).x);
  }
});
