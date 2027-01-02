// Run with: node_modules/.bin/esbuild tests/flight.test.ts --bundle --platform=node | node
import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, aero, depart, feet, flyover, newFlight, shortFinal, strip, type Control, type Flight } from "../src/aircraft/flight";
import { landingWarning, practiceCall, touchdownReport } from "../src/aircraft/landing";
import { cylinderPose, engineDisplay, newInspection, rodLength, stepCrank } from "../src/aircraft/engineCycle";

test("Skyhawk stopways have runway braking but never offer a landing flare",()=>{
  const roll=(x:number)=>{
    const s={...newFlight(),runway:true,brake:false,x,speed:12};
    advance(s,new Set(["brakes"]),.4);
    return s;
  };
  const ref=roll(0);
  for(const x of [strip.end-10,strip.start+20]){
    const s=roll(x);
    assert.equal(s.speed,ref.speed);
    assert.equal(landingWarning(s),"Stopway · Brake");
    assert.equal(practiceCall({...s,height:2,landingPractice:true}),"missed");
  }
});

test("mounting the cutaway exposes the same engine in exterior views, not the cockpit", () => {
  const settings = newInspection();
  assert.equal(engineDisplay("engine", settings).showPlane, false);
  assert.equal(engineDisplay("exterior", settings).exposed, false);
  assert.equal(engineDisplay("exterior", settings).flow, true);
  settings.mounted = true;
  for (const view of ["engine","side","exterior","chase"] as const) {
    const display = engineDisplay(view, settings);
    assert.ok(display.showPlane && display.exposed && display.flow);
    assert.equal(display.inspecting, view === "engine");
  }
  const pilot = engineDisplay("cockpit", settings);
  assert.ok(pilot.showPlane && !pilot.exposed && !pilot.flow);
  settings.flow = false;
  assert.equal(engineDisplay("engine", settings).flow, false);
});

test("the cutaway completes 1-3-2-4 in 720 degrees without stretching the rods", () => {
  let angle = 0;
  for (let i = 0; i < 48; i++) {
    const poses = [1,2,3,4].map(n => cylinderPose(angle, n));
    assert.deepEqual(poses.map(p => p.stroke).sort(), [0,1,2,3]);
    assert.equal(poses.findIndex(p => p.stroke === 0) + 1, [1,3,2,4][Math.floor(i/12)]);
    for (const p of poses) {
      assert.ok(Math.abs(Math.hypot(p.rise, p.pistonZ - p.throwZ) - rodLength) < 1e-10);
      if (i % 12) {
        assert.equal(p.intake > 0, p.stroke === 2);
        assert.equal(p.exhaust > 0, p.stroke === 1);
      }
    }
    angle = stepCrank(angle);
  }
  assert.equal(angle, 0);
});

test("pausing the illustration freezes the shaft without stopping the simulated engine", () => {
  const s = { ...newFlight(), ignition: true, propAngle: 1 };
  advance(s, new Set(), 1/90, 0);
  assert.ok(s.rpm > 0 && s.flow > 0);
  assert.equal(s.propAngle, 1);
  assert.equal(s.flowPhase, 0);
  advance(s, new Set(), 1/90, 0.035);
  assert.ok(s.propAngle > 1);
  assert.ok(s.flowPhase > 0);
  const phase = s.flowPhase;
  advance(s, new Set(), 1/90, 0);
  assert.equal(s.flowPhase, phase);
});

function fly(s: Flight, seconds: number, ...inputs: Control[]) {
  const held = new Set(inputs);
  let stalled = false;
  for (let i = 0; i < seconds * 90; i++) {
    advance(s, held, 1 / 90);
    stalled ||= s.stalled;
  }
  return stalled;
}

test("hangar controls animate without moving the aircraft; fuel and mixture affect power", () => {
  const s = newFlight();
  s.ignition = true;
  s.flaps = 30;
  fly(s, 3, "more", "yawLeft");
  assert.ok(s.rpm > 1800 && s.fuel < 53 && s.rudder < 0);
  assert.ok(Math.abs(s.flapAngle - 15) < 0.01);
  assert.equal(s.x, 0);
  s.mixture = 0;
  fly(s, 6);
  assert.equal(s.flapAngle, 30);
  assert.equal(s.ignition, false);
  assert.equal(s.rpm, 0);
  assert.equal(s.flow, 0);
});

test("brake holds at full throttle and a manual rotation lifts off without stalling", () => {
  const s = { ...depart(), autoClimb: false, brake: true };
  fly(s, 4, "left");
  assert.equal(s.heading, 0);
  assert.equal(s.groundRoll, 0);
  fly(s, 2); // Let the nosewheel center before measuring straight-line travel.
  s.brake = false;
  fly(s, 13);
  assert.ok(s.ias >= 54 && s.height === 0);
  assert.ok(Math.abs(s.groundRoll + s.x) < 0.001);
  assert.equal(fly(s, 4, "up"), false);
  assert.ok(s.height > 2 && s.climb > 0);
});

test("assisted takeoff hands off to manual controls and a right bank turns right", () => {
  const s = depart();
  assert.equal(fly(s, 35), false);
  assert.ok(!s.autoClimb && s.height > 35 && s.ias > 65);
  const roll = s.groundRoll;
  s.stickX = 0.8;
  fly(s, 3);
  assert.ok(s.bank > 0 && s.heading > 0 && s.heading < 1 && s.z < 0);
  assert.equal(s.groundRoll, roll);
  const manual = depart();
  manual.stickY = 0.5;
  fly(manual, 1);
  assert.equal(manual.autoClimb, false);
});

test("sustained pull causes a stall; lowering the nose recovers airspeed", () => {
  const s = depart();
  fly(s, 40);
  assert.equal(fly(s, 20, "up"), true);
  const slow = s.ias;
  fly(s, 5, "down");
  assert.ok(!s.stalled && s.ias > slow);
});

test("runway 36 practice crosses near 50 feet and allows a manual flare and stop on pavement",()=>{
  for(const hz of [90,120,144]){
    const s=shortFinal(),keys=new Set<Control>();
    assert.ok(!s.autoClimb && s.landingPractice && s.runway && !s.brake && s.ignition);
    assert.equal(s.ias,65);
    assert.equal(s.x-strip.start,1852/4);
    assert.equal(s.flapAngle,20);
    let crossing=0;
    while(s.height>0 && s.elapsed<38){
      if(!crossing && s.x<=strip.start)crossing=s.height*feet;
      if(s.height*feet<=10){
        s.throttle=0;
        s.stickY=.65;
      }
      advance(s,keys,1/hz);
      assert.ok(!s.stallWarning && Math.abs(s.z)<strip.halfWidth/2);
    }
    assert.ok(crossing>47 && crossing<57);
    assert.ok(s.x<strip.start-200 && s.x>strip.start-420 && Math.abs(s.z)<2);
    assert.ok(s.landingTime>20 && s.landingTime<30);
    assert.ok(!s.landedOffRunway && touchdownReport(s).startsWith("Touchdown"));
    assert.ok(s.ias>57 && s.ias<66 && s.touchdown>70 && s.touchdown<255);
    s.stickY=0;
    s.brakeInput=1;
    const touchdown=s.x;
    while(s.speed>0 && s.elapsed<60)advance(s,keys,1/hz);
    assert.equal(s.speed,0);
    assert.ok(touchdown-s.x>70 && touchdown-s.x<230);
    assert.ok(s.x>strip.end && Math.abs(s.z)<strip.halfWidth/2);
  }
});

test("a missed short final cannot prompt idle or a flare off either edge",()=>{
  const s=shortFinal();
  assert.equal(practiceCall(s),"approach");
  const low={...s,x:strip.start-120,height:9/feet};
  assert.equal(practiceCall(low),"flare");
  for(const change of [{z:-strip.halfWidth},{z:strip.halfWidth},{x:strip.start+12},
    {x:strip.end-1},{heading:Math.PI}]) {
    const missed={...low,...change};
    assert.equal(practiceCall(missed),"missed");
    assert.equal(landingWarning(missed),"Go around");
    for(const lostPower of [{ignition:false},{fuel:0},{mixture:0}])
      assert.equal(landingWarning({...missed,...lostPower}),undefined);
    assert.equal(practiceCall({...missed,throttle:75}),undefined);
    assert.equal(practiceCall({...missed,landingPractice:false}),undefined);
  }
  assert.equal(landingWarning({...low,z:strip.halfWidth+2,height:51/feet}),undefined);
  assert.equal(landingWarning({...low,z:strip.halfWidth+2,height:49/feet}),"Go around");
});

test("an off-runway practice contact records the surface and rate through rollout",()=>{
  for(const yaw of [-.5,.5]){
    const s=shortFinal(),keys=new Set<Control>();
    let warned=false;
    for(let frame=0;s.height>0 && frame<3600;frame++){
      s.yawInput=frame<120 ? yaw:0;
      advance(s,keys,1/120);
      if(s.height && s.height*feet<=10){
        assert.equal(landingWarning(s),"Go around");
        warned=true;
      }
    }
    assert.ok(warned && s.landedOffRunway && Math.abs(s.z)>strip.halfWidth && s.touchdown>0);
    const result=touchdownReport(s);
    assert.equal(result,"Off runway · "+Math.round(s.touchdown)+" fpm");
    s.z=0;
    advance(s,keys,1/120);
    assert.equal(landingWarning(s),result);
    assert.match(landingWarning({...s,touchdown:500}) ?? "",/Hard.*Off runway.*500 fpm/);
    s.elapsed=s.landingTime+6.1;
    assert.equal(landingWarning(s),undefined);
  }
  const retry=shortFinal();
  assert.ok(!retry.landedOffRunway && !landingWarning(retry));
});

test("short final leaves the pilot in control and adding go-around power clears landing cues",()=>{
  const s=shortFinal(), other=shortFinal();
  s.stickX=.35;
  s.throttle=100;
  fly(s,1);
  assert.ok(s.bank>0 && !s.autoClimb && !s.landingPractice);
  assert.deepEqual(other,shortFinal());
});

test("power-off glide touches down, records sink rate and rolls to a stop", () => {
  const s = depart();
  fly(s, 35);
  s.ignition = false;
  fly(s, 23);
  assert.ok(s.height === 0 && s.speed > 0 && s.touchdown > 0 && s.landingTime > 35);
  s.brake = true;
  fly(s, 12);
  assert.equal(s.speed, 0);
  assert.equal(s.climb, 0);
});

test("short and fine inputs give smaller corrections than held keys; releasing damps the roll",()=>{
  const short=flyover(0,0),fine=flyover(0,0),full=flyover(0,0);
  fly(short,.15,"right");
  fly(short,.85);
  fly(fine,1,"right","fine");
  fly(full,1,"right");
  assert.ok(short.bank>0 && short.bank<fine.bank && fine.bank<full.bank*.55);
  assert.ok(full.rollRate>0 && full.slip<0);
  fly(full,10);
  assert.ok(Math.abs(full.bank)<.02 && Math.abs(full.slip)<.001);
  const throttle=flyover(0,0);
  fly(throttle,1,"less","fine");
  assert.ok(Math.abs(throttle.throttle-66)<.01);
});

test("flyover is trimmed for cruise and a bank costs altitude without elevator",()=>{
  const s=flyover(0,0);
  fly(s,40);
  assert.ok(Math.abs(s.height-325)<5 && Math.abs(s.climb)<.25);
  const level=s.height;
  fly(s,4,"left");
  assert.ok(s.height<level-4 && s.bank<0);
});

test("assisted rotation clears the strip without skipping or wandering off center",()=>{
  const s=depart();
  for(let i=0;i<30*90;i++) {
    const h=s.height;
    advance(s,new Set(),1/90);
    assert.ok(s.height>=h && Math.abs(s.z)<.1 && !s.stallWarning);
  }
  assert.ok(s.height>20);
});

test("warning precedes stall, lift breaks progressively and induced drag falls in ground effect",()=>{
  const s=flyover(0,0);
  let warning=false;
  for(let i=0;i<20*90 && !s.stalled;i++) {
    advance(s,new Set(["up"]),1/90);
    warning ||= s.stallWarning && !s.stalled;
  }
  assert.ok(warning && s.stalled);
  assert.ok(Math.abs(aero(15.51,0,100,0).cl-aero(15.49,0,100,0).cl)<.01);
  assert.ok(aero(8,0,0,0).cd<aero(8,0,100,0).cd);
});

test("momentary braking and nosewheel response follow speed without toggling parking brake",()=>{
  const slow={...depart(),autoClimb:false,throttle:0,speed:5};
  const fast={...slow,speed:24};
  fly(slow,1,"yawRight");
  fly(fast,1,"yawRight");
  assert.ok(slow.noseWheel>fast.noseWheel && slow.yawRate>fast.yawRate);
  fly(slow,2,"brakes");
  assert.ok(!slow.brake && slow.speed===0 && slow.yawRate===0);
  fly(slow,1);
  assert.ok(slow.pedal<.01);
});

test("Skyhawk rudder and toe brake override steering without latching the parking brake", () => {
  const s = {...newFlight(), runway:true, brake:false, stickX:.8, yawInput:-.4, brakeInput:.35};
  fly(s, 1);
  assert.ok(Math.abs(s.rudder + .4) < .001 && Math.abs(s.pedal - .35) < .001);
  assert.ok(s.aileron > .79 && !s.brake);
  s.yawInput = s.brakeInput = 0;
  fly(s,1);
  assert.ok(s.rudder > .79 && s.pedal < .001);
  s.brake = true;
  fly(s,.1);
  assert.equal(s.pedal,1);
});
