import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {parkedShadows} from "../src/components/powertrain/parkedShadows";

test("walking away can skip the car behind the viewer, but preserves a shadow cast into view",()=>{
  const sun=new T.DirectionalLight(),rig=new T.Group();
  const camera=new T.PerspectiveCamera(72,1,.55,500);
  const part=new T.Mesh(new T.BoxGeometry(2,1,2)),trim=new T.Mesh(part.geometry);
  part.castShadow=true;
  rig.add(part,trim);
  const shadows=parkedShadows(sun);
  sun.target.position.set(-4112,17,1590);
  camera.position.copy(sun.target.position);
  rig.position.copy(camera.position);
  rig.position.z+=4;
  function render(expected:boolean){
    shadows.limit(rig,camera);
    assert.equal(part.castShadow,expected);
    assert.equal(part.visible,true);
    shadows.restore();
    assert.ok(part.castShadow && !trim.castShadow);
  }
  sun.position.copy(sun.target.position).add(new T.Vector3(-9,18,-8));
  render(false);
  // Moving the sun behind the car at a steep angle still misses the view.
  sun.position.z=sun.target.position.z+8;
  render(false);
  // Low light along the line of sight throws the shadow into the frame.
  sun.position.copy(sun.target.position).add(new T.Vector3(0,1,10));
  render(true);
  sun.position.z=sun.target.position.z-8;
  camera.rotation.y=Math.PI;
  render(true);
  // Swing the part into the shot and then out again without a draw in between.
  camera.rotation.y=0;
  part.position.z=-6;
  render(true);
  part.position.z=0;
  render(false);
});

test("a grazing filtered shadow survives the edge of the walking view",()=>{
  const rig=new T.Group(),sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera(90,1,.1,100);
  sun.position.set(-1,2,0);
  const part=new T.Mesh(new T.BoxGeometry(2,1,2));
  part.castShadow=true;
  rig.add(part);
  const shadows=parkedShadows(sun);
  rig.position.set(7.15,0,-5);
  shadows.limit(rig,camera);
  assert.equal(part.castShadow,true);
  shadows.restore();
  rig.position.x+=1;
  shadows.limit(rig,camera);
  assert.equal(part.castShadow,false);
  shadows.restore();
  camera.aspect=2;
  camera.updateProjectionMatrix();
  shadows.limit(rig,camera);
  assert.equal(part.castShadow,true);
  shadows.restore();
});
