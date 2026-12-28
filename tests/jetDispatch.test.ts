import {test} from "node:test";
import assert from "node:assert/strict";
import {crossFuel} from "../src/aircraft/jet/crossing";
import {activeRoute,computerKey,openComputer,routeOptions} from "../src/aircraft/jet/dispatch";
import {advanceJet,jetFlight,startParkedEngines,sticks} from "../src/aircraft/jet/flight";
import {navigationData} from "../src/aircraft/jet/navigation";
import {commandTug} from "../src/aircraft/jet/pushback";
import {mapRange,stepRange} from "../src/aircraft/jet/ranges";
import {beginTaxiOut,beginLineup} from "../src/aircraft/jet/taxiGuide";

test("A 738 route edit is local until the crew activates and executes it",()=>{
  const s=jetFlight("runway");
  stepRange(s,0,1);
  s.engines[1].enabled=false;
  const before=structuredClone(s);
  const captain=openComputer(s,0);
  assert.equal(captain.page,"RTE");
  for(const key of ["CROSSING","EXEC","LEGS","RTE","ACTIVATE"] as const)computerKey(s,captain,key);
  assert.equal(captain.armed,true);
  assert.deepEqual(s,before);
  assert.equal(openComputer(s,0).draft,undefined);
  computerKey(s,captain,"ERASE");
  computerKey(s,captain,"EXEC");
  assert.deepEqual(s,before);
  const officer=openComputer(s,1);
  assert.equal(officer.page,"PROG");
  for(const key of ["RTE","CROSSING","ACTIVATE","EXEC"] as const)computerKey(s,officer,key);
  assert.deepEqual(s,{...before,gannet:true});
  assert.equal(mapRange(s,0),10);
  assert.ok(navigationData(s).gannet);
  assert.equal(officer.draft,undefined);
  for(const key of ["CIRCUIT","ACTIVATE","EXEC"] as const)computerKey(s,officer,key);
  assert.deepEqual(s,before);
});

test("The 738 rejects stale route changes after motion, departure or a drop below dispatch fuel",()=>{
  const s=jetFlight("stand"),c=openComputer(s,0);
  computerKey(s,c,"CROSSING");
  computerKey(s,c,"ACTIVATE");
  for(const copy of [{...s,brake:false},{...s,speed:1},{...s,height:50},{...s,fuel:crossFuel-1},
    jetFlight("b2"),jetFlight("hangar"),jetFlight("departure")]){
    const before=structuredClone(copy);
    computerKey(copy,{...c},"EXEC");
    assert.deepEqual(copy,before);
  }
  assert.deepEqual(routeOptions({...s,fuel:crossFuel-1}),{crossing:false,local:true});
  const bay=jetFlight("b2");
  assert.deepEqual(routeOptions(bay),{crossing:true,local:false});
  assert.equal(activeRoute(bay),"home");
});

test("Cold J1 dispatch survives the tow and the ordinary runway 36 departure in the same jet",()=>{
  const s=jetFlight("stand"),c=openComputer(s,0),axes=sticks(),engines=s.engines,tug=s.tug;
  for(const key of ["CROSSING","ACTIVATE","EXEC"] as const)computerKey(s,c,key);
  assert.ok(commandTug(s));
  advanceJet(s,axes,60);
  assert.ok(commandTug(s));
  advanceJet(s,axes,28);
  startParkedEngines(s);
  advanceJet(s,axes,40);
  assert.equal(activeRoute(s),"outbound");
  assert.ok(!beginTaxiOut({...s,fuel:crossFuel-1}));
  assert.ok(beginTaxiOut(s));
  advanceJet(s,axes,80);
  assert.equal(s.leg,"Hold short");
  assert.ok(routeOptions(s).local && routeOptions(s).crossing);
  assert.ok(!beginLineup({...s,fuel:crossFuel-1}));
  assert.ok(beginLineup(s));
  advanceJet(s,axes,263);
  assert.equal(s.failed,"");
  assert.equal(s.leg,"Cruise");
  assert.equal(activeRoute(s),"outbound");
  assert.equal(s.tug,tug);
  assert.equal(s.engines,engines);
  assert.equal(mapRange(s,0),40);
  assert.equal(navigationData(s).bearing,"090");
});
