import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {crosswalks} from "../src/city/crosswalks";
import {districts} from "../src/city/districts";
import {crossings,lanes,type Junction} from "../src/city/junctions";
import {market} from "../src/city/market";
import {cityTraffic,touchesCar,type Motorist} from "../src/city/mobility";
import {directions} from "../src/city/navigation";
import {home,inWater} from "../src/city/plan";
import {curbHeight} from "../src/city/paving";
import {streetSession,walkingCamera} from "../src/city/walk";
import type {createCity} from "../src/city/world";
import {viaduct} from "../src/city/rail/viaduct";
import {scenery} from "../src/city/scenery";
import {crossStreet,roadName,streetNames} from "../src/city/streetNames";
import {streetNetwork} from "../src/city/streets";
import {taxiStands} from "../src/city/taxi/stands";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})},window:handlers});
const city=scenery(new T.Group());
const lights=streetNetwork(city);
districts(city);
market(city);
viaduct(city);
taxiStands(city);

test("Pine Avenue shows WALK at the curb and keeps clearance instructions on the stripes",()=>{
  const driver={...home.truck,x:-996.45,z:413,heading:Math.PI/2};
  const street=streetSession(),people=crosswalks();
  const walk=walkingCamera(street,new T.PerspectiveCamera(),handlers as HTMLCanvasElement,"integra");
  const sim={blocked:city.solids.blocked,cafes:city.storefronts,paving:city.pavingTops.height,
    seconds:1,crossing:people.cue} as unknown as ReturnType<typeof createCity>;
  assert.ok(walk.enter(sim,driver));
  const p=street.pose!;
  function cue(z:number,seconds:number) {
    p.z=z;
    Object.assign(sim,{seconds});
    walk.update(sim,driver,.02);
    return street.crossing;
  }
  assert.equal(cue(413,1)?.phase,"walk");
  assert.equal(p.height,curbHeight);
  assert.equal(cue(413,4)?.phase,"wait");
  assert.deepEqual(cue(400,5),{street:"Pine Ave",phase:"finish",remaining:8});
  assert.equal(cue(387,10)?.phase,"wait");
  assert.equal(p.height,curbHeight);
  assert.equal(cue(383,12),undefined);
  walk.dispose();
});

test("each pedestrian completes a crossing on land, clear of buildings, poles and moving traffic",()=>{
  const flow=cityTraffic();
  const crossed=new Set<number>();
  for(let tick=0;tick<1050;tick++) {
    flow.step(.1,tick*.1,home.truck);
    const nearby=new Map<Junction,Motorist[]>();
    for(const c of flow.cars) for(const node of [c.lane.to,c.lane.from]) {
      if(!node.signal || Math.hypot(c.x-node.x,c.z-node.z)>19) continue;
      if(!nearby.has(node)) nearby.set(node,[]);
      nearby.get(node)!.push(c);
    }
    for(const node of crossings) flow.pedestrians.draw(node,p=>{
      if(p.id>>2!==node.index) return;
      assert.ok(!inWater(p.x,p.z,.3) && !city.solids.blocked(p.x,p.z,0,.295));
      if(p.height!>.1) return;
      assert.ok(flow.pedestrians.held.has(node.index));
      if(Math.min(Math.abs(p.x-node.x),Math.abs(p.z-node.z))<.2) crossed.add(p.id);
      for(const car of nearby.get(node)??[]) assert.ok(!touchesCar(car,p.x,p.z,.32));
    });
  }
  assert.equal(crossed.size,flow.pedestrians.snapshot().length/2);
});

const node=crossings.find(n=>n.x===-350 && n.z===-420)!;
const start=35-node.offset+48;
const eye={x:node.x+9.85,z:node.z+1};

test("occupied exits delay WALK, signs count down and a person still on the stripes holds all red",()=>{
  const people=crosswalks();
  const mesh=city.world.getObjectByName("Pedestrian signals") as T.InstancedMesh;
  const index=crossings.indexOf(node)*8;
  function check(t:number,tile:number,occupied=false,walker?:typeof eye) {
    people.step(.05,start+t,undefined,walker,()=>occupied);
    lights(start+t,people);
    for(let i=index;i<index+8;i++) assert.equal(mesh.geometry.attributes.tile.getX(i),tile);
    return people.cue(eye,start+t);
  }
  assert.equal(check(0,0,true)?.phase,"wait");
  for(let i=1;i<30;i++) people.step(.05,start+i*.05,undefined,undefined,()=>true);
  assert.equal(check(1.5,12)?.phase,"walk");
  for(let i=31;i<84;i++) people.step(.05,start+i*.05,undefined,undefined,()=>false);
  assert.deepEqual(check(4.2,9),{street:"Market St",phase:"finish",remaining:9});
  assert.equal(people.cue({...eye,z:node.z+12},start+4.2)?.phase,"wait");
  const replica=crosswalks();
  replica.restore(people.snapshot());
  assert.deepEqual(replica.snapshot(),people.snapshot());
  assert.deepEqual(replica.held,people.held);
  for(let i=85;i<280;i++) people.step(.05,start+i*.05,undefined,undefined,()=>false);
  assert.deepEqual(check(14,0,false,eye),{street:"Market St",phase:"finish",remaining:0});
  assert.ok(people.held.has(node.index));
  assert.equal(check(14.05,0)?.phase,"wait");
  assert.ok(!people.held.has(node.index));
});

test("every signal displays the street a driver would turn onto here, not a block away",()=>{
  const signs=city.world.getObjectByName("Street names") as T.InstancedMesh;
  let i=0;
  for(const n of crossings) for(const lane of n.exits) {
    const row=signs.geometry.attributes.label.getX(i++);
    for(const turn of n.exits.filter(l=>!!l.dx!==!!lane.dx)) {
      assert.equal(streetNames[streetNames.length-1-row],roadName(turn));
    }
  }
  assert.equal(i,signs.count);
});

test("a corner follows the direction of travel and navigation uses the same road names",()=>{
  const people=crosswalks();
  const corner={x:eye.x,z:node.z+10};
  assert.equal(people.cue({...corner,heading:Math.PI/2},start)?.street,"Market St");
  assert.equal(people.cue({...corner,heading:0},start)?.street,"Maple St");
  for(const lane of lanes) assert.ok(roadName(lane) && crossStreet(lane));
  const guide=directions("Alder Motors");
  guide.update(home.truck);
  assert.equal(guide.state.street,"Exchange St");
  guide.update({...home.truck,x:-486,z:-390,heading:-Math.PI/2});
  assert.equal(guide.state.street,"Airport Rd");
});
