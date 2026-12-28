import {test} from "node:test";
import assert from "node:assert/strict";
import {jetFlight} from "../src/aircraft/jet/flight";
import {atTaxi,atWheel,boardWheel,followSigns,passenger,visitFloor,walkTerminal,type Passenger} from "../src/aircraft/jet/arrivals";
import {castOff,cruise,crossingTime,hullAt,onLanding,sail,sailingLength} from "../src/aircraft/jet/ferry";
import {marketSlip,soundSlip,wheel,podPosition,soundZ} from "../src/aircraft/jet/landing";
import {onPier,overlook} from "../src/aircraft/jet/pier";
import {island} from "../src/aircraft/jet/causeway";

test("Sea Lark clears the island and the exhibition pier, slows and docks with the same side in both directions",()=>{
  for(let m=0;m<=sailingLength;m++){
    const a=hullAt(m),b=hullAt(m+1);
    assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-1)<.00001);
    for(const s of [-28.3,0,28.3])for(const v of [-7.5,7.5]){
      const x=a.x+s*Math.cos(a.angle)+v*Math.sin(a.angle);
      const u=island-a.z+s*Math.sin(a.angle)-v*Math.cos(a.angle);
      assert.ok(x< -390 && x> -881);
      if(u>=1321 && u<=1559)assert.ok(x> -770);
      for(const pier of [534,1050,1830])if(x< -747.5)assert.ok(Math.abs(u-pier)>17.5);
    }
  }
  for(const home of [false,true]){
    const v=castOff(home);
    const dock=home ? marketSlip:soundSlip;
    assert.ok(!sail(v,3) && v.speed<1);
    assert.ok(!sail(v,90) && v.speed===cruise);
    assert.ok(!sail(v,crossingTime-94) && v.speed<.25);
    assert.ok(sail(v,1.25) && !v.speed && !v.remaining);
    assert.ok(Math.hypot(v.pose.x-dock.x,v.pose.z-dock.z)<1e-6);
    assert.equal(v.pose.angle,home ? 0:Math.PI);
  }
});

test("B2 walker boards, rides the next moving cabin and returns to the taxi with luggage",()=>{
  const s=jetFlight("b2"),p=passenger(s);
  Object.assign(p,overlook,{phase:"walking",shore:true,bag:5});
  function step(dt:number){
    s.elapsed+=dt;
    walkTerminal(p,s,dt);
  }
  function walk(target:Passenger["target"]){
    followSigns(p,target);
    for(let i=0;i<1180 && p.target;i++){
      step(.1);
      assert.ok(p.landing ? onLanding(p.x,p.z):onPier(p.x,p.z));
    }
    assert.equal(p.target,"");
  }
  for(let i=0;i<2;i++){
    walk("ferry");
    assert.ok(p.sailing && !p.sailing.home);
    for(let j=0;j<300 && p.sailing;j++)step(1.25);
    assert.ok(!p.sailing && p.landing && !atTaxi(p));
    assert.ok(!onLanding(-884,soundZ+25));
    if(i===1){p.x=-889;p.z=soundZ+60;}
    walk("wheel");
    assert.ok(atWheel(p));
    boardWheel(p,s.elapsed);
    const ride=p.pod!;
    assert.ok(ride.start>=s.elapsed && ride.start-s.elapsed<42);
    step(ride.start-s.elapsed);
    for(let n=0;n<128;n++){
      const seat=podPosition(ride.slot,s.elapsed);
      assert.ok(Math.abs(p.z-seat.z-1.03)<1e-5);
      assert.ok(Math.abs(visitFloor(p)+1.923-seat.pivot)<1e-5);
      if(n===64)assert.ok(visitFloor(p)>113);
      step(wheel.period/128);
    }
    assert.ok(!p.pod && atWheel(p));
    walk("ferry");
    assert.equal((p as Passenger).sailing?.home,true);
    for(let j=0;j<300 && (p as Passenger).sailing;j++)step(1.25);
    assert.ok(!p.landing && !p.sailing);
    assert.equal(p.bag,5);
  }
  walk("taxi");
  assert.ok(atTaxi(p));
});
