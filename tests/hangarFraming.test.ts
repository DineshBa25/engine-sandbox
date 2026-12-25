import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { fitHangar, hangarDistance } from "../src/aircraft/hangarFraming";

const landmarks = [
  [-2.68,1.18,0], [-1.56,0,0], [.81,2.37,0], [5.92,2.72,0], [6.09,2.66,0],
  ...[-1,1].flatMap(s=>[[.32,0,1.27*s],[-.19,2.22,5.32*s],[1.04,2.22,5.5*s],[5.81,1.26,1.71*s]]),
];

for (const view of ["side","exterior"] as const) {
  test("the Skyhawk "+view+" keeps its tires, wingtips and fin clear of the hangar tools", () => {
    const target = view==="side" ? new Vector3(1.88,1.35,0) : new Vector3(1.57,1.31,0);
    for(const [w,h,top,bottom] of [
      [320,199,79,158],[320,287,79,246],[400,147,42,106],[568,147,39,106],
      [390,514,130,452],[768,740,129,675],[1024,470,116,399],[1366,531,109,452],
    ]) {
      const camera = new PerspectiveCamera(32,w/h);
      const offset = view==="side" ? new Vector3(0,.025,1) : new Vector3(-.78,.087,1);
      camera.position.copy(offset.setLength(hangarDistance(view,w/h))).add(target);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const pose = camera.matrixWorld.clone();
      const normal = camera.projectionMatrix.clone();
      fitHangar(camera,view,w,h,top,bottom);
      assert.ok(camera.matrixWorld.equals(pose));
      for (const part of landmarks) {
        const p = new Vector3(...part).project(camera);
        const y = h*(1-p.y)/2;
        assert.ok(y >= top+4 && y <= bottom-4 && Math.abs(p.x)<.96, [w,h,part,p.x,y].join(" "));
      }
      if (w===390 || w===1366) assert.ok(camera.projectionMatrix.equals(normal));
      fitHangar(camera,view,w,h,0,h);
      assert.ok(camera.projectionMatrix.equals(normal));
    }
  });
}

test("rotating preserves the ratio of a manual orbit distance to the reset distance", () => {
  for (const view of ["exterior","side"] as const) {
    let aspect = 320/199;
    let distance = .7*hangarDistance(view,aspect);
    for(const target of [320/287,390/514,568/147,320/199]) {
      distance *= hangarDistance(view,target)/hangarDistance(view,aspect);
      assert.ok(Math.abs(distance/hangarDistance(view,target)-.7)<1e-6);
      aspect = target;
    }
  }
});

test("the parked jet fits between flight actions and cameras without moving its orbit", () => {
  const parts = [[-18.73,3.06,0],[-13.93,0,.24],[17.72,12.55,0],[20.3,12.55,0],
    ...[-1,1].flatMap(s=>[[1.67,0,3.15*s],[5.48,6.41,17.9*s],[19.66,5.36,7.18*s]])];
  for (const [w,h,top,bottom] of [
    [320,246,42,204], [400,139,42,97], [499,139,39,97], [568,191,39,150],
    [390,567,130,505], [711,333,129,271], [1366,588,116,509],
  ]) {
    const narrow = Math.min(1,(w/h)/1.59), zoom = Math.max(narrow,.64);
    const camera = new PerspectiveCamera(2*Math.atan(Math.tan(Math.PI/9)/zoom)*180/Math.PI,w/h);
    const target = new Vector3(0,4.26,0);
    camera.position.set(-26,3.5,29).multiplyScalar(zoom/narrow).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const normal = camera.projectionMatrix.clone();
    const pose = camera.matrixWorld.clone();
    fitHangar(camera,"jet",w,h,top,bottom);
    assert.ok(camera.matrixWorld.equals(pose));
    for (const part of parts) {
      const p = new Vector3(...part).project(camera);
      const y = h*(1-p.y)/2;
      assert.ok(y>=top+4 && y<=bottom-4 && Math.abs(p.x)<1-8/w, [w,h,part,p.x,y].join(" "));
    }
    if (w===390 || w===1366) assert.ok(camera.projectionMatrix.equals(normal));
    fitHangar(camera,"jet",w,h,0,h);
    // Three recomputes aspect as (width*scale)/(height*scale).
    assert.ok(!camera.view?.enabled);
    assert.ok(camera.projectionMatrix.elements.every((v,i)=>Math.abs(v-normal.elements[i])<1e-12));
  }
});
