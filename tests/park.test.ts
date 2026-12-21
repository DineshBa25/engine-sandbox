import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { streetNetwork } from "../src/city/streets";
import { districts } from "../src/city/districts";
import { scenery } from "../src/city/scenery";
import { sidewalks } from "../src/city/sidewalks";
import { home,paws } from "../src/city/plan";
import { taxiStands } from "../src/city/taxi/stands";
import { ranks } from "../src/city/taxi/routes";
import { streetSession,curbside,walkingCamera } from "../src/city/walk";
import { atGate,baseline,gate,play,retrieve,landing,first,last,bullseye,ringRadius,startFetch,validToss,type Toss } from "../src/city/park/fetch";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush}),handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{window:handlers,document:{createElement:()=>({getContext:()=>brush})}});
const city=scenery(new T.Group());
streetNetwork(city);
districts(city);
taxiStands(city);
const life=sidewalks(city);
const driver={...home.truck,...paws};
const origin=curbside(driver,city.solids.blocked)!;
const rank=ranks.find(r=>r.name===paws.name)!;

test("the curb and taxi stand lead to the park gate and coffee van",()=>{
  assert.ok(atGate(origin));
  const here={...driver,...origin,heading:Math.PI/2};
  assert.equal(life.update(here,2,driver,true)?.action,"Play fetch");
  assert.equal(life.update({...here,...rank.curb},1,driver,true)?.action,"Order coffee");
  for(let z=here.z;z>=baseline.z;z-=.2) assert.ok(!city.solids.blocked(here.x,z,0,.29));
  assert.ok(city.solids.blocked(gate.x,gate.z,3,.01));
  for(const dx of [-17.37,17.37]) {
    const p={...here,x:gate.x+dx,z:gate.z-4.7};
    assert.equal(life.update(p,5,driver,true)?.action,"Listen in");
  }
});

test("all playable ranges land on turf without clipping poles or moving the ball during pickup",()=>{
  for(let ring=0;ring<3;ring++) for(let range=first;range<=last;range+=.5) {
    const target=landing(ring,range);
    const toss={ring,range,time:3};
    assert.ok(validToss(toss));
    let caught=false;
    let previous=retrieve(toss,3);
    for(let i=1;i<=900;i++) {
      const d=retrieve(toss,3+i*.01);
      assert.ok(!city.solids.blocked(d.x,d.z,0,.33));
      if(d.phase==="Ready") break;
      assert.ok(d.ball && d.ball.height>=.218-1e-6);
      if(previous.ball) {
        const travelled=Math.hypot(previous.ball.x-d.ball.x,previous.ball.z-d.ball.z,previous.ball.height-d.ball.height);
        assert.ok(travelled<(d.phase==="Chasing" ? .205:.087)); // 20.5 m/s throw, 8.7 m/s retrieve
      }
      if(d.phase==="Caught" && !caught) {
        assert.ok(Math.hypot(d.ball.x-target.x,d.ball.z-target.z)<.001);
        caught=true;
      }
      previous=d;
    }
    assert.ok(caught);
    assert.equal(retrieve(toss,12).phase,"Ready");
  }
  assert.ok(!validToss({time:0,range:Infinity,ring:1}));
  assert.ok(!validToss({time:0,range:11,ring:3}));
});

test("a throw scores once, the dog returns before the next throw, and rings rotate",()=>{
  const v=startFetch(driver,0);
  for(let i=0;i<5;i++) {
    const ring=i%3;
    assert.equal(v.ring,ring);
    const aiming=bullseye(ring)+(i%2 ? ringRadius+.2:0);
    const t=v.start+(aiming-first)*2.25/(last-first);
    assert.ok(play(v,t,true));
    assert.equal(play(v,t+.6,true),undefined);
    assert.equal(v.throws,i+1);
    assert.equal(v.hits,Math.floor(i/2)+1);
    play(v,t+10,false);
  }
});

test("agility runners clear both the rail and slalom on a full circuit",()=>{
  for(let i=0;i<=210;i++) {
    life.update({...driver,...origin},i/15,driver,true);
    const runners=life.dogs.slice(-2);
    assert.equal(runners.length,2);
    for(const d of runners) assert.ok(!city.solids.blocked(d.x,d.z,(d as {height:number}).height+.167,.192));
  }
});

test("playing and leaving fetch restores the exact walking pose, lens and car",()=>{
  const session=streetSession(),camera=new T.PerspectiveCamera();
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement);
  const throws:Toss[]=[];
  const sim={seconds:0,blocked:city.solids.blocked,cafes:city.storefronts,throwBall:(t:Toss)=>throws.push(t),
    ding(){}} as unknown as ReturnType<typeof createCity>;
  const car={...driver};
  assert.ok(walk.enter(sim,car));
  const start={...session.pose!};
  const update=()=>{
    session.encounter=life.update(session.pose!,sim.seconds,car,true);
    session.action=true;
    walk.update(sim,car,.04);
  };
  update();
  assert.ok(session.fetch);
  assert.equal(session.rank,undefined);
  assert.equal(session.pose!.z,baseline.z);
  update();update();
  assert.equal(throws.length,1);
  session.fetch.leave=true;
  update();
  assert.equal(session.fetch,undefined);
  assert.equal(camera.fov,72);
  assert.deepEqual(session.pose,start);
  assert.deepEqual(car,driver);
  walk.dispose();
});

test("coffee is collected only at its original window and the sleeve and drink follow the order",()=>{
  let served=0;
  const session=streetSession(),camera=new T.PerspectiveCamera(72,1);
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement);
  const world={seconds:0,blocked:city.solids.blocked,cafes:city.storefronts,serve(){served++;}} as unknown as ReturnType<typeof createCity>;
  walk.enter(world,driver);
  const visit=(x:number,z:number)=>{
    Object.assign(session.pose!,{x,z,heading:Math.PI/2});
    session.encounter=life.update(session.pose!,3,driver,true);
    walk.update(world,driver,.016);
  };
  session.action=true;
  visit(rank.curb.x,rank.curb.z);
  assert.match(session.reply!,/oat milk/);
  assert.equal(session.pending?.drink,"park");
  session.pending!.ready=0;
  visit(-389,-432);
  assert.equal(session.encounter?.cafe,"house");
  assert.equal(served,0);
  visit(rank.curb.x,rank.curb.z);
  assert.equal(served,1);
  assert.ok(session.carrying && !session.brewing);
  assert.equal(session.shop,"Dog Days Coffee");
  walk.exit();
  assert.ok(session.carrying);
  assert.equal(session.drink,"park");
  assert.equal(session.shop,"Dog Days Coffee");
  assert.ok(walk.enter(world,driver));
  session.action=true;
  visit(-389,-432);
  assert.match(session.reply!,/oats/);
  assert.equal(session.carrying,false);
  walk.dispose();
});
