import {test} from "node:test";
import assert from "node:assert/strict";
import {commands,sampleCommands} from "../src/aircraft/jet/commandBars";
import {atmosphere,rad} from "../src/aircraft/jet/engines";
import {advanceJet,area,emptyLoaded,jetFlight,jetFlyover,sticks,type Jet} from "../src/aircraft/jet/flight";
import {modeState} from "../src/aircraft/jet/modePanel";

function sample(s:Jet){
  const q=.5*atmosphere(s.height).rho*s.speed**2*area;
  sampleCommands(s,undefined,q,emptyLoaded+s.fuel);
}

test("each 738 F/D switch follows its pilot from preflight and stays independent of CMD",()=>{
  const start=jetFlight();
  start.fd.on[0]=false;
  const s=jetFlight("runway",start);
  s.throttle=1;
  sample(s);
  assert.equal(commands(s,1),undefined);
  s.brake=false;
  s.ias=59;
  sample(s);
  assert.equal(commands(s,0),undefined);
  assert.equal(commands(s,1)?.pitch,-10);
  s.fd.on[0]=true;
  s.fd.on[1]=false;
  assert.deepEqual(start.fd.on,[false,true]);
  s.ias=60;
  s.elapsed+=.05;
  sample(s);
  assert.equal(s.fd.pitch,15*rad);
  assert.equal(commands(s,0)?.pitch,12);
  assert.equal(commands(s,1),undefined);
  assert.equal(modeState(s).active,false);
  const guided=jetFlight("gannet");
  guided.fd.on=[false,false];
  advanceJet(guided,sticks(),48);
  assert.ok(guided.auto && guided.height>0 && modeState(guided).active);
  assert.equal(commands(guided,1),undefined);
  guided.fd.on[1]=true;
  assert.ok(commands(guided,1)!.roll>0);
});

test("manual 738 guidance follows the descent without moving any aircraft controls",()=>{
  const s=jetFlight("gannet");
  advanceJet(s,sticks(),455);
  assert.equal(s.leg,"Descent");
  s.auto=false;
  s.flaps=0;
  s.pitch=-.1;
  s.bank=.2;
  s.throttle=.53;
  const before=structuredClone(s);
  sample(s);
  const target=commands(s,0)!;
  assert.equal(target.leg,"Descent");
  assert.equal(target.speed,178);
  assert.ok(target.roll<0 && target.pitch>0);
  assert.deepEqual({...s,fd:before.fd},before);
  assert.ok(modeState(s).vnav && !modeState(s).active);
  s.fd.on=[false,false];
  assert.equal(modeState(s).vnav,false);
});

test("738 flight director declutters the flare, unusual attitudes and sightseeing flyovers",()=>{
  const s=jetFlight("final");
  advanceJet(s,sticks(),.25);
  assert.ok(commands(s,0));
  s.auto=false;
  sample(s);
  assert.equal(commands(s,0)?.speed,137);
  assert.equal(modeState(s).speed,"137");
  for(const state of [{height:15},{warning:true},{stalled:true},{overspeed:true},{bank:1.1},{landingTime:1}]){
    assert.equal(commands({...s,...state},0),undefined);
  }
  const tour=jetFlyover({x:240,z:-350,heading:0});
  advanceJet(tour,sticks(),.1);
  assert.equal(commands(tour,0),undefined);
});
