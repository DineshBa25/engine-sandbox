import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { junctions, crossings, signalColor, signalCycle, walkTime, lanes, usesBay,
  tangent, turnLead, turnRadius, turnSign } from "../src/city/junctions";
import { cityTraffic, locate, touchesCar, turnCurvature, turnSignal } from "../src/city/mobility";
import {outside} from "../src/city/travelLanes";
import { home, inWater, travelWidth } from "../src/city/plan";
import { fleet } from "../src/city/fleet";
import { observe } from "../src/components/powertrain/integra/assistance";
import { cityView } from "../src/city/visibility";
import { fleetModels, modelFor, type Model } from "../src/city/fleet/catalog";
import { bodies, streetBodies, roadModel, trafficBody } from "../src/city/fleet/specs";
import { driverAnchor } from "../src/city/fleet/interiors";
import { ranks } from "../src/city/taxi/routes";
import { scenery } from "../src/city/scenery";
import { streetNetwork } from "../src/city/streets";
import { districts } from "../src/city/districts";
import { sidewalks, pedestrianRoute } from "../src/city/sidewalks";
import { curbside } from "../src/city/walk";

test("every traffic lane connects in both directions and has a valid continuation",()=>{
  assert.ok(junctions.length>350);
  for (const lane of lanes) {
    assert.ok(lane.to.exits.some(e=>e.to===lane.from));
    assert.ok(lane.to.exits.some(e=>e.to!==lane.from));
    for(let d=0;d<lane.length;d+=5)
      assert.ok(!inWater(lane.from.x+lane.dx*d,lane.from.z+lane.dz*d,4));
  }
});

test("both directions of the intersection are red for the entire pedestrian interval",()=>{
  assert.ok(crossings.length>50);
  for (const node of crossings) {
    const phases=new Set();
    for (let i=0;i<2*signalCycle;i++) {
      const x=signalColor(node,true,i/2),z=signalColor(node,false,i/2);
      assert.ok(x==="red" || z==="red");
      if (walkTime(node,i/2)>=0) assert.equal(x+z,"redred");
      phases.add(x+z);
    }
    assert.equal(phases.size,5);
  }
});

test("drivers turn continuously, maintain space, queue at red lights and brake for the player",()=>{
  const flow=cityTraffic();
  assert.ok(flow.cars.length>1700);
  const before=flow.cars.map(c=>({...c}));
  let stopped=0,turned=0,parallel=0;
  for (let i=0;i<640;i++) {
    const t=i*.1;
    flow.step(.1,t,home.truck);
    const buckets=new Map<number,typeof flow.cars>();
    for (const car of flow.cars) {
      const last=before[car.id];
      const delta=Math.hypot(car.x-last.x,car.z-last.z);
      assert.ok(Math.abs(delta-car.speed*.1)<.003);
      if (last.lane!==car.lane && Math.abs(car.lane.dx)!==Math.abs(last.lane.dx)) turned++;
      if (!last.admitted && car.admitted && car.lane.to.signal)
        assert.equal(signalColor(car.lane.to,!!car.lane.dx,t),"green");
      if (!car.admitted && car.speed===0 && car.lane.to.signal) stopped++;
      assert.equal(touchesCar(car,home.truck.x,home.truck.z,2.4),false);
      Object.assign(last,car);
      if (i%10) continue;
      const key=Math.floor(car.x/7)*2000+Math.floor(car.z/7);
      for (const offset of [-2001,-2000,-1999,-1,0,1,1999,2000,2001])
        for (const other of buckets.get(key+offset)??[]) {
          const dx=car.x-other.x,dz=car.z-other.z;
          // Compare actual vehicle footprints on both sets of body axes,
          // including adjacent queues during a turn or a lane change.
          if(Math.hypot(dx,dz)>7) continue;
          const a=trafficBody(car),b=trafficBody(other);
          const c=Math.abs(Math.cos(car.heading-other.heading));
          const s=Math.abs(Math.sin(car.heading-other.heading));
          function clear(h:number,l:typeof a,r:typeof b) {
            const x=Math.cos(h),z=Math.sin(h);
            return Math.abs(dx*x+dz*z)>(l.length+r.length*c+r.width*s)/2 ||
              Math.abs(dx*z-dz*x)>(l.width+r.width*c+r.length*s)/2;
          }
          assert.ok(clear(car.heading,a,b) || clear(other.heading,b,a),[t,car.id,other.id].join(","));
          if(car.lane!==other.lane)continue;
          if(car.lane.outer && outside(car)!==outside(other)){
            // Parallel traffic shares a route edge. It can draw level
            // with a car in the next lane, leaving a full lane width.
            const separation=Math.abs(dx*car.lane.dz-dz*car.lane.dx);
            if(Math.hypot(dx,dz)<=4.95){
              assert.ok(separation>=travelWidth-.001,[t,car.id,other.id,separation].join(","));
              parallel++;
            }
          }else if(usesBay(car.lane,car.next)===usesBay(other.lane,other.next)){
            assert.ok(Math.hypot(dx,dz)>4.95,[t,car.id,other.id].join(","));
          }
        }
      if (!buckets.has(key)) buckets.set(key,[]);
      buckets.get(key)!.push(car);
    }
  }
  assert.ok(turned>500 && stopped>100 && parallel>0);
  assert.ok(flow.cars.filter(c=>c.speed>2).length>1000);
});

test("an approaching driver brakes for a stopped car, then resumes once the lane is clear",()=>{
  const flow=cityTraffic();
  const c=flow.cars.find(c=>c.distance>25 && c.distance<c.lane.length-65 &&
    !flow.cars.some(other=>other.lane===c.lane && other.distance>c.distance))!;
  const obstacle={x:c.x+c.lane.dx*28,z:c.z+c.lane.dz*28};
  for(let i=0;i<60;i++) flow.step(.1,i*.1,obstacle);
  assert.equal(c.speed,0);
  assert.ok(c.braking && c.blockedByPlayer);
  assert.ok(Math.hypot(c.x-obstacle.x,c.z-obstacle.z)>6);
  for(let i=60;i<80;i++) flow.step(.1,i*.1);
  assert.ok(c.speed>3);
});

test("a flight tab can rejoin live traffic mid-turn and continue without its peer",()=>{
  const drive=cityTraffic(),fly=cityTraffic();
  for(let i=0;i<110;i++) drive.step(.1,i*.1,home.truck);
  const pkt=drive.snapshot();
  assert.equal(fly.restore(pkt),true);
  assert.ok(drive.cars.some(c=>c.admitted && c.lane.dx!==c.next.dx));
  for (const c of drive.cars) {
    const remote=fly.cars[c.id];
    assert.ok(Math.hypot(remote.x-c.x,remote.z-c.z)<.001);
    assert.equal(remote.braking,c.braking);
  }
  pkt[0]=NaN;
  assert.equal(fly.restore(pkt),false);
  for(let i=0;i<25;i++) fly.step(.1,11+i*.1);
  assert.ok(fly.cars.every(c=>Number.isFinite(c.x+c.z)));
});

test("each fleet model keeps its scale, axle locations, lights and wheel pivots",()=>{
  const dimensions:Record<Model,number[]>={
    camry:[4.894,1.445,2.824],bronco:[4.81,1.878,2.949],mustang:[4.82,1.379,2.72],
    prius:[4.54,1.475,2.70],sienna:[5.174,1.77,3.061],miata:[3.915,1.202,2.31],
    pickup:[5.885,1.961,3.693],mini:[3.858,1.415,2.495],
    carrera:[4.499,1.296,2.45],runner:[4.859,1.956,2.789],
  };
  for(const name of Object.keys(fleetModels) as Model[]) {
    const root=fleetModels[name].make(), size=new T.Box3().setFromObject(root,true).getSize(new T.Vector3());
    const [length,height,wheelbase]=dimensions[name];
    const hubs=root.children.filter(m=>m.name==="wheel");
    const x=hubs.map(h=>h.position.x);
    assert.equal(hubs.length,4);
    assert.ok(Math.abs(Math.max(...x)-Math.min(...x)-wheelbase)<.005,name);
    assert.ok(Math.abs(size.x-length)<.015 && size.z>1.9 && size.z<(name==="pickup" ? 2.46:2.4),name);
    assert.ok(Math.abs(size.y-height)<.015,name);
    const surfaces=new Set<string>();
    root.traverse(part=>{if(part instanceof T.Mesh) surfaces.add(part.material.name);});
    for (const tag of ["paint","brake","signal"]) assert.ok(surfaces.has(tag),name+":"+tag);
  }
});

test("a crew cab needs more street space than a two-door hatchback",()=>{
  const flow=cityTraffic();
  for(const name of ["mini","pickup"] as const) {
    const matching=flow.cars.filter(c=>roadModel(c)===name);
    assert.ok(matching.length>100);
    const {length,width,height}=bodies[name];
    const car={...matching[0],heading:Math.PI/2,x:0,z:0};
    for(const side of [-1,1]) {
      assert.ok(touchesCar(car,0,side*length/2,.1));
      assert.ok(!touchesCar(car,0,side*(length/2+.11),.1));
      assert.ok(!touchesCar(car,side*(width/2+.11),0,.1));
    }
    assert.ok(!touchesCar(car,0,0,.1,height+.02));
    assert.equal(touchesCar(car,0,2.6,.1),name==="pickup");
  }
});

test("drivers see through the windshield, sit on a cushion and clear the wheel tubs",()=>{
  for(const name of Object.keys(fleetModels) as Model[]) {
    const root=fleetModels[name].make();
    root.updateMatrixWorld(true);
    root.traverse(o=>{if(o instanceof T.Mesh) o.material.side=T.DoubleSide;});
    const [x,y,z]=driverAnchor[name];
    const eye=new T.Vector3(x-.065,y+.669,z);
    const ray=new T.Raycaster();
    for(const direction of [new T.Vector3(-1,0,0),new T.Vector3(0,0,1)]) {
      ray.set(eye,direction);
      const hits=ray.intersectObject(root,true);
      if(name==="miata" && direction.z) assert.equal(hits.length,0);
      else {
        assert.ok(hits.length>0,name);
        assert.ok(hits.every(h=>(h.object as T.Mesh).material.transparent),name);
      }
    }
    ray.set(eye,new T.Vector3(0,-1,0));
    const seat=ray.intersectObject(root,true)[0];
    assert.ok(Math.abs(seat.point.y-y)<.04,name);
    const p=new T.Vector3();
    for(const hub of root.children.filter(o=>o.name==="wheel")) {
      const halfWidth=new T.Box3().setFromObject(hub,true).getSize(new T.Vector3()).z/2;
      root.getObjectByName("Cabin")?.traverse(o=>{
        if(!(o instanceof T.Mesh)) return;
        const vertices=o.geometry.attributes.position;
        for(let i=0;i<vertices.count;i++) {
          p.fromBufferAttribute(vertices,i).applyMatrix4(o.matrixWorld).sub(hub.position);
          assert.ok(Math.abs(p.z)>halfWidth+.01 || Math.hypot(p.x,p.y)>hub.position.y+.025,name);
        }
      });
    }
  }
});

test("traffic batches each model with one glazing pass and shared accessories",()=>{
  const world=new T.Group(),draw=fleet(world,ranks.map(r=>({...r,cab:true})));
  const flow=cityTraffic();
  const kinds=new Set(flow.cars.map(c=>modelFor(c.id,c.responder,c.id%19===16)));
  assert.deepEqual(kinds,new Set(Object.keys(fleetModels)));
  draw(flow.cars,home.truck,0);
  const batches=world.children as T.InstancedMesh[];
  assert.ok(batches.length<=(kinds.size+Object.keys(streetBodies).length)*10+4);
  assert.ok(batches.filter(m=>m.count>0).length>=17);
  draw([],home.truck,0);
  const waiting=batches.filter(m=>m.visible);
  assert.equal(waiting.length,13); // local cab, glass, driver, beacon, shadow and distant bays
  const counts=waiting.map(m=>m.count);
  const nearby={cars:[],people:[],dogs:[],parked:draw.parkedNear};
  const at={...home.truck,x:ranks[0].x-6,z:ranks[0].z};
  draw([],at,0);
  assert.ok(observe(at,nearby,true).close);
  const trip=flow.board(flow.options(ranks[0])[0]);
  draw([],at,0,trip);
  assert.ok(!observe(at,nearby,true).close);
  draw([trip.car],home.truck,0,trip);
  // The moving cab replaces the Market Street car, and its destination bay
  // is reserved. The other local cab at Market 45 is still parked.
  assert.equal(waiting.filter((m,i)=>m.count===counts[i]-1).length,2);
  assert.equal(waiting.filter((m,i)=>m.count===counts[i] && m.count===2).length,11);
  for(const mesh of batches) {
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  }
});

test("the parking alert sees occupied bays behind the camera on the current deck only",()=>{
  const world=new T.Group(),view=cityView(world);
  const camera=new T.PerspectiveCamera(60,1,.1,100);
  const driver={...home.truck,x:0,z:0,heading:0};
  const rear={x:6,z:0,heading:Math.PI,cab:true};
  const far={...rear,x:18};
  const draw=fleet(world,[rear,far],undefined,undefined,view);
  const near={cars:[],people:[],dogs:[],parked:draw.parkedNear};
  camera.rotation.y=Math.PI/2;
  view.prepare(camera);
  assert.ok(!view.sees(6,1,0,4));
  draw([],driver,0);
  assert.equal(draw.parkedNear.length,1);
  assert.deepEqual(observe(driver,near,true),{blind:0,cross:0,close:true});
  assert.deepEqual(observe(driver,near,false),{blind:0,cross:0,close:false});
  for(const floor of [-3.2,3.2]){
    const parked={...rear,floor};
    const deck={...driver,height:floor};
    draw([],driver,0,undefined,undefined,undefined,[parked],false);
    assert.ok(!observe(driver,near,true).close);
    draw([],deck,0,undefined,undefined,undefined,[parked],false);
    assert.ok(observe(deck,near,true).close);
    draw([],deck,0,undefined,undefined,undefined,[{...parked,lift:1.8}],false);
    assert.ok(!observe(deck,near,true).close);
    draw([],deck,0,undefined,undefined,undefined,[{...parked,outdoorDeck:{visible:false}}],false);
    assert.equal(draw.parkedNear.length,0);
  }
});

test("the final walking view selects traffic, parked cabs and raised cars without moving them",()=>{
  const world=new T.Group(),view=cityView(world);
  const camera=new T.PerspectiveCamera(60,1,.1,100);
  const eye={...home.truck,x:0,z:0,height:0};
  const car=cityTraffic().cars.find(c=>!c.bus && !c.bike && !c.responder)!;
  Object.assign(car,{x:0,z:-12,heading:0});
  const bay={x:0,z:14,heading:0,cab:true};
  const draw=fleet(world,[bay],undefined,undefined,view);
  const meshes=world.children as T.InstancedMesh[];
  const instances=()=>meshes.reduce((sum,m)=>sum+m.count,0);
  camera.position.y=1;
  view.defer();
  view.prepare(camera);
  draw([car],eye,0);
  const front=instances();
  assert.ok(front>0);
  view.defer();
  camera.rotation.y=Math.PI;
  view.prepare(camera);
  draw([car],eye,0);
  const rear=instances();
  assert.ok(rear>0);
  assert.ok(meshes.filter(m=>m.count).every(m=>m.instanceMatrix.array[14]>9));
  view.defer();
  view.prepare();
  draw([car],eye,0);
  assert.equal(instances(),front+rear);
  assert.deepEqual([car.x,car.z,car.heading,bay.z],[0,-12,0,14]);

  // The lift crosses the lower edge of the conservative culling volume.
  camera.rotation.y=0;
  camera.position.y=10;
  view.prepare(camera);
  const stall={...bay,z:-6,lift:1.8};
  assert.ok(!view.sees(0,1,stall.z,4));
  draw([],eye,0,undefined,undefined,undefined,[stall],false);
  assert.ok(instances()>0);
  draw([],eye,0,undefined,undefined,undefined,[{...stall,lift:0}],false);
  assert.equal(instances(),0);
});

test("distant cars keep their wheels and silhouette, near cars steer only the front hubs",()=>{
  const world=new T.Group(),draw=fleet(world,[]);
  const car=cityTraffic().cars.find(c=>!c.responder && c.lane.dx!==c.next.dx && c.lane.dz!==c.next.dz)!;
  // Check the hubs halfway around the curve. A fixed distance from the
  // junction can land on the straight approach to a delayed left turn.
  const {lane,next}=car,sign=turnSign(lane,next);
  const start=lane.length-tangent+turnLead(lane,next,sign,!!car.bus);
  car.distance=start+turnRadius(lane,next,sign,!!car.bus)*Math.PI/4;
  locate(car);
  const at={...home.truck,x:car.x,z:car.z};
  const curvature=turnCurvature(car);
  assert.ok(Math.abs(curvature)>.06);
  draw([car],at,0);
  const meshes=world.children as T.InstancedMesh[];
  const close=meshes.filter(m=>m.visible);
  assert.equal(close.length,10);
  assert.ok(close.some(m=>m.material.transparent && !m.material.depthWrite && m.material.vertexColors));
  const chassis=new T.Matrix4(),pose=new T.Matrix4();
  close[0].getMatrixAt(0,chassis);
  chassis.invert();
  for(const wheel of close.slice(3,7)) {
    wheel.getMatrixAt(0,pose);
    pose.premultiply(chassis);
    if (pose.elements[12]<0) assert.ok(pose.elements[8]*curvature<0);
    else assert.ok(Math.abs(pose.elements[8])<.0001);
  }
  draw([car],{...at,height:180},0);
  const far=meshes.filter(m=>m.visible);
  assert.equal(far.length,2);
  const detail=far.find(m=>!!m.geometry.attributes.color)!;
  detail.geometry.computeBoundingBox();
  assert.ok(Math.abs(detail.geometry.boundingBox!.min.y)<.001);
  assert.ok(detail.geometry.boundingBox!.max.y>1.25);
});

test("traffic indicates before turning into either direction, through cars never flash",()=>{
  const car=cityTraffic().cars.find(c=>c.lane.to.exits.length===4)!;
  for (const next of car.lane.to.exits) {
    if(next.to===car.lane.from) continue;
    car.next=next;
    car.distance=car.lane.length-60;
    assert.equal(turnSignal(car,0),0);
    const sign=car.lane.dx*next.dz-car.lane.dz*next.dx;
    for(const d of [27,16,6]) {
      car.distance=car.lane.length-d;
      const phases=Array.from({length:21},(_,i)=>turnSignal(car,i*.05));
      assert.ok(phases.includes(0));
      assert.ok(phases.some(p=>Math.sign(p)===sign));
      assert.ok(phases.every(p=>!p || Math.sign(p)===sign));
    }
  }
});

test("walking camera turns change the crowd without losing nearby conversations or collisions",()=>{
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const world=new T.Group(),city=scenery(world);
  streetNetwork(city);
  districts(city);
  const life=sidewalks(city);
  const shop=city.storefronts.find(s=>s.kind===0 && s.x===-389 && s.z===-436)!;
  const eye={...home.truck,x:shop.x,z:shop.z+shop.side*3.9};
  const camera=new T.PerspectiveCamera(65,.7,.1,180);
  camera.position.set(eye.x,1.7,eye.z);
  const faces=world.getObjectByName("Faces") as T.InstancedMesh;
  const update=()=>{
    city.view.defer();
    const action=life.update(eye,3,home.truck,true);
    assert.equal(action?.action,"Order coffee");
    assert.ok(life.dogs.length>0);
    assert.ok(life.near.some(person=>person.barista));
    assert.ok(life.near.every(p=>life.blocked(p.x,p.z,.2)));
    return life.near.map(({id,x,z})=>[id,x,z]);
  };
  const people=update();
  assert.equal(faces.count,0);
  city.view.prepare(camera);
  const front=faces.count;
  assert.ok(front>0);
  assert.deepEqual(update(),people);
  camera.rotation.y=Math.PI;
  city.view.prepare(camera);
  const back=faces.count;
  assert.ok(back>0);
  assert.deepEqual(update(),people);
  city.view.prepare();
  assert.ok(faces.count>front && faces.count>back);
  const both=faces.count;
  life.update(eye,3,home.truck,true);
  assert.equal(faces.count,both);
});

test("Market Street has a reachable café, dog walkers and animated conversations",()=>{
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const city=scenery(new T.Group());
  streetNetwork(city);
  districts(city);
  const life=sidewalks(city);
  const driver=home.truck;
  const spawn=curbside(driver,city.solids.blocked);
  assert.ok(spawn && spawn.z<-428 && !inWater(spawn.x,spawn.z));
  assert.ok(city.parking.length>300);
  const shop=city.storefronts.find(s=>s.kind===0 && s.x===-389 && s.z===-436);
  assert.ok(shop);
  const here={...driver,x:shop.x,z:shop.z+shop.side*3.9};
  assert.ok(!city.solids.blocked(here.x,here.z,0,.29));
  const counter=life.update(here,3,driver,true);
  assert.equal(counter?.action,"Order coffee");
  assert.ok(life.dogs.length>0);
  const friend=life.dogs[0];
  const hello=life.update({...here,...friend},3,driver,true);
  assert.ok(hello?.action.startsWith("Pet "));
  const table={...here,x:here.x+8.8,z:here.z+1.15};
  const a=life.update(table,3,driver,true);
  const b=life.update(table,7,driver,true);
  assert.equal(a?.action,"Listen in");
  assert.notEqual(a?.name,b?.name);
  assert.equal(a?.locals?.topic,"coffee");
  assert.equal(a?.locals?.speaker,b?.locals?.listener);
  life.update(table,7,driver,true,{chat:a?.locals});
  const speaker=life.near.find(p=>p.id===a?.locals?.listener);
  assert.ok(speaker?.speaking && speaker.look);
  assert.ok(!life.near.find(p=>p.id===a?.locals?.speaker)?.speaking);
  const walk=pedestrianRoute(-2,25,40);
  assert.deepEqual(walk,pedestrianRoute(128,25,40));
});
