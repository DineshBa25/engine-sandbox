import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { scenery } from "../src/city/scenery";
import { districts } from "../src/city/districts";
import { streetNetwork } from "../src/city/streets";
import { sidewalks } from "../src/city/sidewalks";
import { home, motors } from "../src/city/plan";
import { fleet } from "../src/city/fleet";
import { bodies } from "../src/city/fleet/specs";
import { ranks } from "../src/city/taxi/routes";
import { taxiStands } from "../src/city/taxi/stands";
import { bar, depth, entrance, delivery, exhibits, forecourt, inventory, testDriveAt, toDoors, touchesDisplay } from "../src/city/motors/lot";
import { curbside, streetSession, walkingCamera } from "../src/city/walk";
import type { createCity } from "../src/city/world";
import {parking} from "../src/city/parking";
import {floorY,villa,worldPoint} from "../src/city/parking/sites";
import {exhibits as gallery,plinth} from "../src/city/parking/exhibits";
import {galleryPickup,roadster} from "../src/city/parking/keys";
import {control} from "../src/city/parking/service";

const brush=new Proxy({},{get:()=>()=>brush});
const events={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{window:events,Path2D:class{},document:{createElement:()=>({getContext:()=>brush})}});
const city=scenery(new T.Group());
streetNetwork(city);
districts(city);
taxiStands(city);
const crowd=sidewalks(city);
const driver={...home.truck,...motors};

test("Glasshouse keys deliver the correct car, with paint, only from its own display",()=>{
  const garages=parking(city);
  const car={...home.truck,...galleryPickup};
  const s=streetSession();
  const walk=walkingCamera(s,new T.PerspectiveCamera(),events as HTMLCanvasElement);
  const sim={cafes:[{...bar,side:1}],blocked:garages.blocked} as ReturnType<typeof createCity>;
  assert.equal(galleryPickup.height,floorY(villa,1));
  assert.ok(!garages.blocked(car.x,car.z,car.height,1.2));
  for(const fob of [...gallery,roadster]) {
    assert.ok(walk.enter(sim,car));
    const p=s.pose!;
    const visitor="u" in fob ? worldPoint(villa,fob.u,plinth.v+plinth.r+1):worldPoint(villa,control.u,control.v+.91);
    Object.assign(p,visitor);
    const before=garages.update(p,car,1,true)!;
    s.encounter=garages.encounter(p,car)!;
    assert.equal(s.encounter.fob,fob);
    s.claim=fob===roadster ? gallery[0]:roadster;
    walk.update(sim,car,.02);
    assert.equal(s.pickup,undefined);
    s.claim=fob;
    walk.update(sim,car,.02);
    assert.equal(s.pickup,fob);
    walk.exit();
    assert.equal(s.pickup,undefined);
    garages.checkOut(fob.display,fob.paint.slice(1));
    const after=garages.update(p,car,1,true)!;
    assert.equal(after.length,before.length-1);
    assert.ok(!after.some(space=>space.paint===fob.paint));
    assert.equal(garages.encounter(p,car)?.fob,undefined);
    garages.checkOut("","");
  }
  walk.dispose();
});
const rank=ranks.find(r=>r.name===motors.name)!;
const {x,z}=entrance;

test("both curb approaches, the aisle, and the full delivery lane stay clear",()=>{
  for(const point of [curbside(driver,city.solids.blocked)!,rank.curb]) {
    const heading=toDoors(point);
    for(let i=0;i<=100;i++) {
      const u=point.x+(x-point.x)*i/100;
      const v=point.z+(z-1.2-point.z)*i/100;
      assert.ok(!city.solids.blocked(u,v,0,.39));
      assert.ok(!touchesDisplay(u,v,0,.39));
      assert.ok(Math.abs((point.x-u)*Math.sin(heading)-(point.z-v)*Math.cos(heading))<.001);
    }
  }
  for(let v=z;v>z-depth+1;v-=.1) {
    assert.ok(!city.solids.blocked(x,v,0,1));
    assert.ok(!touchesDisplay(x,v,0,1));
  }
  for(let v=-315;v<=-224;v+=.25) assert.ok(!city.solids.blocked(delivery.x,v,0,1.35));
  assert.ok(city.solids.blocked(x,z-8,4.7,.3));
  assert.ok(city.solids.blocked(x+12,z-9,0,.3));
});

test("all display vehicles use their modeled footprints and respond to gaze from either side",()=>{
  assert.deepEqual(inventory.map(c=>c.number),Array.from({length:12},(_,i)=>String(i+1).padStart(2,"0")));
  assert.deepEqual(new Set(exhibits.map(c=>c.display)),new Set(Object.keys(bodies)));
  for(const slot of exhibits) {
    const eye={...driver,x,z:slot.z,heading:slot.side>0 ? Math.PI:0};
    assert.ok(touchesDisplay(slot.x,slot.z,0,.3));
    assert.ok(!touchesDisplay(slot.x,slot.z,2.5,.3));
    assert.equal(testDriveAt(eye),slot);
    assert.equal(testDriveAt({...eye,heading:Math.PI/2}),undefined);
    assert.equal(testDriveAt({...eye,x:x+slot.side*12.2}),undefined);
    assert.equal(testDriveAt({...eye,x:x+slot.side,z:slot.z+1.8,heading:Math.PI/2}),slot);
    assert.equal(crowd.update(eye,13,driver,true)?.demo,slot.display);
  }
});

test("both forecourt cars can be reached from the aisle without selecting through the glass",()=>{
  for(const slot of forecourt) {
    const eye={...driver,x:slot.x-slot.side*4.1,z:slot.z+2.3,heading:slot.side>0 ? Math.PI-.51:.51};
    for(let u=0;u<1;u+=.02) {
      const a=x+(eye.x-x)*u;
      assert.ok(!city.solids.blocked(a,eye.z,0,.39));
      assert.ok(!touchesDisplay(a,eye.z,0,.39));
    }
    assert.equal(testDriveAt(eye),slot);
    assert.equal(crowd.update(eye,13,driver,true)?.demo,slot.display);
    assert.ok(touchesDisplay(slot.x,slot.z,0,.3));
    assert.notEqual(testDriveAt({...eye,x:slot.x,z:z-.25,heading:-Math.PI/2}),slot);
  }
});

test("showroom instances sit on their pads, have four wheels, and don't spawn drivers",()=>{
  const world=new T.Group();
  const draw=fleet(world,exhibits);
  draw([],{...driver,...entrance},3);
  const parts=world.children as T.InstancedMesh[];
  const transform=new T.Matrix4();
  for(const car of exhibits) {
    let wheels=0,body=0;
    for(const part of parts) for(let i=0;i<part.count;i++) {
      part.getMatrixAt(i,transform);
      const [u,h,v]=transform.elements.slice(12,15);
      const d=Math.hypot(u-car.x,v-car.z);
      if(d<.001 && Math.abs(h-car.floor-.009)<.001) body++;
      if(d<3 && h>car.floor+.29 && h<car.floor+.45) wheels++;
    }
    assert.equal(body,4,car.display);
    assert.equal(wheels,4,car.display);
  }
});

test("walking up and pressing E hands off the correct model; F cancels without a swap",()=>{
  const s=streetSession();
  const walk=walkingCamera(s,new T.PerspectiveCamera(),events as HTMLCanvasElement);
  const sim={cafes:[{...bar,side:1}],blocked:city.solids.blocked} as ReturnType<typeof createCity>;
  for(const car of inventory) {
    assert.ok(walk.enter(sim,driver));
    const p=s.pose!;
    Object.assign(p,{x:car.z>z ? car.x-car.side*4.1:x,z:car.z,heading:car.side>0 ? Math.PI:0});
    s.encounter=crowd.update(p,12,driver,true);
    s.action=true;
    walk.update(sim,driver,.02);
    assert.equal(s.demo,car.display);
    assert.equal(s.rank,undefined);
    walk.exit();
    assert.equal(s.demo,undefined);
  }
  assert.equal(crowd.update({...driver,...bar,z:bar.z+1},14,driver,true)?.action,"Order coffee");
  walk.dispose();
});
