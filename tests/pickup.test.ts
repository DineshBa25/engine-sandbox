// Run with: node_modules/.bin/esbuild tests/pickup.test.ts --bundle --platform=node | node
import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, InstancedMesh, Mesh, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { createPickup } from "../src/components/powertrain/pickup";
import { doorMotion } from "../src/components/powertrain/integra/hinges";
import { truckHandles } from "../src/components/powertrain/pickup/doors";
import { completeSierra } from "../src/components/powertrain/pickup/complete";
import { dashScreens, driverEye } from "../src/components/powertrain/pickup/dashboard";
import { paintwork } from "../src/city/fleet/controls";
import { rearView } from "../src/components/powertrain/integra/rearView";
import { unitsPerMetre } from "../src/components/powertrain/layout";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { vehicleLayout as layout } from "../src/components/powertrain/layout";
import { lowerEdge } from "../src/components/powertrain/pickup/panels";
import { front, rear, nose, tail, axleY } from "../src/components/powertrain/pickup/parts";
import { frameDrive, frameVehicle, viewpoints, type Viewpoint } from "../src/components/powertrain/studio";

test("the Sierra driver's sightlines reach the speed, gear, dial centres and navigation display",()=>{
  const {truck,detail,lamps}=createPickup();
  truck.updateMatrixWorld(true);
  const origin=new Vector3(...driverEye);
  for(const [x,y,z,w,h,angle] of Object.values(dashScreens)) {
    for(const u of [-.275,0,.275]) for(const v of [-.28,0,.28]) {
      const ray=new Vector3(x-h*v*Math.sin(angle),y+h*v*Math.cos(angle),z+w*u).sub(origin);
      const dist=ray.length();
      const blocker=new Raycaster(origin,ray.normalize(),0,dist-.001).intersectObject(truck,true)[0];
      assert.ok(!blocker,blocker?.object.name+" obscures the display at "+[u,v]);
    }
  }
  const rear=rearView({root:truck,detail,body:truck,m:lamps,sierra:true});
  const lenses=["LeftMirror","RightMirror"].map(name=>truck.getObjectByName(name) as Mesh);
  rear.show(true);
  for(const lens of lenses) assert.equal(lens.material.map,rear.texture);
  rear.dispose();
  for(const lens of lenses) assert.equal(lens.material,lamps.steel);
});

test("opening the Sierra doors clears the cabin but leaves solid rockers below the floor",()=>{
  const {truck}=createPickup();
  const move=doorMotion(truck)!;
  const mirror=truck.getObjectByName("LeftMirror")!;
  const closed=mirror.getWorldPosition(new Vector3());
  for(const open of [true,false]) {
    move(open,1);
    truck.updateMatrixWorld(true);
    assert.equal(mirror.getWorldPosition(new Vector3()).distanceTo(closed)>.3,open);
    for(const {name,side,x,span} of truckHandles) {
      const station=(x+.72*span)*unitsPerMetre;
      const hit=(y:number)=>new Raycaster(new Vector3(station,y,6*side),
        new Vector3(0,0,-side),0,2.56).intersectObject(truck,true)[0];
      assert.equal(hit(.05)?.object.name,open ? "Body_paint":name+"_paint",name);
      assert.equal(Boolean(hit(1.32)),!open,name);
      assert.equal(Boolean(hit(3.32)),!open,name);
    }
  }
});

test("the standalone Sierra retains tread, grille, steering and road-scale wheel positions",()=>{
  const truck=completeSierra();
  paintwork(truck,"1f467f");
  let grille=0,blocks=0,paints=0;
  truck.traverse(obj=>{
    if(obj instanceof InstancedMesh) {
      if(obj.parent?.name==="wheel") blocks+=obj.count;
      else grille+=obj.count;
    }
    if(obj instanceof Mesh && obj.material.name==="paint") {
      assert.equal(obj.material.color.getHex(),0x1f467f);
      paints++;
    }
  });
  assert.ok(paints && truck.getObjectByName("SteeringWheel"));
  assert.equal(blocks,4*4*72);
  assert.equal(grille,8*23);
  const hubs=truck.children.filter(c=>c.name==="wheel").map(w=>w.getWorldPosition(new Vector3()));
  assert.equal(hubs.length,4);
  for(const hub of hubs) {
    assert.ok(Math.abs(hub.y-layout.rollingRadius/unitsPerMetre)<.00001);
    assert.ok(Math.abs(hub.x-(hub.x<0 ? front:rear)/unitsPerMetre)<.00001);
  }
});

test("the stamped openings clear both tires, including the steering sweep", () => {
  for (const axle of [front, rear]) {
    for (const turn of axle === front ? [0, 15, 30, 45] : [0]) {
      const a = turn * Math.PI / 180;
      for (let deg = 0; deg < 360; deg++) {
        const t = deg * Math.PI / 180;
        const x = axle + Math.cos(t) * layout.rollingRadius * Math.cos(a) +
          layout.tireSectionHalfWidth * Math.sin(a);
        const y = axleY + Math.sin(t) * layout.rollingRadius;
        assert.ok(lowerEdge(x, axle) > y + 0.1);
      }
    }
  }
});

test("camera presets keep both bumpers and roof in view after driving and resizing", () => {
  const rig = new Group();
  rig.position.set(102, 0, -36);
  rig.rotation.y = 1.75;
  for (const aspect of [390 / 790, 1, 1280 / 656]) {
    const camera = new PerspectiveCamera(34, aspect, 0.1, 1000);
    const orbit = new OrbitControls(camera);
    for (const view of [...Object.keys(viewpoints), "Drive"]) {
      if (view === "Drive") frameDrive(camera, orbit, rig);
      else frameVehicle(camera, orbit, rig, view as Viewpoint);
      camera.updateMatrixWorld();
      for (const [x, y] of [[nose - 0.6, -1.8], [tail + 0.6, -1.8], [-1.48, 5.45], [7, 5.45],
        [front, axleY - layout.rollingRadius], [rear, axleY - layout.rollingRadius]]) {
        for (const z of [-4.65, 4.65]) {
          const p = rig.localToWorld(new Vector3(x, y, z)).project(camera);
          assert.ok(Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.83, view + " " + aspect);
        }
      }
    }
  }
});
