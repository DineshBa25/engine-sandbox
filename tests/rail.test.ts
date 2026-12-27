import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { entry, line, leg, stops, nextBoarding, railStops, speed, hitsTrain, passage } from "../src/city/rail/line";
import { viaduct } from "../src/city/rail/viaduct";
import { riverTrain } from "../src/city/rail/train";
import { commuters } from "../src/city/rail/riders";
import { railSpeaker, regular } from "../src/city/rail/talk";
import { walkingCamera, streetSession } from "../src/city/walk";
import { scenery } from "../src/city/scenery";
import { districts } from "../src/city/districts";
import { streetNetwork } from "../src/city/streets";
import { sidewalks } from "../src/city/sidewalks";
import { home } from "../src/city/plan";
import { curbHeight } from "../src/city/paving";
import { directions } from "../src/city/navigation";
import { carriesUmbrella } from "../src/city/weather/umbrellas";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})},window:handlers});
const city=scenery(new T.Group());
streetNetwork(city);
districts(city);
viaduct(city);
const shuttle=riverTrain(city);
const life=sidewalks(city);
const blocked=city.solids.blocked;

test("the electric shuttle reverses without teleporting and only opens fully when safe to board",()=>{
  for(let i=0;i<2*leg*40;i++) {
    const time=i/40,t=passage(time),next=passage(time+.0001);
    assert.ok(Math.abs((next.x-t.x)*10000-t.v*t.dir)<.001);
    assert.ok(t.v<=speed);
    shuttle.update(t);
    assert.equal(shuttle.train.position.x,t.x);
    assert.equal(shuttle.doors[0].position.x,-shuttle.doors[1].position.x);
    if(t.open) assert.equal(t.x,t.from.x);
    if(t.v) assert.equal(t.open,0);
    for(const s of stops) {
      const boarding=nextBoarding(s,time);
      assert.ok(boarding>=time && boarding<time+2*leg);
      const actual=passage(boarding);
      assert.ok(actual.open>.99999 && actual.x===s.x && actual.v===0);
    }
    assert.ok(hitsTrain(t.x+16,t.z,line.deck,1,t));
    assert.ok(!hitsTrain(t.x,t.z,0,1,t));
    assert.ok(!hitsTrain(t.x,t.z,16,1,t));
  }
});

test("guideway leaves both roads, intersections, parking and the bridge clear",()=>{
  for(let x=-1074;x<-399;x+=.5) {
    assert.ok(blocked(x,line.z,line.rail-.3,.05));
    for(const side of [-1,1]) assert.ok(!blocked(x,line.z+side*3.55,0,1.2));
    assert.ok(!blocked(x,line.z,line.deck+.15,1.57));
  }
  for(const x of [-1000,-890,-780,-630,-490]) {
    for(const sign of [-1,1]) assert.ok(!blocked(x+sign*3.55,line.z,0,1.2));
  }
  for(const s of stops) {
    assert.ok(blocked(s.x,s.z,0,.2));
    for(const dz of [1.12,2.13]) for(let dx=-15;dx<=15;dx++) {
      assert.ok(!blocked(s.x+dx,line.z-8-dz,0,.27));
    }
  }
  for(const target of railStops) {
    const gps=directions(target.name);
    gps.update(home.truck);
    assert.ok(gps.state.metres>0);
    gps.update(target);
    assert.equal(gps.state.instruction,"Arrived");
  }
});

test("commuters exchange through open doors, not solid sides, and stay dry on the train",()=>{
  let crossing=0;
  for(let i=0;i<leg*20;i++) {
    const time=i*.05,t=passage(time);
    commuters({...home.truck,...t,height:line.deck},time,p=>{
      assert.equal(p.height,line.deck);
      assert.ok(!carriesUmbrella(p,1));
      if(Math.abs(p.z-line.z+1.544)>.27) return;
      crossing++;
      assert.equal(t.open,1);
      assert.ok(Math.abs(p.x-t.x-11.17*Math.round((p.x-t.x)/11.17))<.56);
    });
  }
  assert.ok(crossing>20);
});

test("walk from the curb, wait, ride, switch seats, alight, return or take the street lift",()=>{
  for(const [i,destination] of railStops.entries()) {
    const driver={...home.truck,...destination};
    const sim={seconds:leg*i+15,cafes:city.storefronts.filter(s=>!s.kind),paving:city.pavingTops.height,blocked,ding(){}} as unknown as ReturnType<typeof createCity>;
    const street=streetSession(),camera=new T.PerspectiveCamera();
    const walk=walkingCamera(street,camera,handlers as HTMLCanvasElement,"integra");
    assert.ok(walk.enter(sim,driver));
    const p=street.pose!;
    const step=(time:number)=>{
      Object.assign(sim,{seconds:leg*(i+2)+time});
      street.encounter=life.update(p,sim.seconds,driver,true);
      walk.update(sim,driver,.05);
    };
    assert.equal(entry(p),stops[i]);
    step(-10);
    assert.equal(p.height,curbHeight);
    step(-9.5);
    assert.equal(street.encounter?.rail,true);
    street.carrying=true;
    street.drink="cortado";
    street.action=true;
    step(-9);
    step(-5);
    const t=street.transit!;
    assert.equal(t.phase,"platform");
    assert.equal(t.countdown,7);
    assert.equal(p.height,line.deck);
    step(2);
    assert.equal(t.phase,"riding");
    step(24);
    assert.equal(p.x,passage(sim.seconds).x+15.93*t.direction);
    for(let k=1;k<=3;k++) {
      street.changeSeat=true;
      step(24+k);
      assert.equal(t.view,k%3);
      if(k===2) {
        street.action=true;
        step(26.2);
        assert.match(t.reply!,/Maple cortado/);
        const talking:number[]=[];
        commuters(p,sim.seconds,r=>{if(r.speaking) talking.push(r.id);},railSpeaker(t));
        assert.deepEqual(talking,[regular(t).id]);
      }
    }
    step(32);
    assert.equal(railSpeaker(t),undefined);
    step(leg+.8);
    assert.equal(t.phase,"riding");
    step(leg+2);
    assert.equal(t.phase,"arrived");
    assert.equal(t.station,stops[1-i]);
    if(i===0) {
      street.changeSeat=true;
      step(leg+3);
      assert.equal(t.phase,"riding");
      step(2*leg+3);
      assert.equal(t.phase,"arrived");
      assert.equal(t.station,stops[0]);
    }
    street.action=true;
    step((2-i)*leg+4);
    step((2-i)*leg+8);
    assert.equal(street.transit,undefined);
    assert.ok(street.carrying && street.drink==="cortado");
    assert.equal(entry(p),stops[0]);
    assert.equal(p.height,curbHeight);
    assert.ok(!blocked(p.x,p.z,0,.29));
    walk.dispose();
  }
});
