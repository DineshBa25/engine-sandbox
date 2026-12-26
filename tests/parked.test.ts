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

test("holding a direction twice keeps it active until both inputs release",()=>{
  const {keys}=streetSession();
  keys.press(4,"w");
  keys.press(7,"w");
  keys.press("KeyW","w");
  keys.release(7);
  keys.release(7);
  keys.release("KeyW");
  assert.deepEqual([...keys],["w"]);
  keys.press(4,"d");
  assert.deepEqual([...keys],["d"]);
  keys.press("KeyD","d");
  keys.press(8,"s");
  keys.releasePad();
  assert.deepEqual([...keys],["d"]);
  keys.release("KeyD");
  assert.equal(keys.size,0);
});

test("clearing directions discards old owners before a new gesture",()=>{
  const session=streetSession(), {keys}=session;
  for(const clear of [()=>keys.clear(),()=>session.holdWalking("map")(),()=>session.resetWalkInput()]) {
    keys.press("KeyW","w");
    keys.press(3,"w");
    clear();
    keys.press(9,"w");
    keys.release(9);
    assert.equal(keys.size,0);
    keys.press("KeyW","w");
    keys.release(3);
    assert.ok(keys.has("w"));
    keys.release("KeyW");
    assert.equal(keys.size,0);
  }
});

test("map and aircraft picker release walking controls independently",()=>{
  const session=streetSession();
  for (const first of ["map","picker"] as const) {
    session.keys.add("w");
    const a=session.holdWalking(first);
    assert.ok(session.walkBlocked && !session.keys.size);
    const b=session.holdWalking(first==="map" ? "picker":"map");
    a();
    assert.ok(session.walkBlocked);
    b();
    assert.ok(!session.walkBlocked);
  }
});

for(const panel of ["estate","directory"] as const){
  test(`the ${panel} cancels a held walking key and camera drag through close`,()=>{
    const session=streetSession();
    session.keys.press(37,"w");
    session.lookDrag={id:42,x:22,y:9};
    const close=session.holdWalking(panel);
    assert.ok(session.walkBlocked);
    assert.equal(session.keys.size,0);
    assert.equal(session.lookDrag,undefined);
    const resume=session.holdWalking("map");
    close();
    assert.ok(session.walkBlocked);
    session.keys.release(37);
    resume();
    assert.ok(!session.walkBlocked);
    assert.equal(session.keys.size,0);
    session.keys.press(37,"a");
    assert.ok(session.keys.has("a"));
  });
}

test("rotation clears walking and look gestures without reusing a held pointer",()=>{
  const rotation=new EventTarget();
  const events=Object.assign(new EventTarget(),{screen:{orientation:rotation}});
  Object.assign(globalThis,{window:events});
  const canvas=Object.assign(new EventTarget(),{setPointerCapture(){}});
  const session=streetSession();
  const walk=walkingCamera(session,new T.PerspectiveCamera(),canvas as unknown as HTMLCanvasElement);
  const press=()=>{
    session.keys.add("w");
    session.lookDrag={x:40,y:65,id:3};
  };
  try {
    for (const event of ["change","orientationchange","pagehide"]) {
      press();
      (event==="change" ? rotation : events).dispatchEvent(new Event(event));
      assert.ok(!session.keys.size && !session.lookDrag,event);
    }
  } finally { walk.dispose(); }
  press();
  rotation.dispatchEvent(new Event("change"));
  events.dispatchEvent(new Event("orientationchange"));
  assert.ok(session.keys.has("w") && session.lookDrag);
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
    events.dispatchEvent(Object.assign(new Event("keyup"),{key:"w",ctrlKey:true}));
    assert.equal(session.keys.size,0,"modifier pressed before releasing W");
    forward();
    pointer("pointerdown",12);
    pointer("pointermove",25);
    const heading=pose.heading;
    assert.ok(session.keys.has("w") && session.lookDrag);
    const closeMap=session.holdWalking("map");
    forward();
    pointer("pointerdown",40);
    pointer("pointermove",100);
    assert.equal(session.keys.size,0);
    assert.equal(pose.heading,heading);
    closeMap();
    forward(true);
    pointer("pointermove",200);
    assert.equal(session.keys.size,0);
    assert.equal(pose.heading,heading);
    forward();
    pointer("pointerdown",50);
    pointer("pointermove",75);
    assert.ok(session.keys.has("w"));
    assert.notEqual(pose.heading,heading);
    session.holdWalking("map")();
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
