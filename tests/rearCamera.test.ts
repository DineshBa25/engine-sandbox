import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { bodies, type Model } from "../src/city/fleet/specs";
import { frameRear, type DriverCar } from "../src/components/powertrain/integra/rearView";
import { reverseLens } from "../src/components/powertrain/integra/assistance";
import { savePreferences } from "../src/controls/analog";
import { roadDefaults, roadKey, roadPad, roadSettings } from "../src/controls/road";

test("the rear camera is opt-in and can change without releasing a pedal",()=>{
  const values=new Map<string,string>();
  const original=globalThis.localStorage;
  Object.assign(globalThis,{localStorage:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
  try {
    for (const invalid of [undefined,0,"true",false]) {
      savePreferences(roadKey,{rearCamera:invalid});
      assert.equal(roadSettings().rearCamera,false);
    }
    savePreferences(roadKey,{...roadDefaults,rearCamera:true});
    const pad=roadPad();
    assert.equal(pad.rearCamera(),true);
    pad.set("brake",65);
    pad.configure(roadDefaults);
    assert.equal(pad.rearCamera(),false);
    assert.equal(pad.read().brake,65);
  } finally {
    Object.assign(globalThis,{localStorage:original});
  }
});

test("clear driver view is opt-in and keeps the rear camera preference when disabled",t=>{
  const original=globalThis.localStorage;
  t.after(()=>Object.assign(globalThis,{localStorage:original}));
  for(const rearCamera of [false,true]){
    for(const clearDriver of [undefined,"true",null,1,false,true]){
      Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({rearCamera,clearDriver})}});
      const pad=roadPad();
      assert.equal(pad.clearDriver(),clearDriver===true);
      assert.equal(pad.rearCamera(),rearCamera || clearDriver===true);
      pad.configure({...roadSettings(),clearDriver:false});
      assert.equal(pad.clearDriver(),false);
      assert.equal(pad.rearCamera(),rearCamera);
    }
  }
});

test("the full-screen lens looks behind every car and follows a tilted chassis",()=>{
  const root=new T.Group();
  const rig=new T.Group().add(root);
  const parent=new T.Group().add(rig);
  parent.position.set(-409,34,571);
  rig.rotation.y=1.77;
  root.rotation.set(.11,-.02,.19);
  const detailed={root,detail:new T.Group(),body:new T.Group(),m:{glass:new T.MeshStandardMaterial()}};
  const cars:[DriverCar,number,number][]=[
    [detailed,reverseLens.x,reverseLens.y],
    [{...detailed,sierra:true},17.35,1.1],
  ];
  for(const kind of Object.keys(bodies) as Model[]) {
    const {length,height}=bodies[kind];
    cars.push([{root,kind},length/2,height*.49]);
  }
  const scratch=new T.Quaternion();
  for(const [car,x,y] of cars) {
    root.scale.setScalar("kind" in car ? 5:car.sierra ? 1:4);
    const expected=root.localToWorld(new T.Vector3(x,y,0));
    const rotation=root.getWorldQuaternion(new T.Quaternion());
    for(const aspect of [390/844,320/480,400/320,844/390,1366/768]) {
      const camera=new T.PerspectiveCamera(53,aspect,.55,4000);
      frameRear(car,camera,scratch);
      assert.ok(expected.distanceTo(camera.position)<1e-6);
      assert.ok(camera.fov>=65 && camera.fov<=104);
      assert.equal(camera.near,.056);
      const axis=camera.getWorldDirection(new T.Vector3()).applyQuaternion(rotation.clone().invert());
      assert.ok(axis.x>.9 && axis.y<-.25 && Math.abs(axis.z)<1e-6);
      // A point on the driver's left projects to the right before CSS mirroring.
      const left=root.localToWorld(new T.Vector3(x+6,y,1)).project(camera);
      assert.ok(left.x>0 && left.x<1 && Math.abs(left.y)<1);
    }
  }
});
