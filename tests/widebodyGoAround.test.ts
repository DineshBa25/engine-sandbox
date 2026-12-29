import assert from "node:assert/strict";
import {test} from "node:test";
import {bay} from "../src/aircraft/gannet";
import {Circuit} from "../src/aircraft/widebody/circuit";
import {approachSignal} from "../src/aircraft/widebody/ils";

const pose=(s:Circuit)=>[s.elapsed,s.u,s.v,s.yaw,s.speed,s.height,s.climbRate,s.pitch,s.bank,
  s.gear,s.highLift.flap,s.highLift.slat,s.controls.flex,s.lever,s.fuel.remaining,...s.n1,...s.rotation];

test("A380 go-around keeps the aircraft and waits for a climb before moving gear or flaps",()=>{
  const s=new Circuit();
  s.practice(true,10);
  for(let i=0;i<1400 && s.height>76*.3048;i++)s.step(.05);
  const f=s.manual!;
  assert.ok(s.height<26 && s.canGoAround && f.canRewind);
  f.vacate.select(s,bay.exit);
  assert.equal(f.vacate.exit,bay.exit);
  f.inputs.pitch=-.25;
  const start=pose(s);
  assert.ok(s.beginGoAround());
  assert.deepEqual(pose(s),start);
  assert.equal(f.throttle,1);
  assert.equal(s.pilot,undefined);
  assert.equal(approachSignal(s),undefined);
  assert.ok(!f.inputs.pitch && !f.vacate.exit && !f.canRewind && !s.canGoAround);
  s.step(2);
  assert.ok(s.climbRate<0 && s.height>12 && s.gear===1 && f.flap===4 && s.controls.elevators.effort>0);
  s.step(8);
  assert.ok(s.climbRate>5 && s.gear<1 && s.gear>0 && s.highLift.flap<33 && s.highLift.flap>26);
  const here=pose(s);
  s.takeControls();
  assert.deepEqual(pose(s),here);
  assert.equal(s.pilot,f);
  assert.equal(f.motion.south,10);
  assert.ok(!s.goAround && !f.inputs.pitch && !f.inputs.yaw && !f.gearDown && !f.inputs.flareAssist);
  s.step(1.5);
  assert.ok(f.canRewind);
  f.rewind(s);
  assert.deepEqual(pose(s),here);
});

test("A380 rechecks the 27R final before accepting a missed approach",()=>{
  const s=new Circuit();
  assert.ok(!s.beginGoAround());
  s.practice(true);
  const f=s.manual!;
  assert.ok(s.canGoAround);
  for(const field of [{v:bay.separation},{yaw:-Math.PI/2},{bank:.25},{speed:33},{gear:.1},
    {height:20},{height:400},{climbRate:-9},{height:24,climbRate:-6.4},{pitch:-.12},{u:200}]){
    const restore={...s};
    Object.assign(s,field);
    assert.ok(!s.beginGoAround());
    Object.assign(s,restore);
  }
  s.started[2]=false;
  assert.ok(!s.beginGoAround());
  s.started[2]=true;
  f.gearDown=false;
  assert.ok(!s.beginGoAround());
  f.gearDown=true;
  s.fuel.used=s.fuel.block-3000;
  assert.ok(!s.beginGoAround());
  assert.equal(s.pilot,f);
  assert.equal(f.throttle,.424);
});

test("A380 flies the return in rain, captures 27R again, flares, reverses and joins the E2 taxi route",()=>{
  const s=new Circuit();
  s.practice(true,-10);
  s.step(42,1,1);
  const f=s.manual!;
  assert.ok(s.beginGoAround());
  const legs=new Set<string>(),flaps=new Set<number>();
  let capture=false,aligned=false,reverse=false,braking=false;
  for(let i=0;i<1400 && s.goAround;i++){
    legs.add(s.goAround.leg);
    flaps.add(f.flap);
    const signal=approachSignal(s);
    if(signal){
      assert.equal(signal.runway,"27R");
      assert.ok(s.goAround.onFinal);
      if(signal.glide!==undefined && s.height<200)capture=true;
    }
    if(f.aligning && f.flareActive)aligned=true;
    if(s.controls.reversers===1)reverse=true;
    if(f.vacate.active && s.brakes.decel>0)braking=true;
    s.step(.5,1,1);
    assert.equal(f.failed,"");
    assert.ok(Math.abs(s.bank)<.52 && !f.lowSpeed);
  }
  assert.deepEqual([...legs],["climb","ridge","coast","turn","final","flare","land"]);
  assert.deepEqual([...flaps],[4,3,2,1,0]);
  assert.ok(capture && aligned && reverse && braking);
  assert.ok(f.touchdown && f.touchdown>100 && f.touchdown<330);
  assert.equal(s.phase,"exit");
  assert.equal(s.exitName,"E2");
  assert.ok(Math.abs(s.v)<1 && !s.goAround && !s.manual);
  s.step(65,1,1);
  assert.equal(s.phase,"clearRunway");
  s.command();s.step(180,1,1);
  assert.equal(s.phase,"parked");
});

test("A380 can go around again from a guided arrival without starting over",()=>{
  const s=new Circuit();
  s.loadFuel(180000);
  for(const wait of [9,82,42,180,55]){s.command();s.step(wait);}
  s.command();
  for(let i=0;i<600 && !s.canGoAround;i++)s.step(1);
  assert.equal(s.phase,"final");
  assert.ok(s.beginGoAround());
  const first=s.elapsed,f=s.manual!;
  s.step(360);
  assert.ok(!s.canGoAround && s.height>0);
  for(let i=0;i<260 && !s.canGoAround;i++)s.step(1);
  assert.ok(s.elapsed>first+400 && s.goAround?.onFinal);
  const next=pose(s);
  assert.ok(s.beginGoAround());
  assert.deepEqual(pose(s),next);
  assert.equal(s.manual,f);
  s.step(25);
  assert.ok(!s.gear && s.climbRate>4 && !f.failed);
  s.practice(true);
  assert.ok(!s.goAround && s.canGoAround && s.pilot!==f);
});
