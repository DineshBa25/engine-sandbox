import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { roadBodies, type RoadModel } from "../src/city/fleet/specs";
import { parkingGuides } from "../src/components/powertrain/parkingGuides";
import { rearAlert, rearLensX } from "../src/components/powertrain/integra/rearView";
import { vehicleLayout, integraLayout, unitsPerMetre as scale } from "../src/components/powertrain/layout";
import { createTestCar } from "../src/components/powertrain/testCar";
import { roadPad } from "../src/controls/road";

test("parking guides start off, accept a saved boolean and ignore other stored values",t=>{
  const original=globalThis.localStorage;
  t.after(()=>Object.assign(globalThis,{localStorage:original}));
  for(const parkingGuides of [undefined,"true",null,1,false,true]){
    Object.assign(globalThis,{localStorage:{getItem:()=>JSON.stringify({parkingGuides})}});
    assert.equal(roadPad().parkingGuides(),parkingGuides===true);
  }
});

test("the full-screen guides track both bumper corners around the rear axle on every car",()=>{
  const up=new T.Vector3(0,1,0);
  const floor=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  for(const model of Object.keys(roadBodies) as RoadModel[]){
    const scene=new T.Scene();
    const incline=new T.Group();
    const layout=model==="sierra" ? vehicleLayout : model==="integra" ? integraLayout : createTestCar(model,"").layout;
    const update=parkingGuides(scene,model,layout.rearAxleX);
    const axle=layout.rearAxleX/scale;
    const lens=rearLensX(model);
    assert.ok(lens>axle);
    for(const side of [-1,1]){
      // A stopped taxi sits outside the straight strip but crosses the
      // inner corner of this model's arc, on either side of the vehicle.
      const taxi={kind:"prius" as const,x:lens+3.6,z:side*(roadBodies[model].width/2+1.3),heading:0};
      const near={cars:[],people:[],dogs:[],parked:[taxi]};
      const warning=(k:number)=>rearAlert(incline,model,near,k,axle);
      assert.equal(warning(0),undefined,model);
      assert.equal(warning(.21*side),undefined,model);
      assert.equal(warning(-.21*side),"Stop",model);
    }
    update(false,incline,0);
    assert.equal(scene.children.length,0);
    update(true,incline,0);
    const mesh=scene.children[0] as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
    assert.ok(mesh.visible && mesh.material.forceSinglePass && !mesh.material.depthTest);
    const vertices=mesh.geometry.getAttribute("position") as T.BufferAttribute;
    assert.equal(vertices.count,180);
    assert.equal(mesh.geometry.index!.count,468);
    for(const k of [0,.18,-.18]){
      update(true,incline,k);
      const version=vertices.version;
      incline.rotation.set(.06,-.3,.16);
      incline.position.set(150,-7,-42);
      update(true,incline,k);
      assert.ok(mesh.matrix.equals(incline.matrixWorld));
      assert.equal(vertices.version,version);
      let start=.65;
      for(const [band,end] of [1.4,2.9,5.6].entries()){
        for(const [side,sign] of [-1,1].entries()){
          const z=sign*roadBodies[model].width/2;
          for(const step of [0,6,12]){
            const distance=start+(end-start)*step/12;
            const expected=new T.Vector3(lens,0,z);
            if(k){
              const center=new T.Vector3(axle,0,-1/k);
              expected.sub(center).applyAxisAngle(up,k*distance).add(center);
            }else expected.x+=distance;
            const first=(2*band+side)*30+2*step;
            const middle=new T.Vector3().fromBufferAttribute(vertices,first)
              .lerp(new T.Vector3().fromBufferAttribute(vertices,first+1),.5);
            expected.multiplyScalar(scale);
            expected.y=floor;
            assert.ok(expected.distanceTo(middle)<1e-5,model);
          }
        }
        start=end;
      }
    }
    update(false,incline,0);
    assert.ok(!mesh.visible);
    update(true,incline,.2);
    assert.ok(mesh.visible && scene.children.length===1);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});
