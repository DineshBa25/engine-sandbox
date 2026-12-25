import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { pilotLook } from "../src/aircraft/pilotLook";

function fixture(jet=true) {
  Object.assign(globalThis, {window:new EventTarget(), document:new EventTarget()});
  const canvas=Object.assign(new EventTarget(),{clientWidth:400,clientHeight:320,setPointerCapture(){}});
  const camera=new T.PerspectiveCamera(35,1.25);
  const look=pilotLook(camera,canvas as HTMLCanvasElement,()=>{},jet ? {
    position:[-14.986,4.349,.57],angles:()=>[0,-.148,72],
  } : undefined);
  const point=(type:string,x:number)=>canvas.dispatchEvent(Object.assign(new Event(type),{
    pointerId:1,button:0,pointerType:"touch",clientX:x,clientY:110,
  }));
  return {camera,look,point};
}

test("wide forward views enlarge the runway and hold the level horizon steady",()=>{
  for(const jet of [false,true]) {
    const {camera,look}=fixture(jet);
    const aircraft=new T.Matrix4();
    const horizon=()=>{
      look.update(aircraft);
      camera.updateMatrixWorld();
      return new T.Vector3(-1e6,0,0).project(camera).y;
    };
    look.enable(true,undefined,true);
    const level=horizon();
    assert.equal(camera.fov,72);
    for(const aspect of [1.5,1.65,1.8,2.46,2.72,4.4,8]) {
      camera.aspect=aspect;
      look.resize();
      assert.ok(Math.abs(horizon()-level)<1e-5);
      assert.ok(camera.fov>=44 && camera.fov<=72);
      if(aspect>=2.46)assert.ok(camera.fov<52);
    }
    camera.aspect=1.25;
    look.resize();
    assert.equal(camera.fov,72);
    assert.ok(Math.abs(horizon()-level)<1e-5);
    look.dispose();
  }
});

test("a wide cockpit keeps inspection views, seat presets and user panning independent",()=>{
  const {look,camera,point}=fixture(false);
  camera.aspect=3;
  look.enable(true);
  assert.equal(camera.fov,72);
  look.enable(true,undefined,true);
  const forward=camera.fov;
  assert.ok(forward<50);
  look.glance("panel");
  assert.equal(camera.fov,61);
  look.glance("left");
  assert.equal(camera.fov,72);
  look.glance("forward");
  assert.equal(camera.fov,forward);
  point("pointerdown",50);
  point("pointermove",100);
  point("pointerup",100);
  camera.aspect=.7;
  look.resize();
  assert.equal(camera.fov,forward);
  look.glance("forward");
  assert.equal(camera.fov,72);
  look.dispose();
});

test("the nose camera banks, pitches and translates with the aircraft",()=>{
  const {camera,look}=fixture();
  const plane=new T.Object3D();
  plane.rotation.set(-.41,-1.32,-.12,"YZX");
  plane.position.set(3,4,5);
  plane.updateMatrixWorld();
  for (const mount of [[-2.31,1.23,0],[-18.78,3.06,0]] as const) {
    look.enable(true,[...mount]);
    look.update(plane.matrixWorld);
    const eye=new T.Vector3(...mount).applyMatrix4(plane.matrixWorld);
    assert.ok(camera.position.distanceTo(eye)<1e-8);
    const local=camera.getWorldDirection(new T.Vector3()).applyQuaternion(plane.quaternion.clone().invert());
    assert.ok(local.distanceTo(new T.Vector3(-Math.cos(.1),-Math.sin(.1),0))<1e-8);
    assert.equal(camera.fov,66);
  }
  look.dispose();
});

test("resizing a nose view keeps free look and double tap restores the forward framing",()=>{
  const {camera,look,point}=fixture();
  const airframe=new T.Matrix4();
  look.enable(true,[-18.78,3.06,0]);
  look.update(airframe);
  const forward=camera.quaternion.clone();
  point("pointerdown",200);
  point("pointermove",280);
  point("pointerup",280);
  camera.aspect=.6;
  look.resize();
  look.update(airframe);
  assert.ok(camera.quaternion.angleTo(forward)>.2);
  assert.equal(camera.fov,66);
  for (let i=0;i<2;i++) { point("pointerdown",150); point("pointerup",150); }
  look.update(airframe);
  assert.ok(camera.quaternion.angleTo(forward)<1e-6);
  assert.equal(camera.fov,76);
  look.enable(true);
  look.update(airframe);
  assert.equal(camera.fov,72);
  assert.deepEqual(camera.position.toArray(),[-14.986,4.349,.57]);
  look.dispose();
});
