import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { streetSession, walkingCamera } from "../src/city/walk";
import { home } from "../src/city/plan";
import { cityTraffic, locate, touchesCar } from "../src/city/mobility";
import { signalColor, turnSign } from "../src/city/junctions";
import { cycleParking, choice, steer, bicycle, wheelbase } from "../src/city/cycling/dispatch";
import { exchange, firstJob, leave, navigate, recipient, stops, stopGap } from "../src/city/cycling/orders";
import { districts } from "../src/city/districts";
import { streetNetwork } from "../src/city/streets";
import { identity } from "../src/city/retail/identity";
import { market } from "../src/city/market";
import { bays } from "../src/city/taxi/routes";
import { trafficBody, isTaxi } from "../src/city/fleet/specs";
import { scenery } from "../src/city/scenery";
import { crowd } from "../src/city/people";
import { weatherFront } from "../src/city/weather/conditions";
import { reflections } from "../src/city/weather/reflections";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})},window:handlers});

test("cyclists share real stop lines, green phases, queues and movement with the flight view",()=>{
  const f=cityTraffic([],true),remote=cityTraffic([],true);
  assert.ok(f.riders.length>100);
  const lead=f.riders[0];
  lead.bike.sprint=true;
  let turns=0,redStops=0;
  for(let i=1;i<=540;i++) {
    const t=i*.05;
    const from=f.riders.map(r=>({admitted:r.admitted,metres:r.odometer,x:r.x,z:r.z}));
    f.step(.05,t,cycleParking);
    for(const [index,r] of f.riders.entries()) {
      const old=from[index];
      assert.ok(!isTaxi(r));
      assert.equal(trafficBody(r),bicycle);
      assert.ok(Math.abs(r.odometer-old.metres-r.speed*.05)<.00001);
      assert.ok(Math.hypot(old.x-r.x,old.z-r.z)<=r.speed*.05+.00001);
      if(r.lane.to.signal) {
        const color=signalColor(r.lane.to,!!r.lane.dx,t);
        if(!old.admitted && r.admitted) {
          assert.equal(color,"green");
          assert.ok(!f.pedestrians.held.has(r.lane.to.index));
          turns++;
        }
        if(!r.admitted && !r.speed && color==="red") redStops++;
      }
      if(i%20) continue;
      for(const c of f.cars) {
        if(c===r || Math.abs(c.x-r.x)>6 || Math.abs(c.z-r.z)>6) continue;
        for(const sign of [-1,0,1]) {
          const d=sign*wheelbase/2;
          assert.ok(!touchesCar(c,r.x+d*Math.cos(r.heading),r.z+d*Math.sin(r.heading),.34));
        }
      }
    }
  }
  assert.ok(turns && redStops);
  assert.ok(remote.restore(f.snapshot()));
  for(const [i,r] of remote.riders.entries()) {
    const b=f.riders[i];
    assert.equal(r.lane,b.lane);
    assert.equal(r.next,b.next);
    assert.ok(Math.hypot(r.x-b.x,r.z-b.z)<.0001);
    assert.equal(!!r.bike.sprint,!!b.bike.sprint);
  }
  const bad=f.snapshot();
  bad[lead.id*6+5]=8;
  assert.equal(remote.restore(bad),false);
});

test("a courier ride inherits a live bike, turns before commitment, changes view and releases the bike",()=>{
  const taxis=cityTraffic([],true);
  let bells=0;
  const city={taxis,bell:()=>bells++,blocked:()=>false,cafes:[home.truck]} as unknown as ReturnType<typeof createCity>;
  const street=streetSession(),camera=new T.PerspectiveCamera();
  const walk=walkingCamera(street,camera,handlers as HTMLCanvasElement);
  const driver={...home.truck,...cycleParking};
  assert.ok(walk.enter(city,driver));
  street.joinRide=true;
  walk.update(city,driver,.05);
  const b=street.cycle!.rider;
  assert.equal(b,taxis.riders[0]);
  for(const dir of [-1,1,0]) {
    assert.ok(choice(b,dir));
    steer(b,dir);
    assert.equal(turnSign(b.lane,b.next),dir);
  }
  street.action=street.changeSeat=b.bike.sprint=true;
  const pos=camera.position.clone();
  walk.update(city,driver,.05);
  assert.equal(bells,1);
  assert.ok(street.cycle!.bars && pos.distanceTo(camera.position)>1);
  b.admitted=true;
  steer(b,1);
  assert.equal(turnSign(b.lane,b.next),0);
  walk.dispose();
  assert.ok(!street.cycle && !b.bike.chosen && !b.bike.sprint);
});

test("spoked bicycle wheels have a full wheelbase, with no duplicate rider at the bars",()=>{
  const city=scenery(new T.Group()),actors=crowd(city),b=cityTraffic([],true).riders[0];
  const tires=city.world.getObjectByName("700C tires") as T.InstancedMesh;
  const faces=city.world.getObjectByName("Faces") as T.InstancedMesh;
  function draw(bars:boolean) {
    actors.begin();
    actors.cyclists([b],{...home.truck,...b},1,bars ? b:undefined);
    actors.finish();
  }
  draw(false);
  assert.equal(faces.count,1);
  assert.equal(tires.count,2);
  const a=new T.Matrix4(),c=new T.Matrix4();
  tires.getMatrixAt(0,a);tires.getMatrixAt(1,c);
  assert.ok(Math.abs(new T.Vector3().setFromMatrixPosition(a).distanceTo(
    new T.Vector3().setFromMatrixPosition(c))-wheelbase)<.0001);
  draw(true);
  assert.equal(faces.count,0);
  assert.equal(tires.count,2);
});

test("the two wet-road light sources stay on the leaning bicycle and brighten at the brake",()=>{
  const city=scenery(new T.Group(),{value:1},weatherFront("Rain"));
  const actors=crowd(city),wet=reflections(city),b=cityTraffic([],true).riders[0];
  const lamps=city.world.getObjectByName("Bicycle lights") as T.InstancedMesh;
  const glints=city.world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  const aim=glints.geometry.getAttribute("beam");
  b.distance=b.lane.length-2;
  b.speed=4;
  locate(b);
  const eye={...home.truck,x:b.x,z:b.z};
  actors.begin();
  actors.cyclists([b],eye,1);
  actors.finish();
  assert.equal(lamps.count,2);
  wet(eye,1,[b],eye);
  for(const i of [0,1]){
    const light=new T.Matrix4(),source=new T.Matrix4();
    lamps.getMatrixAt(1-i,light);
    glints.getMatrixAt(i,source);
    assert.ok(new T.Vector3().setFromMatrixPosition(light).distanceTo(new T.Vector3().setFromMatrixPosition(source))<.0001);
  }
  assert.ok(aim.getX(0)*aim.getX(1)+aim.getY(0)*aim.getY(1)<-.95);
  const tail=aim.getW(0),front=aim.getW(1);
  b.braking=true;
  wet(eye,2,[b],eye);
  assert.ok(aim.getW(0)>tail*2);
  assert.equal(aim.getW(1),front);
});

test("a detour reroutes the courier, each delivery pulls off the road at the correct storefront",()=>{
  const city=scenery(new T.Group());
  streetNetwork(city);districts(city);market(city);
  const f=cityTraffic(city.parking,true),plane=cityTraffic(city.parking,true);
  const r=f.riders[0],job=firstJob();
  navigate(job,r);
  const initial=job.remaining;
  steer(r,1);
  navigate(job,r);
  assert.equal(job.route[1],r.next);
  assert.ok(job.remaining>initial);
  for(const [index,stop] of stops.entries()) {
    const {lane,x,z,distance}=stop;
    const shop=city.storefronts.find(s=>s.x===x && s.z===lane.from.z+16*lane.dx)!;
    assert.equal(identity(shop).name,stop.name);
    assert.equal(job.index,index);
    assert.equal(job.route.at(-1),lane);
    for(const [i,l] of job.route.slice(1).entries()) assert.equal(l.from,job.route[i].to);
    Object.assign(r,{lane,distance:18,speed:0,next:lane.to.exits.find(e=>e.to!==lane.from)!});
    r.bike.chosen=false;
    navigate(job,r);
    const drop=r.bike.drop!;
    assert.equal(drop.index,index);
    assert.equal(stopGap(drop,r,.05),distance-18);
    for(let i=-12;i<=12;i+=.5) {
      r.distance=distance+i;
      locate(r);
      assert.ok(!city.solids.blocked(r.x,r.z,0,.52));
      assert.ok([...bays,...city.parking].every(p=>Math.hypot(p.x-r.x,p.z-r.z)>3.9));
    }
    r.distance=distance;locate(r);
    assert.equal(stopGap(drop,r,.05),0);
    assert.ok(!city.solids.blocked(x,z,0,.36));
    assert.ok(Math.abs(z-r.z)<1.18);
    drop.elapsed=exchange+.75;
    navigate(job,r);
    assert.equal(job.reply,stop.reply);
    assert.ok(plane.restore(f.snapshot()));
    const other=plane.riders[0];
    assert.equal(other.bike.drop!.elapsed,drop.elapsed);
    assert.ok(Math.abs(other.z-r.z)<.001);
    const parcels:boolean[]=[];
    recipient(other,p=>parcels.push(!!p.parcel));
    assert.deepEqual(parcels,[true]);
    drop.elapsed=leave;
    navigate(job,r);
    assert.equal(stopGap(drop,r,.05),Infinity);
    r.distance+=25;locate(r);
    assert.ok(!r.bike.drop);
  }
  assert.ok(job.done);
});
