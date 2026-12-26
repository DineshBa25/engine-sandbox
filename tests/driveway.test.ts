import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {roadBodies} from "../src/city/fleet/specs";
import {frameDrive} from "../src/components/powertrain/studio";
import {fitChase} from "../src/components/powertrain/chaseFraming";
import {integraLayout,vehicleLayout,unitsPerMetre as scale} from "../src/components/powertrain/layout";
import {homeAccess} from "../src/city/architecture/homeAccess";
import {garageCamera} from "../src/city/parking/camera";

function driveway(side:number,v:number){
  const bay=homeAccess().opening(-2669.1,-190.225,side,true);
  const rig=new T.Group(),camera=new T.PerspectiveCamera(53,1.25,.55,500);
  rig.position.set(bay.x*scale,.127*scale,(bay.z+v*side)*scale);
  const target=rig.position.clone().add(new T.Vector3(0,.35,0));
  const view=garageCamera(camera,target,roadBodies.integra);
  function eye(lateral:number,distance:number){
    camera.position.set((bay.x+lateral)*scale,target.y+2.19*scale,(bay.z+distance*side)*scale);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  return {rig,camera,bay,target,view,eye};
}

test("outbound chase clears both residential garage roofs and restores the chosen orbit",()=>{
  for(const side of [-1,1])for(const v of [2.81,4,6,8,10,12])for(const travel of [0,.4,1]){
    const {bay,camera,rig,view,eye,target}=driveway(side,v);
    bay.travel=travel;
    eye(.77,v-(v<=8 ? 8.4:13.2));
    const start=camera.position.clone(),orientation=camera.quaternion.clone();
    const projection=camera.projectionMatrix.clone();
    view.frame(rig,bay);
    const gap=(camera.position.z/scale-bay.z)*side;
    assert.ok(gap>=.55,"lens behind the garage trim at "+v+" m");
    assert.ok(camera.position.distanceTo(target)/scale>=5.2);
    const screen=target.clone().project(camera);
    assert.ok(Math.abs(screen.x)<1e-8 && Math.abs(screen.y)<1e-8);
    view.restore();
    assert.ok(camera.position.equals(start) && camera.quaternion.equals(orientation));
    assert.ok(camera.projectionMatrix.equals(projection) && camera.zoom===1);
  }
});

test("a clear driveway view keeps the manual orbit, close zoom and approach unchanged",()=>{
  for(const side of [-1,1]){
    const {bay,camera,rig,view,eye}=driveway(side,8);
    for(const [x,v] of [[.7,16],[0,3.1],[8,-2],[10,8]]){
      eye(x,v);
      const start=camera.position.clone(),orientation=camera.quaternion.clone();
      view.frame(rig,bay);
      assert.ok(camera.position.equals(start) && camera.quaternion.equals(orientation));
      view.restore();
    }
  }
});

test("inside the bay the camera still fits underneath the tracks, with either shutter state",()=>{
  for(const side of [-1,1])for(const travel of [0,1]){
    const {bay,camera,rig,view,eye}=driveway(side,-4);
    bay.travel=travel;
    eye(1,-10);
    const start=camera.position.clone();
    view.frame(rig,bay);
    const gap=(camera.position.z/scale-bay.z)*side;
    assert.ok(travel ? gap>0 : gap<0 && gap>-1);
    assert.ok(camera.position.y/scale<2.6);
    view.restore();
    assert.ok(camera.position.equals(start));
  }
});

test("every outbound vehicle fits between the instruments and touch controls",()=>{
  for(const [key,body] of Object.entries(roadBodies)){
    const layout=key==="sierra" ? vehicleLayout:key==="integra" ? integraLayout:{...integraLayout,dimensions:body};
    for(const [w,h,top] of [[320,480,329],[320,568,417],[390,844,672],[400,320,215],
      [568,320,215],[844,390,310],[768,1024,860],[1366,768,640]]){
      const {bay,camera,rig}=driveway(-1,8);
      const orbit=new OrbitControls(camera);
      camera.aspect=w/h;
      const view=garageCamera(camera,orbit.target,body);
      rig.rotation.y=-Math.PI/2;
      for(const v of [2.81,3.5,4,5,6,7,8,9,10,11,12,13,14]){
        rig.position.z=(bay.z-v)*scale;
        frameDrive(camera,orbit,rig,layout);
        fitChase(camera,w,h,top);
        camera.updateMatrixWorld();
        const projection=camera.projectionMatrix.clone();
        view.frame(rig,bay);
        for(const sign of [-1,1]){
          for(const [x,y] of [[-.25,body.height],[.31,0],[.5,.13]]){
            const corner=new T.Vector3(layout.chassisFrameCenterX+x*body.length*scale,
              layout.wheelCenterY-layout.rollingRadius+y*scale,sign*body.width*scale/2);
            const ndc=rig.localToWorld(corner).project(camera);
            const screen=h*(1-ndc.y)/2;
            assert.ok(screen>=40 && screen<=top-4,[key,w,h,v,screen].join(" "));
          }
        }
        view.restore();
        assert.ok(camera.projectionMatrix.equals(projection));
      }
    }
  }
});
