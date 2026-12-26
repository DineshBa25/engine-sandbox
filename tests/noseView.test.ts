import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { advance, newFlight } from "../src/aircraft/flight";
import { sharedShapes } from "../src/aircraft/geometry";
import { createPowerplant } from "../src/aircraft/powerplant";
import { engineDisplay, newInspection } from "../src/aircraft/engineCycle";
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

test("a parked Skyhawk leaves the centerline visible from the pilot seat",()=>{
  const {look,camera}=fixture(false);
  // Engine flow paints its label textures when constructing the powerplant.
  const brush:object=new Proxy({},{get:()=>()=>brush});
  Object.assign(document,{createElement:()=>({getContext:()=>brush})});
  look.enable(true,undefined,true);
  look.update(new T.Matrix4());
  const plane=new T.Group();
  const update=createPowerplant(plane,new T.Group(),new T.Group(),sharedShapes());
  const state={...newFlight(),runway:true};
  const rays=new T.Raycaster();
  const blocked=(phase:number)=>{
    update({...state,propAngle:phase},engineDisplay("cockpit",newInspection()));
    plane.updateMatrixWorld(true);
    let count=0;
    for (let pitch=-8;pitch<=8;pitch++) for (let yaw=-6;yaw<=6;yaw++) {
      const slope=(n:number)=>Math.tan(n*Math.PI/180);
      rays.set(camera.position,new T.Vector3(-1,slope(pitch),slope(yaw)).normalize());
      if (rays.intersectObjects(plane.children,true).some(({object})=>{
        let visible=true;
        object.traverseAncestors(parent=>{visible &&= parent.visible;});
        return object.visible && visible;
      })) count++;
    }
    return count;
  };
  assert.ok(blocked(0)>0,"the sightline check must detect a vertical blade");
  assert.equal(blocked(state.propAngle),0);
  look.dispose();
});

test("the Skyhawk turns from its parked phase and coasts to a stop without resetting",()=>{
  const state=newFlight();
  const parked=state.propAngle;
  const tick=()=>advance(state,new Set(),1/90);
  tick();
  assert.equal(state.propAngle,parked);
  state.ignition=true;
  for (let i=0;i<180;i++) tick();
  assert.ok(state.rpm>420);
  assert.notEqual(state.propAngle,parked);
  state.ignition=false;
  for (let i=0;i<540;i++) {
    const angle=state.propAngle;
    tick();
    assert.ok(Math.abs(state.propAngle-(angle+state.rpm/90*Math.PI/30)%(4*Math.PI))<1e-10);
  }
  assert.equal(state.rpm,0);
  const final=state.propAngle;
  assert.notEqual(final,parked);
  tick();
  assert.equal(state.propAngle,final);
});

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
