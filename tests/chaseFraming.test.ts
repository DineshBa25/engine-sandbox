import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { roadBodies } from "../src/city/fleet/specs";
import { integraLayout, vehicleLayout, unitsPerMetre } from "../src/components/powertrain/layout";
import { frameDrive } from "../src/components/powertrain/studio";
import { chaseSlope, fitChase } from "../src/components/powertrain/chaseFraming";

test("the default chase keeps roofs, rear tires and bumpers between toolbar and controls", () => {
  for (const [key, body] of Object.entries(roadBodies)) {
    const layout = key === "sierra" ? vehicleLayout : key === "integra" ? integraLayout :
      { ...integraLayout, dimensions: body };
    for (const [w,h,top] of [[320,386,236],[320,474,324],[400,226,124],[568,226,124],[480,205,103],[844,295,245]]) {
      const camera = new PerspectiveCamera(34, w/h);
      const orbit = new OrbitControls(camera);
      const rig = new Group();
      rig.position.set(202,-.25,87);
      rig.rotation.y = -.89;
      frameDrive(camera, orbit, rig, layout);
      const eye = camera.position.clone(), orientation = camera.quaternion.clone();
      fitChase(camera,w,h,top);
      camera.updateMatrixWorld();
      assert.ok(eye.equals(camera.position) && orientation.equals(camera.quaternion));
      for (const side of [-1,1]) {
        const points = [[-.25,body.height],[.31,0],[.5,.13]];
        for (const [x,y] of points) {
          const corner = new Vector3(layout.chassisFrameCenterX + x*body.length*unitsPerMetre,
            layout.wheelCenterY-layout.rollingRadius + y*unitsPerMetre, side*body.width*unitsPerMetre/2);
          const ndc = rig.localToWorld(corner).project(camera);
          const screen = h*(1-ndc.y)/2;
          assert.ok(screen >= 40 && screen <= top-4, key + " " + [w,h,x,screen]);
          assert.ok(Math.abs(ndc.x*w/2) < .18*h);
        }
      }
    }
  }
});

test("the rear camera follows a sustained slope and keeps the chosen orbit radius",()=>{
  const camera=new PerspectiveCamera(53,400/320);
  const orbit=new OrbitControls(camera);
  const rig=new Group();
  rig.position.set(45,11,77);
  rig.rotation.y=-Math.PI/2;
  const follow=chaseSlope(camera.position,orbit.target,rig.quaternion);
  frameDrive(camera,orbit,rig,integraLayout);
  const original=camera.position.clone();
  const radius=original.distanceTo(orbit.target);
  follow(-.12);
  assert.ok(camera.position.y<original.y-4);
  assert.ok(Math.abs(camera.position.distanceTo(orbit.target)-radius)<1e-8);
  const climbing=camera.position.y;
  follow(.12,1/60);
  assert.ok(camera.position.y>climbing && camera.position.y<original.y);
  for(let i=0;i<120;i++)follow(.12,1/60);
  assert.ok(camera.position.y>original.y+4);
  for(let i=0;i<120;i++)follow(0,1/60);
  assert.ok(camera.position.distanceTo(original)<.01);
  // Arbitrary new orbit and zoom. Clamp steep inclines and avoid accumulating tilt on resets.
  const chosen=new Vector3(-4,5,8);
  camera.position.copy(orbit.target).add(chosen);
  follow(-.5);
  const tilted=camera.position.clone();
  assert.ok(Math.abs(camera.position.distanceTo(orbit.target)-chosen.length())<1e-8);
  camera.position.copy(orbit.target).add(chosen);
  follow(-.16);
  assert.ok(camera.position.distanceTo(tilted)<1e-8);
});

test("road direction ahead stays below the speed strip on a climb in the short chase view",()=>{
  const rig=new Group();
  for (const [w,h,top] of [[400,320,219],[320,480,331],[568,320,219]]) {
    const camera=new PerspectiveCamera(53,w/h);
    const orbit=new OrbitControls(camera);
    const follow=chaseSlope(camera.position,orbit.target,rig.quaternion);
    for (const pitch of [-.12,0,.12]) {
      frameDrive(camera,orbit,rig,integraLayout);
      follow(pitch);
      orbit.update();
      fitChase(camera,w,h,top);
      camera.updateMatrixWorld();
      const point=new Vector3(-1,0,0).applyAxisAngle(new Vector3(0,0,1),pitch)
        .multiplyScalar(unitsPerMetre*120).add(orbit.target).project(camera);
      const y=h*(1-point.y)/2;
      assert.ok(y>50 && y<top-80,[w,h,pitch,y].join(" "));
    }
  }
});

test("changing control height preserves zoom and restores the original projection exactly", () => {
  const camera = new PerspectiveCamera(53,568/226);
  camera.zoom = 1.17;
  camera.updateProjectionMatrix();
  const original = camera.projectionMatrix.clone();
  fitChase(camera,568,226,124);
  const offset = camera.projectionMatrix.clone();
  assert.equal(camera.zoom,1.17);
  assert.ok(!offset.equals(original));
  fitChase(camera,568,226,124);
  assert.ok(offset.equals(camera.projectionMatrix));
  fitChase(camera,568,226,201);
  assert.ok(original.equals(camera.projectionMatrix));
  fitChase(camera,568,226,124);
  fitChase(camera,0,0,0);
  assert.ok(original.equals(camera.projectionMatrix));
});
