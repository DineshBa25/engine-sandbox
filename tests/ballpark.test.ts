import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { atStadium, choose, coffee, gate, interval, match, pitch, play, type Choice, type Lane } from "../src/city/ballpark/shootout";
import { matchday } from "../src/city/ballpark/matchday";
import { buildStadium } from "../src/city/ballpark/grounds";
import { concourse } from "../src/city/ballpark/concourse";
import { scenery } from "../src/city/scenery";
import { sidewalks } from "../src/city/sidewalks";
import { destinations, home } from "../src/city/plan";
import { ranks } from "../src/city/taxi/routes";
import { taxiStands } from "../src/city/taxi/stands";
import { curbside, walkingCamera, streetSession } from "../src/city/walk";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
let paintings=0;
Object.assign(globalThis,{document:{createElement:()=>{paintings++;return {getContext:()=>brush};}}});
const driver={...home.truck,...destinations[3]};
const city=scenery(new T.Group());
const stadium=buildStadium(city);
const layers:number[]=[];
for(;;) {
  const before=paintings;
  const step=stadium.next();
  layers.push(paintings-before);
  if(step.done)break;
}
taxiStands(city);
const life=sidewalks(city);
city.finish();

test("the stadium paints one surface per step and reuses four designs across both stands",()=>{
  assert.equal(layers.reduce((a,b)=>a+b,0),8);
  assert.equal(Math.max(...layers),1);
  const boards=city.world.children.filter((m):m is T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>=>
    m instanceof T.Mesh && m.geometry instanceof T.PlaneGeometry && m.geometry.parameters.width===11.2);
  assert.equal(boards.length,18);
  assert.equal(new Set(boards.map(b=>b.material.map)).size,4);
  for(const [i,board] of boards.entries()) {
    const sign=boards[(i%9)%4],side=i<9 ? -1:1;
    assert.equal(board.material,sign.material);
    assert.equal(board.geometry,sign.geometry);
    assert.notEqual(board,boards[(i+9)%18]);
    assert.equal(board.rotation.y,side===1 ? Math.PI:0);
    assert.equal(board.position.x,pitch.x+(i%9-4)*12.6);
    assert.equal(board.position.z,pitch.z+side*25-side*.165);
    assert.equal(board.material.map!.image.width,1024);
    assert.equal(board.material.map!.image.height,112);
  }
});

test("the Ballpark driver, taxi rider and coffee line reach the same public concourse",()=>{
  const foot=curbside(driver,city.solids.blocked)!;
  const rank=ranks.find(p=>p.name==="Ballpark")!;
  for(const at of [foot,rank.curb,gate]) {
    assert.ok(atStadium(at));
    assert.ok(!city.solids.blocked(at.x,at.z,0,.29));
    assert.equal(life.update({...driver,...at},1,driver,true,{match:match(1)})?.action,"Join match");
  }
  const stop={...driver,x:coffee.x,z:coffee.z+2.66};
  assert.ok(!city.solids.blocked(stop.x,stop.z,0,.29));
  assert.equal(life.update(stop,4,driver,true,{match:match(4)})?.action,"Order coffee");
  for(let t=0;t<75;t+=.25) {
    const people:{x:number;z:number}[]=[];
    concourse(stop,t,match(t),p=>{
      if(p.walking) {
        assert.ok(!city.solids.blocked(p.x,p.z,0,.33));
        assert.ok(!atStadium(p));
        for(const q of people) assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>.6);
        people.push(p);
      }
    },()=>{});
    assert.equal(people.length,18);
  }
});

test("five kicks and five saves follow user directions, score once, and roll into the next match",()=>{
  let book:Choice[]=[];
  for(let i=0;i<10;i++) {
    const now=i*interval;
    const ai=match(now,book);
    assert.equal(ai.index,i);
    const winning=(ai.home ? (ai.dive===1 ? -1:1):ai.target) as Lane;
    book=choose(book,now,0);
    book=choose(book,now+3.9,winning);
    assert.equal(book.length,i+1);
    assert.equal(match(now+4,book).queued,winning);
    const inFlight=match(now+4.74,book);
    assert.equal(inFlight.claimed,true);
    assert.deepEqual(inFlight.score,[Math.ceil(i/2),0]);
    const final=match(now+4.95,book);
    assert.equal(final.result,true);
    assert.equal(final.goal,ai.home);
    assert.deepEqual(final.score,[Math.floor(i/2)+1,0]);
    assert.deepEqual(match(now+7.5,book).score,final.score);
    if(i===9) assert.equal(final.status,"Alder win!");
  }
  const queued=choose(book,10*interval-.02,-1);
  assert.equal(match(10*interval-.01,queued).score[0],5);
  const fresh=match(10*interval,queued);
  assert.equal(fresh.index,0);
  assert.equal(fresh.target,-1);
  assert.deepEqual(fresh.score,[0,0]);
  assert.equal(choose(queued,10*interval+.01,1).length,1);
});

test("the ball starts at the spot, never sinks below grass, and only goals pass the line",()=>{
  let goals=0;
  for(let i=0;i<42;i++) {
    const t=i*interval;
    const start=play(match(t)).ball;
    assert.equal(start.x,pitch.spot);
    assert.equal(Math.abs(start.z),0);
    let previous=start;
    for(let n=1;n<750;n++) {
      const m=match(t+n/100),b=play(m).ball;
      assert.ok(b.y>=pitch.y+.11 && b.y<pitch.y+2.34);
      assert.ok(Math.abs(b.z)<3.5);
      assert.ok(b.x<pitch.half+1.52);
      assert.ok(Math.hypot(b.x-previous.x,b.y-previous.y,b.z-previous.z)<.21);
      if(!m.goal || !m.result) assert.ok(b.x<pitch.half);
      previous=b;
    }
    if(previous.x>pitch.half) goals++;
  }
  assert.ok(goals>0 && goals<42);
});

test("driving and flight draw the same player-selected ball and scores at any point in a shot",()=>{
  const car=new T.Group(),plane=new T.Group();
  const a=matchday(car),b=matchday(plane);
  a.shoot(0,-1);
  a.shoot(5,1);
  for(const time of [1,4.4,4.95,6,10,12.01,13]) {
    const ground=a.update(driver,time)!;
    const remote=b.update({...driver,height:140},time,structuredClone(a.decisions))!;
    assert.deepEqual(ground,remote);
    const {x,y,z}=play(ground).ball;
    for(const group of [car,plane]) {
      const at=group.getObjectByName("Match ball")!.getWorldPosition(new T.Vector3());
      assert.ok(at.distanceTo(new T.Vector3(x+pitch.x,y,z+pitch.z))<1e-6);
      group.traverse(o=>{
        if(o instanceof T.InstancedMesh) assert.ok(o.count<=o.instanceMatrix.count);
      });
    }
  }
  assert.equal(a.update(home.truck,18),undefined);
  assert.equal(car.getObjectByName("Alder FC")!.visible,false);
});

test("entering, shooting, changing cameras and exiting never move the parked car",()=>{
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:handlers});
  const stadium=matchday(city.world);
  const world={seconds:0,cafes:[{...coffee,side:1}],blocked:city.solids.blocked,stadium};
  const session=streetSession(),camera=new T.PerspectiveCamera(34,16/9);
  const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement);
  const simulation=world as ReturnType<typeof createCity>;
  const car={...driver};
  assert.ok(walk.enter(simulation,car));
  const curb={...session.pose!};
  const update=(seconds:number)=>{
    world.seconds=seconds;
    const p=session.pose!;
    const m=stadium.update(p,seconds);
    session.encounter=life.update(p,seconds,driver,true,{match:m});
    walk.update(simulation,car,.016);
  };
  session.action=true;
  update(1);
  assert.ok(session.match?.stands);
  session.match.choice=1;
  update(2);
  assert.equal(session.match.state.queued,1);
  for(const aspect of [16/9,390/790]) {
    camera.aspect=aspect;
    for(let i=0;i<2;i++) {
      session.changeSeat=true;
      update(4.5);
      const toGoal=new T.Vector3(pitch.x+pitch.half-session.pose!.x,1-session.pose!.height,pitch.z-session.pose!.z);
      assert.ok(camera.getWorldDirection(new T.Vector3()).dot(toGoal.normalize())>.94);
    }
  }
  session.action=true;
  update(5);
  assert.equal(session.match,undefined);
  assert.deepEqual(session.pose,curb);
  assert.equal(camera.fov,72);
  assert.deepEqual(car,driver);
  session.action=true;
  update(7);
  walk.dispose();
  assert.equal(session.pose,undefined);
  assert.equal(session.match,undefined);
});
