import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, Mesh, PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createIntegra } from "../src/components/powertrain/integra";
import { integraLayout, unitsPerMetre } from "../src/components/powertrain/layout";
import { frameVehicle, viewpoints } from "../src/components/powertrain/studio";
import { fitParked, parkedExtent } from "../src/components/powertrain/studioFraming";
import { createTestCar } from "../src/components/powertrain/testCar";

test("studio presets keep the five manual cars clear of the shifter, toolbar and camera row",()=>{
  const rig=new Group();
  const point=new Vector3();
  for(const kind of ["integra","miata","mustang","mini","carrera"] as const) {
    const {root,layout}=kind==="integra" ? {root:createIntegra().root,layout:integraLayout}:createTestCar(kind,"");
    if(kind==="integra") {
      root.scale.setScalar(unitsPerMetre);
      root.position.y=layout.wheelCenterY-layout.rollingRadius;
    }
    root.updateMatrixWorld(true);
    // CSS coordinates in the vehicle canvas, after the header and telemetry.
    for(const [w,h,top,bar,right,keys] of [
      [400,192,42,148,106,72],[320,352,82,274,192,212],
      [568,232,39,188,106,109],[390,590,130,504,204,446],
    ]) {
      for(const name of Object.keys(viewpoints) as Array<keyof typeof viewpoints>) {
        const camera=new PerspectiveCamera(29,w/h,.1,1000);
        const orbit=new OrbitControls(camera);
        frameVehicle(camera,orbit,rig,name,layout);
        const position=camera.position.clone();
        fitParked(camera,parkedExtent(camera,layout),w,h,top,bar,right,keys);
        assert.deepEqual(camera.position,position);
        const tag=kind+" "+name+" "+w;
        const scale=camera.projectionMatrix.elements[5]*Math.tan(29*Math.PI/360);
        assert.ok(scale>.58 && scale<=1.001,tag+" scale "+scale);
        let clearance=Infinity;
        root.traverse(obj=>{
          if(!(obj instanceof Mesh))return;
          const a=obj.geometry.attributes.position;
          for(let i=0;i<a.count;i+=5) {
            point.fromBufferAttribute(a,i).applyMatrix4(obj.matrixWorld).project(camera);
            const x=w*(1+point.x)*.5,y=h*(1-point.y)*.5;
            clearance=Math.min(clearance,x,w-x,y-top,bar-y,Math.max(x-right,keys-y));
          }
        });
        assert.ok(clearance>0 && Number.isFinite(clearance),tag+" clearance "+clearance);
      }
    }
  }
});
