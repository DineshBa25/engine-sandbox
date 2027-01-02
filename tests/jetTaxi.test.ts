import {test} from "node:test";
import assert from "node:assert/strict";
import {knots,pavedHalfWidth,strip} from "../src/aircraft/flight";
import {bay} from "../src/aircraft/gannet";
import {canReturnToRunway,returnToRunway} from "../src/aircraft/jet/recovery";
import {advanceJet,enginePrompt,jetFlight,startParkedEngines,sticks} from "../src/aircraft/jet/flight";
import {applyJetSwitch} from "../src/aircraft/jet/inputs";
import {noseStation,onJetPavement,taxiCue,taxiSteering,wheelSurface} from "../src/aircraft/jet/taxi";
import {beginLineup,beginTaxiIn,beginTaxiOut} from "../src/aircraft/jet/taxiGuide";
import {callTug,canCallTug,standZ} from "../src/aircraft/jet/pushback";
import {dockingCue} from "../src/city/aviation/docking";
import {elbow,exits,jetStand,paved,taxi,tugBay} from "../src/aircraft/taxiways";

test("738 tiller assistance fades to pedal travel by 25 knots",()=>{
  const rad=Math.PI/180;
  assert.ok(Math.abs(taxiSteering(-1,0)+78*rad)<1e-7);
  assert.ok(Math.abs(taxiSteering(1,25/knots)-7*rad)<1e-7);
  assert.ok(taxiSteering(.1,0)<7*rad);
  assert.ok(taxiSteering(1,60/knots)<7*rad);
});

test("738 can steer off runway 36 at 75 knots, return to asphalt and stop without restarting",()=>{
  const s=jetFlight("runway");
  s.brake=false;s.throttle=1;
  const run=(n:number,yaw=0,brakes=0)=>advanceJet(s,{...sticks(),yaw,brakes},n);
  run(10.5);run(1.7,-1);s.throttle=0;run(6.8);
  assert.ok(s.speed*knots>75 && s.z>pavedHalfWidth+3 && !s.failed);
  assert.equal(taxiCue(s),"Grass · Runway right");
  assert.ok(canReturnToRunway(s) && !returnToRunway(s,true));
  const coast=structuredClone(s);
  coast.z=0;coast.heading=0;
  const turf={...structuredClone(coast),z:pavedHalfWidth+6};
  advanceJet(coast,sticks(),2);advanceJet(turf,sticks(),2);
  assert.ok(coast.speed>turf.speed+.5);
  run(5.2,1);run(6.2);run(3.5,-1);
  assert.ok(!s.grass && s.speed*knots>65);
  run(11,0,1);
  assert.ok(!s.failed && !s.speed && Math.abs(s.z)<6 && s.elapsed>35);
});

test("738 nose wheels crossing either threshold retain grip but leave the taxi envelope",()=>{
  for(const [x,heading] of [[strip.end+9,0],[strip.start-9,Math.PI]]){
    const s={...jetFlight("runway"),x,heading,speed:6,brake:false};
    wheelSurface(s);
    assert.ok(!s.grass && s.stopway && !onJetPavement(s,true));
    assert.equal(taxiCue(s),"Stopway · Brake");
    assert.ok(!canReturnToRunway(s,true));
    s.speed=0;s.throttle=0;
    assert.ok(returnToRunway(s,true) && !s.stopway && s.brake);
  }
});

test("738 grass directions follow the nose, including past thresholds and between the Bay strips",()=>{
  const s={...jetFlight("runway"),x:-500,z:-50,grass:1};
  assert.equal(taxiCue(s),"Grass · Runway left");
  s.heading=Math.PI;
  assert.equal(taxiCue(s),"Grass · Runway right");
  s.x=strip.end-200;s.z=0;
  assert.equal(taxiCue(s),"Grass · Runway ahead");
  s.heading=0;
  assert.equal(taxiCue(s),"Grass · Runway behind");
  s.x=bay.x+60;s.z=bay.z-300;s.heading=Math.PI/2;
  assert.equal(taxiCue(s),"Grass · Runway left");
  s.x=bay.x+bay.separation-60;
  assert.equal(taxiCue(s),"Grass · Runway right");
});

test("optional tow checks current controls and keeps the same running aircraft",()=>{
  const s=jetFlight("runway");
  assert.ok(!returnToRunway(s));
  s.brake=false;s.throttle=1;
  advanceJet(s,sticks(),10.5);
  advanceJet(s,{...sticks(),yaw:-1},1.7);
  s.throttle=0;
  advanceJet(s,sticks(),3.7);
  advanceJet(s,{...sticks(),brakes:1},18);
  assert.ok(!s.failed && !s.speed && s.grass && canReturnToRunway(s,true));
  for(const change of [{speed:.1},{throttle:.08},{brake:true},{reverse:true}]){
    assert.ok(!returnToRunway({...s,...change},true));
  }
  for(const change of [{height:1},{gear:.5},{auto:true},{failed:"Hard landing"},{failed:"Stand collision"}]){
    assert.ok(!returnToRunway({...s,...change}));
  }
  assert.ok(!returnToRunway({...jetFlight("stand"),grass:1}));
  s.trim=1.5;s.flaps=15;
  const state=()=>structuredClone([s.start,s.elapsed,s.fuel,s.engines,s.flaps,s.flapAngle,s.trim,s.lights,s.groundRoll,s.noseRoll]);
  const before=state();
  assert.ok(returnToRunway(s,true));
  assert.deepEqual(state(),before);
  assert.deepEqual([s.x,s.z,s.heading,s.speed,s.grass,s.brake,s.throttle],[strip.start-30,0,0,0,0,true,0]);
  assert.ok(!returnToRunway(s));
  s.brake=false;s.throttle=.6;
  advanceJet(s,sticks(),6);
  assert.ok(!s.failed && !s.grass && s.speed>2);
});

test("water contact offers a tow and a spooled-up jet stays parked on wet pavement",()=>{
  const s={...jetFlight("departure"),auto:false,brake:false,x:-500,z:-1500,speed:60};
  advanceJet(s,sticks(),.1);
  assert.equal(s.failed,"Water contact");
  assert.ok(s.engines[0].n1>90 && !returnToRunway(s,true) && returnToRunway(s));
  const x=s.x;
  advanceJet(s,sticks(),6,.68);
  assert.deepEqual([s.speed,s.x,s.brake,s.failed],[0,x,true,""]);
  Object.assign(s,{x:bay.x-70,z:bay.z-300,returning:true,grass:1});
  assert.ok(returnToRunway(s));
  assert.equal(taxiCue(s),"Gannet · 27R");
  assert.ok(s.z<bay.z-bay.length+100 && Math.sin(s.heading)<-.999);
});

test("a towed arrival still taxis to J1 or B2 after missing the exit",()=>{
  for(const remote of [false,true]){
    const s={...jetFlight("runway"),landingTime:400,elapsed:420,touchdown:218,grass:1,
      x:remote ? bay.x+70:strip.end-60,z:remote ? bay.z-bay.length:4,gannet:remote};
    assert.ok(returnToRunway(s));
    assert.deepEqual([s.landingTime,s.elapsed,s.touchdown],[400,420,218]);
    assert.ok(beginTaxiIn(s));
    advanceJet(s,sticks(),300);
    assert.equal(s.failed,"");
    assert.equal(taxiCue(s),remote ? "B2 · Parked":"J1 · Parked");
  }
});

test("turf affects wet and dry wheel braking but leaves water and aircraft stands protected",()=>{
  function roll(z:number,grip:number){
    const s={...jetFlight("runway"),z,x:-400,speed:26,brake:false};
    advanceJet(s,{...sticks(),brakes:1},3,grip);
    return s;
  }
  for(const grip of [1,.74]){
    const grass=roll(50,grip),strip=roll(0,grip);
    assert.ok(!grass.failed && !strip.failed && grass.speed>strip.speed);
  }
  assert.equal(roll(-99,1).failed,"Stand collision");
  assert.equal(roll(-1500,1).failed,"Water contact");
});

test("a taxi exit supports all three gears only at ground taxi speeds",()=>{
  for(const exit of exits){
    const s={...jetFlight("runway"),x:exit.x,z:taxi.hold,heading:Math.PI/2,speed:4};
    assert.ok(onJetPavement(s,true));
    assert.equal(taxiCue(s),"Taxi "+exit.name);
    assert.ok(!onJetPavement(s,false));
    assert.ok(!onJetPavement({...s,speed:30/knots},true));
    // The nose tire is on asphalt but the outboard main tire is over grass.
    assert.ok(!onJetPavement({...s,x:exit.x+7},true));
    assert.ok(!onJetPavement({...s,x:jetStand.x},true));
  }
});

for(const grip of [1,.74]){
  test("738 taxis from runway 36 to J1 and parks on "+(grip===1?"dry":"wet")+" pavement",()=>{
    const s=jetFlight("runway");
    function roll(seconds:number,yaw=0,brakes=0){
      advanceJet(s,{...sticks(),yaw,rudderHeld:!!yaw,brakes},seconds,grip);
      assert.equal(s.failed,"");
    }
    roll(1);
    s.brake=false;
    roll(45.7);
    roll(8.5,1);
    roll(13);
    assert.ok(s.noseRoll>s.groundRoll);
    roll(9.1,-1);
    roll(grip===1?39.6:39.5);
    roll(grip===1 ? .8:1.1,0,1);
    roll(5.2);
    roll(8.5,1);
    roll(5.2);
    roll(3,0,1);
    assert.equal(s.speed,0);
    assert.ok(Math.abs(s.x+noseStation*Math.cos(s.heading)-jetStand.x)<.5);
    assert.ok(Math.abs(s.z+noseStation*Math.sin(s.heading)-jetStand.stop)<.5);
    assert.equal(taxiCue(s),"J1 · Stop");
    applyJetSwitch(s,"KeyB");
    assert.equal(taxiCue(s),"J1 · Parked");
    assert.equal(taxiCue({...s,x:s.x+3}),"J1 · Align");
    assert.equal(taxiCue({...s,z:s.z-3}),"J1 · Past stop");
    assert.ok(!onJetPavement({...s,x:s.x+40},true));
  });
}

test("J1 pushback holds on request, tracks the tow pin and waits for the brake before disconnect",()=>{
  const s=jetFlight("stand"),t=s.tug!;
  const c=sticks();
  assert.ok(s.brake && s.engines.every(e=>!e.enabled && !e.lit && !e.n1 && !e.n2));
  assert.equal(s.flaps,0);
  assert.equal(t.phase,"ready");
  assert.equal(applyJetSwitch(s,"KeyV"),false);
  assert.equal(applyJetSwitch(s,"Digit2"),false);
  assert.equal(enginePrompt(s),undefined);
  assert.ok(applyJetSwitch(s,"KeyB"));
  assert.ok(!s.brake);
  advanceJet(s,{...c,throttle:1,yaw:1},16);
  assert.equal(s.throttle,0);
  assert.ok(s.steer<0 && s.groundRoll<0 && s.noseRoll<s.groundRoll);
  advanceJet(s,{...c,brakes:1},4);
  assert.equal(t.phase,"hold");
  const stopped=[s.x,s.z,s.heading];
  advanceJet(s,c,2);
  assert.deepEqual([s.x,s.z,s.heading],stopped);
  assert.ok(applyJetSwitch(s,"KeyB"));
  for(let i=0;i<450;i++){
    const x=t.x,z=t.z;
    advanceJet(s,c,.1);
    assert.equal(s.failed,"");
    assert.ok(Math.hypot(t.x-x,t.z-z)*36<5);
    assert.ok(Math.abs(t.x-s.x-noseStation*Math.cos(s.heading))<1e-6);
    assert.ok(Math.abs(t.z-s.z-noseStation*Math.sin(s.heading))<1e-6);
  }
  assert.equal(t.phase,"set");
  assert.equal(s.speed,0);
  assert.equal(s.heading,Math.PI);
  assert.ok(Math.abs(s.z-taxi.parallel)<.01);
  assert.ok(applyJetSwitch(s,"KeyB"));
  assert.ok(s.brake && !applyJetSwitch(s,"KeyB"));
  startParkedEngines(s);
  assert.ok(s.engines.every(e=>!e.enabled));
  const fixed=[s.x,s.z,s.heading];
  advanceJet(s,c,28);
  assert.equal(t.phase,"clear");
  assert.ok(Math.abs(t.x-jetStand.x)>8 && t.z<taxi.parallel-25);
  assert.deepEqual([s.x,s.z,s.heading],fixed);
  startParkedEngines(s);
  advanceJet(s,c,40);
  assert.ok(s.engines.every(e=>e.lit && e.n1>20));
  assert.ok(applyJetSwitch(s,"KeyB"));
  advanceJet(s,c,30);
  assert.ok(s.x>fixed[0]+15 && taxiCue(s)?.startsWith("Taxi A"));
  assert.equal(s.failed,"");
});

test("the C exit supports the full tire footprint around both sides of the bend",()=>{
  for(let i=0;i<=24;i++){
    for(const side of [-1,1]){
      const inside=elbow(i*Math.PI/48,side*(taxi.halfWidth-.5));
      const edge=elbow(i*Math.PI/48,side*(taxi.halfWidth-.2));
      assert.ok(paved(inside.x,inside.z,.44));
      assert.ok(!paved(edge.x,edge.z,.44));
    }
  }
});

for(const grip of [1,.74]){
  test("738 flies from J1 back to J1 without resetting the airframe at grip "+grip,()=>{
    const s=jetFlight("stand"),c=sticks();
    function advance(seconds:number){
      advanceJet(s,c,seconds,grip);
      assert.equal(s.failed,"");
    }
    assert.ok(!beginTaxiOut(s));
    applyJetSwitch(s,"KeyB");
    advance(60);
    applyJetSwitch(s,"KeyB");
    advance(28);
    startParkedEngines(s);
    assert.ok(!beginTaxiOut(s));
    advance(40);
    assert.ok(beginTaxiOut(s));
    assert.ok(!beginLineup(s));
    advance(80);
    assert.equal(s.leg,"Hold short");
    assert.ok(s.brake && !s.speed && s.flapAngle===5);
    // The radome is 4.77 m ahead of the nose wheels.
    const nose=s.z-18.7*Math.sin(s.heading);
    assert.ok(nose<taxi.hold-1 && nose>taxi.hold-4);
    const position=[s.x,s.z,s.heading];
    advance(10);
    assert.ok(beginLineup(s));
    assert.deepEqual([s.x,s.z,s.heading],position);
    // Resume the apron bend before rolling onto 36. Check the first
    // acceleration through 10 kt instead of assuming a fixed taxi time.
    for(let t=0;t<65 && s.ias<=10;t++)advance(1);
    assert.ok(s.ias>10 && Math.abs(s.z)<.5 && Math.cos(s.heading)>.9999);
    advance(97);
    assert.ok(s.height>300 && !s.gear && !s.flapAngle);
    assert.ok(!beginTaxiIn(s));
    advance(178);
    assert.ok(s.touchdown>0 && s.brake && !s.speed && !s.height);
    assert.ok(!beginTaxiOut(s) && !beginTaxiIn({...s,reverse:true}));
    const before=[s.x,s.z,s.heading,s.elapsed,s.fuel];
    assert.ok(beginTaxiIn(s));
    assert.deepEqual([s.x,s.z,s.heading,s.elapsed,s.fuel],before);
    // The earlier runway 36 touchdown leaves 76 m more to taxi to C.
    advance(145);
    assert.equal(s.leg,"Taxi J1");
    assert.ok(Math.abs(s.z-taxi.parallel)<.1 && s.ias<16 && !s.flapAngle);
    const manual={...s,engines:s.engines.map(e=>({...e}))};
    advanceJet(manual,{...c,brakes:1},.1,grip);
    assert.ok(!manual.auto && manual.pedal>s.pedal && Math.hypot(manual.x-s.x,manual.z-s.z)<1);
    advance(160);
    assert.ok(!s.auto && s.brake && !s.speed && !s.flaps && !s.spoiler);
    assert.equal(taxiCue(s),"J1 · Parked");
    assert.ok(Math.hypot(s.x+noseStation*Math.cos(s.heading)-jetStand.x,
      s.z+noseStation*Math.sin(s.heading)-jetStand.stop)<.5);
    assert.ok(s.fuel<before[4] && s.elapsed>before[3]+289);
  });
}

test("J1 guidance uses the nose axle to correct left and right and confirms Park",()=>{
  const s={...jetFlight("stand"),tug:undefined,brake:false};
  assert.equal(dockingCue({...s,x:s.x+1,z:standZ+12})?.steer,-1);
  assert.equal(dockingCue({...s,x:s.x-1,z:standZ+12})?.steer,1);
  assert.equal(dockingCue({...s,z:standZ+3.2})?.text,"3.2 m");
  assert.equal(dockingCue(s)?.text,"STOP");
  assert.ok(!canCallTug(s));
  s.brake=true;
  assert.equal(dockingCue(s)?.text,"OK");
  assert.equal(dockingCue({...s,z:standZ-2})?.text,"PAST");
  assert.equal(dockingCue({...s,x:s.x-3})?.text,"ALIGN");
  assert.ok(!canCallTug({...s,x:s.x-3}));
  assert.ok(!canCallTug({...s,z:standZ-2}));
});

test("a returning 738 can connect a tractor and fly again on its remaining fuel",()=>{
  const s=jetFlight("final"),c=sticks();
  const advance=(seconds:number)=>{
    advanceJet(s,c,seconds,.74);
    assert.equal(s.failed,"");
  };
  advance(70);
  assert.ok(beginTaxiIn(s));
  advance(290);
  assert.equal(taxiCue(s),"J1 · Parked");
  assert.ok(!callTug(s));
  const pose=[s.x,s.z,s.heading],fuel=s.fuel,clock=s.elapsed;
  for(const e of s.engines)e.enabled=false;
  assert.ok(callTug(s));
  const t=s.tug!;
  assert.ok(!callTug(s));
  advance(12);
  assert.deepEqual([t.x,t.z],[tugBay.x,tugBay.z]);
  assert.ok(s.engines.every(e=>!e.lit && e.n1>1));
  const phases=new Set<string>();
  for(let i=0;i<500 && t.phase!=="ready";i++){
    const {x,z}=t;
    phases.add(t.phase);
    assert.ok(!applyJetSwitch(s,"KeyB") && !applyJetSwitch(s,"Digit1"));
    advance(.1);
    assert.ok(Math.hypot(t.x-x,t.z-z)<.28);
    assert.ok(s.engines.every(e=>!e.enabled));
  }
  assert.deepEqual([...phases],["wait","approach","check","couple","secure"]);
  assert.equal(t.phase,"ready");
  assert.deepEqual([s.x,s.z,s.heading],pose);
  assert.equal(s.fuel,fuel);
  assert.ok(s.elapsed>clock+45);
  assert.ok(Math.hypot(t.x-s.x-noseStation*Math.cos(s.heading),
    t.z-s.z-noseStation*Math.sin(s.heading))<1e-6);
  assert.ok(applyJetSwitch(s,"KeyB"));
  advance(.1);
  assert.ok(Math.abs(s.x-pose[0])<.01 && Math.abs(s.z-pose[1])<.01);
  advance(60);
  assert.ok(s.landingTime<0 && !s.touchdown && Math.abs(s.z-taxi.parallel)<.001);
  assert.ok(applyJetSwitch(s,"KeyB"));
  advance(30);
  assert.ok(Math.hypot(t.x-tugBay.x,t.z-tugBay.z)<.001);
  startParkedEngines(s);
  advance(40);
  assert.ok(beginTaxiOut(s));
  advance(88);
  assert.ok(beginLineup(s));
  advance(330);
  assert.ok(beginTaxiIn(s));
  advance(280);
  assert.equal(taxiCue(s),"J1 · Parked");
  assert.ok(s.fuel<fuel-200 && s.landingTime>clock);
});

test("738 tires coast after liftoff, then the mains brake before the nose snubbers engage",()=>{
  const s=jetFlight("departure"),c=sticks();
  while(!s.height && !s.failed && s.elapsed<45)advanceJet(s,c,1/60);
  assert.ok(s.height>0 && s.gearDown);
  const ground=s.groundRoll,nose=s.noseRoll;
  const offset=s.mainSpin.offset;
  assert.ok(s.noseSpin.speed>50 && s.noseSpin.speed<s.mainSpin.speed);
  advanceJet(s,c,1);
  assert.ok(s.mainSpin.offset-offset>70 && s.gear===1);
  assert.equal(s.noseRoll,nose);
  assert.equal(s.groundRoll,ground);
  advanceJet(s,c,4);
  assert.equal(s.mainSpin.speed,0);
  assert.ok(s.gear>0 && s.gear<.8 && s.noseSpin.speed>50);
  const stopped=s.mainSpin.offset;
  while(s.gear>0 && !s.failed && s.elapsed<45)advanceJet(s,c,1/60);
  assert.equal(s.gear,0);
  assert.ok(s.noseSpin.speed>40);
  advanceJet(s,c,.75);
  assert.equal(s.noseSpin.speed,0);
  assert.equal(s.mainSpin.offset,stopped);
  assert.equal(s.failed,"");
});

test("738 tread speeds catch up separately on landing and take longer in rain",()=>{
  function approach(grip:number){
    const s=jetFlight("final"),c=sticks();
    const tick=()=>advanceJet(s,c,1/120,grip);
    while(s.height>0 && s.elapsed<65 && !s.failed)tick();
    assert.ok(s.touchdown>0 && s.speed>60);
    tick();
    assert.ok(s.mainSpin.slip>50 && s.mainSpin.speed<s.speed);
    assert.equal(s.noseSpin.speed,0);
    while(s.mainSpin.speed<s.speed && s.elapsed<s.landingTime+1 && !s.failed)tick();
    assert.equal(s.mainSpin.speed,s.speed);
    const duration=s.elapsed-s.landingTime;
    assert.ok(s.mainSpin.offset<0);
    assert.equal(s.noseSpin.slip,0);
    while(!s.noseSpin.speed && s.elapsed<s.landingTime+3 && !s.failed)tick();
    assert.ok(s.pitch<.003 && s.noseSpin.slip>50);
    advanceJet(s,c,2,grip);
    assert.equal(s.failed,"");
    assert.equal(s.noseSpin.slip,0);
    assert.ok(Math.abs(s.noseSpin.speed-s.speed)<.01);
    return duration;
  }
  const dry=approach(1),wet=approach(.74);
  assert.ok(dry>.1 && dry<.3 && wet>dry && wet<1);
});
