import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {obstacles} from "../src/city/plan";
import {roadBodies} from "../src/city/fleet/specs";
import {unitsPerMetre as scale,vehicleLayout} from "../src/components/powertrain/layout";
import {garageCamera} from "../src/city/parking/camera";

test("front porches stop the camera before the roof without extending collision bounds",()=>{
  for(const side of [-1,1]){
    const {add,blocked,cameraReach}=obstacles();
    add(0,0,14,15,7).overhang=side*1.75;
    const reach=cameraReach(0,1,18*side,0,3,6*side);
    assert.equal(18-12*reach,10.25);
    assert.equal(18-12*cameraReach(0,1,-18*side,0,3,-6*side),8.5);
    assert.equal(blocked(0,9*side,0,.3),false);
    assert.equal(blocked(0,7*side,0,.3),true);
    assert.equal(cameraReach(0,1,18*side,0,2,12*side),1);
    assert.equal(cameraReach(10,1,18*side,10,3,6*side),1);
  }
});

test("backing under a porch keeps the camera clear and an outward orbit stays free",()=>{
  for(const side of [-1,1]){
    const {add,cameraReach}=obstacles();
    add(0,0,14,15,7).overhang=side*1.75;
    for(const v of [2.3,2.5,2.74,2.75,2.76,2.9]){
      const z=(7.5+v)*side;
      const limit=cameraReach(0,1,z,-.77,3.1,z-side*8.4);
      assert.ok(limit>0 && limit<.03);
      assert.equal(cameraReach(0,1,z,.77,3.1,z+side*8.4),1);
      assert.equal(cameraReach(0,1,z,-8,3.1,z),1);
    }
  }
});

test("nearest solid along a diagonal wins, including across negative city cell boundaries",()=>{
  const {add,cameraReach}=obstacles();
  add(-91,-91,4,4,6).overhang=0;
  add(-99,-99,4,4,6).overhang=0;
  add(-105,-105,3,3,9);
  assert.equal(cameraReach(-110,1,-110,-86,2,-86),8/24);
  assert.equal(cameraReach(-86,1,-86,-110,2,-110),2/24);
  assert.equal(cameraReach(-110,1,-99,-86,2,-99),8/24);
  assert.equal(cameraReach(-110,1,-110,-110,3,-110),1);
  assert.equal(cameraReach(-108,1,-103,-98,2,-113),1);
  assert.equal(cameraReach(-110,8,-110,-86,11,-86),1);
});

test("a raised facade leaves a low camera clear and stops a climb into the building",()=>{
  const {add,cameraReach}=obstacles();
  add(-11,0,6,6,10,4).overhang=0;
  assert.equal(cameraReach(-20,1,0,-10,3,0),1);
  assert.equal(cameraReach(-20,1,0,-10,6,0),.5);
  assert.equal(cameraReach(-20,1,0,-4,13,0),5/16);
});

test("the street camera renders outside the house and restores the exact orbit afterwards",()=>{
  const {add,cameraReach}=obstacles();
  add(-2678.6,-183.185,14,15,7).overhang=-1.75;
  const camera=new T.PerspectiveCamera(53,1.25,.55,500);
  const rig=new T.Group();
  rig.position.set(-2678.6*scale,.127*scale,-198.225*scale);
  const target=rig.position.clone().add(new T.Vector3(0,.35,0));
  camera.position.copy(target).add(new T.Vector3(-.77,2.19,8.4).multiplyScalar(scale));
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const view=garageCamera(camera,target,roadBodies.integra);
  const start=camera.position.clone(),orientation=camera.quaternion.clone();
  const lens=camera.projectionMatrix.clone();
  view.frame(rig,undefined,cameraReach);
  assert.ok(camera.position.z/scale< -193.4);
  assert.ok(camera.position.y>start.y);
  assert.ok(camera.zoom<1);
  view.restore();
  assert.ok(camera.position.equals(start) && camera.quaternion.equals(orientation));
  assert.ok(camera.projectionMatrix.equals(lens));
});

test("a close overhead view clears the porch roof but keeps every vehicle in front of the near plane",()=>{
  const {add,cameraReach}=obstacles();
  add(-2678.6,-183.185,14,15,7).overhang=-1.75;
  for(const body of Object.values(roadBodies)){
    const camera=new T.PerspectiveCamera(53,1.25,.55,500);
    const rig=new T.Group();
    rig.position.set(-2678.6*scale,.127*scale,-193.28*scale);
    const target=rig.position.clone().add(new T.Vector3(0,.35,0));
    camera.position.copy(target).add(new T.Vector3(-.77,2.19,8.4).multiplyScalar(scale));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const lens=camera.projectionMatrix.clone();
    const view=garageCamera(camera,target,body);
    view.frame(rig,undefined,cameraReach);
    const ground=rig.position.y+vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
    const roof=new T.Vector3(target.x,ground+2.9*scale,target.z+1.5*scale);
    assert.ok(roof.project(camera).z< -1);
    for(const x of [-.5,.5])for(const z of [-.5,.5]){
      const high=new T.Vector3(target.x+x*body.width*scale,
        ground+(body.height+.2)*scale,target.z+z*body.length*scale);
      assert.ok(high.project(camera).z> -1);
    }
    view.restore();
    assert.equal(camera.near,.55);
    assert.ok(camera.projectionMatrix.equals(lens));
  }
});
