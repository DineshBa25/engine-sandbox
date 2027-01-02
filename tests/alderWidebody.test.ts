import {test} from "node:test";
import assert from "node:assert/strict";
import {Circuit} from "../src/aircraft/widebody/circuit";
import {approachSignal} from "../src/aircraft/widebody/ils";
import {stopway,strip} from "../src/aircraft/flight";
import {softSurface} from "../src/aircraft/widebody/airfield";
import {arrivalExit,taxi} from "../src/aircraft/taxiways";
import {release18,standArc,wideStand} from "../src/aircraft/alderStand";
import {onStand,pushStop,tractorPose} from "../src/aircraft/widebody/alderTaxi";
import {length,noseGear,span} from "../src/aircraft/widebody/dimensions";
import {pivot} from "../src/aircraft/widebody/taxiPath";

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
    const entry=s.standOption;
    assert.ok(entry);
    const pose=[s.u,s.v,s.yaw];
    s.acceptTaxi(entry.label);
    assert.deepEqual([s.u,s.v,s.yaw],pose);
    assert.ok(s.taxiingIn);
    let turn=false,handedOff=false;
    for(let i=0;i<3000 && s.taxiingIn;i++){
      const before=[s.u,s.v],yaw=s.yaw;
      s.step(.05,1,1);
      assert.ok(Math.hypot(s.u-before[0],s.v-before[1])<=.51);
      assert.ok(Math.abs(s.yaw-yaw)<.006);
      assert.equal(s.gearState.pavement.grass,0);
      if(s.distance>=0 && s.distance<standArc){
        turn=true;
        assert.ok(s.speed<=4.6);
      }
      if(!handedOff && s.distance>standArc/2){
        const here=[s.u,s.v,s.yaw,s.speed];
        s.takeControls();
        assert.deepEqual([s.u,s.v,s.yaw,s.speed],here);
        assert.equal(s.standOption?.label,entry.label);
        s.acceptTaxi(entry.label);
        handedOff=true;
      }
    }
    assert.ok(turn && handedOff && onStand(s));
    assert.equal(s.speed,0);
    assert.ok(s.parkBrake && s.manual && !s.manual.failed);
    assert.ok(Math.abs(s.u+pivot-noseGear-wideStand.stop)<.01);
    assert.ok(wideStand.halfWidth-span/2>10);
    assert.equal(s.standOption,undefined);
    s.practice(false,0,0,"27R");
    assert.equal(s.alder,false);
    assert.equal(s.landingRunway,"27R");
  }
});

test("W1 rejects late turns, a moving reverse sleeve and a stale taxi command",()=>{
  const s=new Circuit();
  s.practice(false,0,0,"36");
  const m=s.manual!;
  assert.equal(s.standOption,undefined);
  s.v=-1000;
  m.reverse=true;
  assert.equal(s.standOption,undefined);
  m.reverse=false;
  const entry=s.standOption;
  assert.ok(entry);
  s.speed=12;
  assert.equal(s.standOption,undefined);
  s.speed=0;
  s.v=wideStand.x+5;
  s.acceptTaxi(entry.label);
  assert.ok(!s.taxiingIn && s.manual===m);
});

function returnFromW1(){
  const s=new Circuit();
  s.practice(true,0,0,"36");
  const inbound=s.manual!,gear=s.gearState,cores=s.cores;
  inbound.inputs.flareAssist=true;
  for(let step=0;step<2400 && s.speed;step++){
    if(s.height<12.2)inbound.throttle=0;
    if(!s.height)inbound.inputs.brakes=1;
    s.step(.05,1,1);
  }
  s.acceptTaxi("Taxi D to W1");
  for(let i=0;i<3000 && s.taxiingIn;i++)s.step(.05,1,1);
  assert.ok(s.canTurnAround && s.fuel.remaining>79000);
  const parked=s.manual!,time=s.elapsed;
  parked.park=false;
  s.prepare18();
  assert.equal(s.manual,parked);
  parked.park=true;
  parked.reverse=true;
  assert.ok(!s.canTurnAround);
  parked.reverse=false;
  s.prepare18();
  assert.ok(!s.pilot && s.parkBrake);
  s.step(1);
  assert.ok(s.fuel.remaining>79000);
  let tug=tractorPose(s),held=false,cleared=false,start=false;
  const engines=new Set<number>();
  for(let i=0;i<6000 && !s.pilot;i++){
    assert.ok(!s.canTakeControls && !s.canChooseRunway && !s.canLoad);
    if(s.phase==="clear"){
      assert.equal(s.tow,0);
      assert.ok(s.fuel.remaining<=20000 && s.n1.every(n=>!n));
      s.command();
    }else if(s.phase==="hold"){
      assert.ok(s.parkBrake && !s.speed);
      const tail=s.u+pivot-length;
      assert.ok(Math.abs(tail-wideStand.hold-3)<1e-6);
      s.step(5,1,1);
      assert.equal(s.u+pivot-length,tail);
      held=true;
      s.command();
    }else if(s.phase==="release"){
      assert.ok(held && s.parkBrake && !s.speed);
      assert.equal(s.distance,pushStop);
      assert.equal(s.toStop,0);
      assert.equal(s.v,release18);
      assert.ok(s.v+pivot-length>strip.end+20);
      assert.equal(strip.start-s.v,1680);
      assert.ok(s.n1.every(n=>!n));
      cleared=true;
    }else if(s.phase==="start"){
      assert.ok(cleared && s.parkBrake && s.tow===1);
      if(!start){s.command();start=true;}
      s.started.forEach((lit,index)=>{if(lit)engines.add(index);});
    }
    const {u,v,yaw}=s;
    s.step(.05,1,1);
    assert.ok(Math.hypot(s.u-u,s.v-v)<.101 && Math.abs(s.yaw-yaw)<.003);
    const next=tractorPose(s);
    assert.ok(Math.hypot(tug.u-next.u,tug.v-next.v)<.34);
    if(s.tow===0){
      assert.ok(Math.abs(next.u-s.u+(pivot-noseGear)*Math.sin(s.yaw))<.001);
      assert.ok(Math.abs(next.v-s.v+(pivot-noseGear)*Math.cos(s.yaw))<.001);
    }
    tug=next;
  }
  assert.deepEqual([...engines],[1,2,0,3]);
  assert.ok(s.gearState===gear && s.cores===cores && s.elapsed>time+180);
  assert.equal(s.landingRunway,"18");
  assert.equal(s.fuel.rotation,134);
  const pilot=s.manual!;
  assert.ok(pilot.park && !pilot.throttle && pilot.flap===2 && !pilot.failed);
  assert.ok(s.n1.every(n=>n>=21));
  pilot.park=false;
  pilot.throttle=1;
  return s;
}

test("the A380 keeps the same airframe from 36 final through W1 and the departure on 18",()=>{
  const s=returnFromW1(),pilot=s.manual!;
  for(let i=0;i<950 && s.height<10.7;i++){
    if(s.airspeed*1.94384>=s.fuel.rotation)pilot.inputs.pitch=.85;
    s.step(.05,1,1);
    assert.equal(s.gearState.pavement.grass,0);
  }
  assert.ok(!pilot.failed && s.height>=10.7 && s.v<strip.start-350);
  s.practice(false,0,0,"36");
  assert.equal(s.outbound18,false);
  assert.equal(s.landingRunway,"36");
});

function wetReject(delay:number){
  const s=returnFromW1(),pilot=s.manual!;
  let rotate=-1;
  for(let i=0;i<1600;i++){
    if(rotate<0 && s.airspeed*1.94384>=s.fuel.rotation)rotate=i;
    if(rotate>=0 && !pilot.reverse && (i-rotate)*.05>=delay){
      pilot.throttle=0;
      pilot.inputs.brakes=1;
      pilot.reverse=true;
      pilot.reversePower=1;
    }
    s.step(.05,1,1);
    assert.equal(s.gearState.pavement.grass,0);
    if(pilot.reverse && s.speed<.01)break;
  }
  assert.ok(pilot.reverse && !pilot.failed && s.speed<.01 && !s.height);
  return s;
}

test("an immediate wet rejection at rotation speed after the W1 tow stops with the nose on 18",()=>{
  const s=wetReject(0);
  assert.ok(strip.start-s.v-pivot>15);
  assert.ok(!s.gearState.pavement.stopway && !s.manual!.canReturn(s));
});

test("a half-second delay in a wet reject puts the nose gear on the 18 stopway with a voluntary tow",()=>{
  const s=wetReject(.5),pilot=s.manual!;
  assert.ok(s.v+pivot-noseGear>strip.start && s.v+pivot<stopway.south-20);
  assert.ok(s.gearState.pavement.stopway && !s.standOption && pilot.canReturn(s));
  assert.equal(pilot.cue(s),"Stopway · Stopped");
  const {cores,elapsed}=s;
  pilot.returnToRunway(s);
  assert.ok(s.manual===pilot && s.cores===cores && s.elapsed===elapsed && pilot.flap===2);
  assert.ok(pilot.park && !s.gearState.pavement.stopway && !pilot.canReturn(s));
});
