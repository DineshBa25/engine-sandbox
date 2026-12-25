import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { streetSession, walkingCamera } from "../src/city/walk";
import { home } from "../src/city/plan";
import { operateLatch, overlapsBody, walkaround, type Walkaround } from "../src/city/parked";
import { roadBodies, type RoadModel } from "../src/city/fleet/specs";
import { handles } from "../src/components/powertrain/integra/latches";
import { truckHandles } from "../src/components/powertrain/pickup/doors";
import type { createCity } from "../src/city/world";

const driver={...home.truck,heading:-1.76};
function point(x:number,z:number) {
  const c=Math.cos(driver.heading),s=Math.sin(driver.heading);
  return {...driver,x:driver.x+c*x-s*z,z:driver.z+c*z+s*x};
}

test("the on-foot exclusion follows each parked body through turns, including the Sierra's offset",()=>{
  for(const kind of Object.keys(roadBodies) as RoadModel[]) {
    const {length,width}=roadBodies[kind];
    const center=kind==="sierra" ? .584:0;
    const blocked=(x:number,z:number)=>{
      const p=point(x+center,z);
      return overlapsBody(kind,driver,p.x,p.z);
    };
    for(const side of [-1,1]) {
      assert.ok(blocked(0,side*(width/2+.28)),kind);
      assert.ok(!blocked(0,side*(width/2+.34)),kind);
      assert.ok(blocked(side*(length/2+.28),0),kind);
      assert.ok(!blocked(side*(length/2+.34),0),kind);
    }
  }
});

test("only a nearby, facing pedestrian can reach an end latch",()=>{
  const state:Walkaround={};
  const front={...point(-3.67,0),heading:driver.heading+Math.PI};
  walkaround(state,driver,point(-3.67,0));
  assert.equal(state.reach,undefined);
  walkaround(state,driver,front);
  assert.equal(state.reach,"Hood");
  operateLatch(state,front);
  assert.equal(state.open,"Hood");
  assert.ok(front.pitch<-.4);
  walkaround(state,driver,point(0,2));
  assert.equal(state.reach,undefined);
  assert.equal(state.open,"Hood");
  walkaround(state,driver,point(3.53,.28));
  assert.equal(state.reach,"Hatch");
  operateLatch(state,point(3.53,.28));
  assert.equal(state.open,"Hatch");
  walkaround(state,driver,point(11,2));
  assert.equal(state.open,undefined);
  walkaround(state,driver,{...front,height:210});
  assert.equal(state.reach,undefined);
});

test("each handle opens only its own door and keeps the swing clear of people and obstacles",()=>{
  for(const kind of ["integra","sierra"] as const) for(const h of kind==="sierra" ? truckHandles:handles) {
    const state:Walkaround={};
    const eye={...point(h.handle,2.47*h.side),heading:driver.heading+h.side*Math.PI/2};
    const obstacle=point(h.x+.48,h.side*1.5);
    walkaround(state,driver,eye,(x,z,_,r)=>Math.hypot(x-obstacle.x,z-obstacle.z)<r+.12,kind);
    assert.equal(state.reach,h.name);
    assert.equal(state.blocked,"Door obstructed");
    operateLatch(state,eye,driver,kind);
    assert.equal(state.open,undefined);
    walkaround(state,driver,{...point(h.handle,1.31*h.side),heading:eye.heading},undefined,kind);
    assert.equal(state.blocked,"Step back to open");
    walkaround(state,driver,eye,undefined,kind);
    operateLatch(state,eye,driver,kind);
    assert.equal(state.open,h.name);
    assert.ok(!overlapsBody(kind,driver,eye.x,eye.z,state.open));
    for(let i=0;i<10;i++) {
      const a=h.angle*i/9;
      const p=point(h.x+h.span*Math.cos(a),h.side*(h.z+h.span*Math.sin(a)));
      assert.ok(overlapsBody(kind,driver,p.x,p.z,state.open),h.name);
    }
    walkaround(state,driver,eye,undefined,kind);
    assert.equal(state.reach,h.name);
    operateLatch(state,eye,driver,kind);
    assert.equal(state.open,undefined);
  }
});

test("the street map cancels a held direction and drag until a fresh press",()=>{
  const events=new EventTarget();
  const canvas=Object.assign(new EventTarget(),{setPointerCapture(){}});
  Object.assign(globalThis,{window:events,HTMLSelectElement:class {},HTMLInputElement:class {}});
  const sim={blocked:()=>false,cafes:[{x:-410,z:-439,side:1}]} as unknown as ReturnType<typeof createCity>;
  const session=streetSession();
  const walk=walkingCamera(session,new T.PerspectiveCamera(),canvas as unknown as HTMLCanvasElement);
  const forward=(repeat=false)=>events.dispatchEvent(Object.assign(new Event("keydown"),{key:"w",repeat}));
  const pointer=(event:string,x:number)=>canvas.dispatchEvent(Object.assign(new Event(event),{
    pointerId:1,clientX:x,clientY:83,
  }));
  try {
    assert.ok(walk.enter(sim,driver));
    const pose=session.pose!;
    forward();
    pointer("pointerdown",12);
    pointer("pointermove",25);
    const heading=pose.heading;
    assert.ok(session.keys.has("w") && session.lookDrag);
    session.setMapOpen(true);
    forward();
    pointer("pointerdown",40);
    pointer("pointermove",100);
    assert.equal(session.keys.size,0);
    assert.equal(pose.heading,heading);
    session.setMapOpen(false);
    forward(true);
    pointer("pointermove",200);
    assert.equal(session.keys.size,0);
    assert.equal(pose.heading,heading);
    forward();
    pointer("pointerdown",50);
    pointer("pointermove",75);
    assert.ok(session.keys.has("w"));
    assert.notEqual(pose.heading,heading);
    session.setMapOpen(true);
    session.setMapOpen(false);
    assert.equal(session.keys.size,0);
    assert.equal(session.lookDrag,undefined);
  } finally { walk.dispose(); }
});

test("the street action opens and closes the real parked car, yielding to coffee, cutaway and re-entry",()=>{
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{window:handlers});
  const sim={blocked:()=>false,cafes:[{x:-410,z:-439,side:1}]} as unknown as ReturnType<typeof createCity>;
  for(const kind of ["integra","mini"] as const) {
    const session=streetSession(), camera=new T.PerspectiveCamera();
    const walk=walkingCamera(session,camera,handlers as HTMLCanvasElement,kind);
    assert.ok(walk.enter(sim,driver));
    session.pose=point(3.47,0);
    const step=(visible=true)=>{
      session.action=true;
      walk.update(sim,driver,.033,visible);
      assert.ok(!session.action);
    };
    step();
    if(kind==="integra") {
      assert.equal(session.inspection.open,"Hatch");
      step();
      assert.equal(session.inspection.open,undefined);
      session.carrying=true;
      step();
      assert.ok(!session.carrying);
      assert.equal(session.inspection.open,undefined);
      step();
      assert.equal(session.inspection.open,"Hatch");
      step(false);
      assert.equal(session.inspection.open,undefined);
      step();
    } else {
      assert.equal(session.inspection.reach,undefined);
      assert.equal(session.inspection.open,undefined);
    }
    walk.dispose();
    assert.equal(session.inspection.open,undefined);
  }
});
