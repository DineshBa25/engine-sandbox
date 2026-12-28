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
