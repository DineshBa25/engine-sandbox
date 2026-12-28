import {test} from "node:test";
import assert from "node:assert/strict";
import {bay,bayPaved,bayPoint,gatePath,gateProgress,gateStation} from "../src/aircraft/gannet";
import {feet} from "../src/aircraft/flight";
import {advanceJet,beginGoAround,jetFlight,startParkedEngines,sticks} from "../src/aircraft/jet/flight";
import {applyJetSwitch} from "../src/aircraft/jet/inputs";
import {atGate,noseStation,onJetPavement,taxiCue} from "../src/aircraft/jet/taxi";
import {beginLineup,beginTaxiIn,beginTaxiOut} from "../src/aircraft/jet/taxiGuide";
import {navigationData} from "../src/aircraft/jet/navigation";
import {crossFuel} from "../src/aircraft/jet/crossing";

test("Gannet Bay supports both strips, keeps landings off the parallel and follows the E2 fillets",()=>{
  for(const v of [0,bay.separation]){
    assert.ok(bayPaved(...bayPoint(450,v),3.6,false));
    assert.ok(!bayPaved(...bayPoint(450,v+bay.width/2-2),3.6,false));
  }
  assert.ok(!bayPaved(...bayPoint(bay.exit,bay.parallel),3.6,false));
  assert.ok(!bayPaved(...bayPoint(790,100),.44,true));
  for(let i=0;i<=1000;i++){
    const d=1+(gateStation-1)*i/1000;
    const [u,v]=gatePath(d);
    assert.ok(Math.abs(gateProgress(u,v)-d)<1e-6);
    assert.ok(bayPaved(...bayPoint(u,v),.44,true));
  }
});

for(const wet of [false,true]){
  test(wet ? "Cold J1 departure, 09L missed approach, wet rollout and B2 shutdown":
    "738 crosses the sound clean, captures the 09L glidepath and stops on the B2 nose mark",()=>{
    const s=jetFlight(wet ? "stand":"gannet"),c=sticks();
    function advance(seconds:number){
      advanceJet(s,c,seconds,wet ? .74:1);
      assert.equal(s.failed,"");
      assert.ok(!s.stalled && !s.warning && !s.overspeed);
    }
    if(wet){
      applyJetSwitch(s,"KeyB");
      advance(60);
      applyJetSwitch(s,"KeyB");
      advance(28);
      startParkedEngines(s);
      advance(40);
      assert.ok(beginTaxiOut(s));
      advance(80);
      assert.equal(s.leg,"Hold short");
      assert.ok(!beginLineup({...s,fuel:crossFuel-1},true));
      const before=[s.x,s.z,s.fuel,s.elapsed];
      assert.ok(beginLineup(s,true));
      assert.deepEqual([s.x,s.z,s.fuel,s.elapsed],before);
      advance(49);
    }
    const fuel=s.fuel;
    advance(214);
    assert.equal(s.leg,"Cruise");
    assert.ok(!s.gear && !s.flapAngle && Math.abs(s.height*feet-6000)<5);
    assert.ok(s.ias>230 && s.ias<240 && Math.abs(s.x-bay.x)<1);
    const nav=navigationData(s);
    assert.ok(nav.gannet && nav.bearing==="090" && nav.range>26 && nav.range<31);
    advance(365);
    assert.equal(s.leg,"Descent");
    assert.ok(!s.gearDown && s.flaps===15);
    advance(180);
    assert.equal(s.leg,"Final");
    assert.ok(s.gear===1 && s.flapAngle===30 && !beginTaxiIn(s));
    if(wet){
      assert.ok(beginGoAround(s));
      advance(22);
      assert.ok(!s.gearDown && s.climb>0 && s.height>150);
      advance(267);
      assert.equal(s.leg,"Final");
    }
    while(s.z>bay.z && s.height>0 && s.elapsed<1400)advance(.05);
    assert.ok(s.height*feet>44 && s.height*feet<=51);
    advance(38);
    assert.equal(s.leg,"Arrived");
    assert.ok(s.brake && !s.speed && s.touchdown>0 && s.touchdown<210);
    assert.ok(bay.z-s.z>990 && bay.z-s.z<bay.exit-bay.radius);
    assert.ok(beginTaxiIn(s));
    advance(96);
    assert.ok(onJetPavement(s,true) && !beginTaxiIn(s));
    advance(272);
    assert.ok(!s.auto && atGate(s));
    assert.ok(Math.abs(s.x-noseStation-bay.x-bay.stop)<.35 && Math.abs(bay.z-s.z-bay.gate)<.1);
    assert.equal(taxiCue(s),"B2 · Parked");
    assert.ok(fuel-s.fuel>455 && fuel-s.fuel<750);
    applyJetSwitch(s,"Digit1");
    applyJetSwitch(s,"Digit2");
    advance(20);
    assert.ok(s.engines.every(e=>!e.enabled && e.n1<4));
  });
}
