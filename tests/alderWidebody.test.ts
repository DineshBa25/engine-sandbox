import {test} from "node:test";
import assert from "node:assert/strict";
import {Circuit} from "../src/aircraft/widebody/circuit";
import {approachSignal} from "../src/aircraft/widebody/ils";
import {strip} from "../src/aircraft/flight";
import {softSurface} from "../src/aircraft/widebody/airfield";
import {arrivalExit,taxi} from "../src/aircraft/taxiways";

test("Port Alder 36 supports all trucks, a light departure and a tow back from either side",()=>{
  const s=new Circuit();
  s.practice(false,0,0,"36");
  const f=s.manual!;
  assert.equal(s.fuel.block,20000);
  assert.equal(s.landingRunway,"36");
  assert.equal(s.yaw,0);
  assert.equal(softSurface(true,-taxi.parallel,arrivalExit.x+taxi.radius+4),false);
  const start=s.v;
  f.throttle=1;
  for(let i=0;i<860 && s.height<5;i++){
    if(s.airspeed*1.94384>=s.fuel.rotation)f.inputs.pitch=.85;
    s.step(.05,0);
    assert.equal(s.gearState.pavement.grass,0);
  }
  assert.ok(s.height>=5 && s.v>strip.end+250 && start-s.v>900);
  assert.equal(f.failed,"");
  for(const side of [-1,1]){
    s.practice();
    s.u=side*39;
    s.v=-880;
    s.step(.36,0);
    const m=s.manual!;
    assert.equal(m.failed,"");
    assert.ok(m.canReturn(s));
    m.returnToRunway(s);
    assert.equal(s.u,0);
    assert.equal(s.v,-880);
    assert.equal(s.yaw,Math.PI);
    assert.ok(m.park);
  }
});

test("36 final crosses South Inlet on course and stops on the short runway in rain",()=>{
  for(const wind of [-6,0,6]){
    const s=new Circuit();
    s.practice(true,0,wind,"36");
    const f=s.manual!;
    f.inputs.flareAssist=true;
    const signal=approachSignal(s)!;
    assert.equal(signal.runway,"36");
    assert.ok(Math.abs(signal.loc)<.001 && Math.abs(signal.glide!)<.001);
    assert.equal(s.beginGoAround(),false);
    assert.equal(s.beginLanding(),false);
    assert.equal(f.vacate.choices(s),undefined);
    for(let i=0;i<2400 && s.speed;i++){
      if(s.height<12.2)f.throttle=0;
      if(!s.height)f.inputs.brakes=1;
      s.step(.05,1,1);
    }
    assert.equal(f.failed,"");
    assert.ok(f.touchdown && f.touchdown<400);
    assert.equal(s.speed,0);
    assert.ok(s.v< -750 && s.v>strip.end+200 && Math.abs(s.u)<4);
    assert.equal(s.taxiOption,undefined);
    s.practice(false,0,0,"27R");
    assert.equal(s.alder,false);
    assert.equal(s.landingRunway,"27R");
  }
});
