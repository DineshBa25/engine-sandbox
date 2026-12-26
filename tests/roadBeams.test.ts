import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {distribution,roadBeams} from "../src/components/powertrain/roadBeams";
import {unitsPerMetre as scale} from "../src/components/powertrain/layout";
import {lampLayout} from "../src/city/fleet/lamps";
import {obstacles,home} from "../src/city/plan";
import {weatherFront} from "../src/city/weather/conditions";
import {reflections} from "../src/city/weather/reflections";
import {scenery} from "../src/city/scenery";

test("a pair of separate near-field cores merges down the road below the cutoff",()=>{
  for(const kind of ["integra","sierra"] as const) {
    const {frontZ}=lampLayout(kind);
    const sum=(x:number,d:number)=>distribution((x-frontZ)/d,-.07)+distribution((x+frontZ)/d,-.07);
    assert.ok(sum(frontZ,3)>1.5*sum(0,3));
    assert.ok(sum(0,22)>sum(frontZ,22));
  }
  assert.equal(distribution(-.1,0),0);
  assert.ok(distribution(.2,0)>0);
  assert.equal(distribution(.2,.03),0);
});

test("body pitch, a wall in one beam and reversed steering axes preserve lamp separation",()=>{
  const scene=new T.Scene(),rig=new T.Group(),walls=obstacles();
  const lights=roadBeams(scene,"integra");
  const [a,b,c,d]=lights.root.children.filter(n=>n instanceof T.SpotLight);
  assert.equal(a.map,c.map);
  const rigWidth=lampLayout("integra").frontZ;
  walls.add(-5,-rigWidth,.1,1,3);
  lights.update(rig,1,false,false,walls.beamReach);
  assert.ok(a.distance<4*scale && c.distance===49*scale);
  assert.ok(a.intensity>0 && c.intensity===a.intensity);
  const dim=b.color.r;
  lights.update(rig,1,true,false,walls.beamReach);
  assert.ok(b.color.r>dim*5 && d.color.r===b.color.r);
  const dark=b.color.b;
  rig.rotation.y=Math.PI/2;
  rig.userData.pitch=.12;
  lights.update(rig,0,true,true,walls.beamReach);
  assert.equal(a.intensity,0);
  assert.ok(b.color.b>dark*10);
  const left=c.getWorldPosition(new T.Vector3()),right=a.getWorldPosition(new T.Vector3());
  assert.ok(Math.abs(left.x-right.x-2*scale*rigWidth)<1e-6);
  assert.ok(left.y>b.getWorldPosition(new T.Vector3()).y);
  lights.dispose();
  assert.equal(scene.children.length,0);
});

test("wet glints track each actual housing, including the Sierra's asymmetric overhangs",t=>{
  const document=globalThis.document;
  t.after(()=>Object.assign(globalThis,{document}));
  const brush=new Proxy({},{get:()=>()=>brush});
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})}});
  const world=new T.Group();
  const glints=reflections(scenery(world,{value:1},weatherFront("Rain")));
  const mesh=world.getObjectByName("Wet asphalt glints") as T.InstancedMesh;
  const m=new T.Matrix4();
  for(const kind of ["integra","sierra"] as const) {
    const l=lampLayout(kind);
    const p={...home.truck,x:0,z:0,heading:Math.PI/2};
    glints(p,0,[],p,{kind,brake:true});
    for(let i=0;i<4;i++) {
      mesh.getMatrixAt(i,m);
      const v=new T.Vector3().setFromMatrixPosition(m);
      const sign=i<2 ? -1:1;
      const expected=i%2 ? [-l.backZ*sign,l.backY,l.back] : [-l.frontZ*sign,l.frontY,-l.front];
      assert.ok(v.distanceTo(new T.Vector3(...expected))<1e-5);
    }
  }
});
