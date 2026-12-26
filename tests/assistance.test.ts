import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { guidePoint, left, right, observe, reverseLens } from "../src/components/powertrain/integra/assistance";
import type { Motorist } from "../src/city/mobility";
import { roadBodies, type RoadModel } from "../src/city/fleet/specs";
import { rearAlert, rearLensX } from "../src/components/powertrain/integra/rearView";
import { unitsPerMetre } from "../src/components/powertrain/layout";
import { axle } from "../src/components/powertrain/integra/surfaces";

for(const heading of [0,Math.PI*.5,-2.54]) {
  const car={x:-521,z:-994,heading};
  const c=Math.cos(heading),s=Math.sin(heading);
  const at=(x:number,z:number)=>({x:car.x+x*c-z*s,z:car.z+x*s+z*c});
  const nearby=(x:number,z:number,angle=Math.PI,speed=9)=>({
    id:1,responder:false,...at(x,z),heading:heading+angle,speed
  } as Motorist);
  const sense=(...cars:Motorist[])=>observe(car,{cars,people:[],dogs:[]},true);

  test("blind spots track both sides without warning about oncoming traffic at yaw "+heading,()=>{
    assert.equal(sense(nearby(1,3)).blind,left);
    assert.equal(sense(nearby(1,3),nearby(4,-3)).blind,left|right);
    assert.equal(sense(nearby(1,3,0),nearby(-6,-3),nearby(14,3),nearby(1,7)).blind,0);
  });
  test("reverse alerts use the whole vehicle including stopped buses at yaw "+heading,()=>{
    const bus=(x:number,z:number,angle=-Math.PI/2)=>({...nearby(x,z,angle,0),bus:{elapsed:1}});
    assert.deepEqual(sense(bus(3.9,3.8)),{blind:0,cross:0,close:true});
    assert.equal(sense(bus(4.74,-4.62)).close,true);
    const rig=new T.Group();
    rig.rotation.y=-heading;
    const crossing=nearby(4,8,-Math.PI/2);
    const near={cars:[crossing],dogs:[],people:[]};
    rig.position.set(car.x*unitsPerMetre,0,car.z*unitsPerMetre);
    assert.equal(rearAlert(rig,"integra"),undefined);
    assert.equal(rearAlert(rig,"miata",near),"Cross");
    near.cars.push(bus(3.9,3.8));
    assert.equal(rearAlert(rig,"sierra",near),"Stop");
    assert.equal(sense(bus(3.9,5.01)).close,false);
    assert.deepEqual(observe(car,{...near,height:-3.2},true),{blind:0,cross:0,close:false});
    assert.deepEqual(observe(car,{...near,height:3.2},true),{blind:0,cross:0,close:false});
    // A rotated bus can overlap on both car axes and still miss the corner.
    assert.equal(sense(bus(6.7,3.1,-Math.PI/4)).close,false);
    assert.equal(sense(bus(6.7,3.1,Math.PI/4)).close,true);
    const blocked={cars:[bus(3.9,3.8)],people:[],dogs:[]};
    assert.deepEqual(observe(car,blocked,false),{blind:0,cross:0,close:false});
    for(const model of Object.keys(roadBodies) as RoadModel[]){
      const half=roadBodies[model].width/2;
      const bumper=rearLensX(model);
      const occupied=(x:number,z:number)=>observe(car,{...blocked,cars:[bus(x,z)]},true,bumper,half).close;
      for(const side of [-1,1]){
        assert.equal(occupied(bumper+1,side*(4+half-.02)),true,model);
        assert.equal(occupied(bumper+1,side*(4+half+.02)),false,model);
      }
      assert.equal(occupied(bumper+2.6+1.18,0),true,model);
      assert.equal(occupied(bumper+2.6+1.2,0),false,model);
    }
  });
  test("turning adds only the swept side to direct reverse warnings at yaw "+heading,()=>{
    const rig=new T.Group();
    rig.rotation.y=-heading;
    rig.position.set(car.x*unitsPerMetre,0,car.z*unitsPerMetre);
    for(const sign of [-1,1]){
      const k=-sign*.24;
      const taxi={...at(6,2.4*sign),kind:"prius" as const,heading};
      const near={cars:[],people:[],dogs:[],parked:[taxi]};
      assert.equal(rearAlert(rig,"integra",near,0),undefined);
      assert.equal(rearAlert(rig,"integra",near,k),"Stop");
      assert.equal(rearAlert(rig,"integra",near,-k),undefined);
      assert.equal(observe({...car,curvature:k},near,false).close,false);
      assert.equal(observe({...car,curvature:k},{...near,height:4,cars:[nearby(6,2.4*sign)],parked:[]},true).close,false);
      // Steering away must not hide a close obstacle directly behind us.
      assert.ok(observe({...car,curvature:k},{...near,parked:[],cars:[nearby(5,-sign*1.4)]},true).close);
      for(const key of ["people","dogs"]){
        const walker={cars:[],people:[],dogs:[],[key]:[at(4,1.8*sign)]};
        assert.equal(rearAlert(rig,"integra",walker),"Cross");
        assert.equal(rearAlert(rig,"integra",walker,k),"Stop");
        assert.equal(rearAlert(rig,"integra",walker,-k),"Cross");
      }
      for(const rotation of [0,.45,1.1,Math.PI/2]){
        const body=nearby(6,2.4*sign,rotation*sign,0);
        const active={cars:[body],people:[],dogs:[]};
        assert.equal(rearAlert(rig,"integra",active,k),"Stop");
        Object.assign(body,at(6,5.2*sign));
        assert.equal(rearAlert(rig,"integra",active,k),undefined);
      }
    }
  });
  test("reverse hazards distinguish approaching traffic, pedestrians and dogs at yaw "+heading,()=>{
    assert.equal(sense(nearby(4,8,-Math.PI/2)).cross,left);
    assert.equal(sense(nearby(6,-7,Math.PI/2)).cross,right);
    assert.equal(sense(nearby(5,8,Math.PI/2),nearby(11,-5,Math.PI/2),nearby(4,8,-Math.PI/2,.8)).cross,0);
    assert.ok(sense(nearby(5,0)).close);
    const behind={cars:[],people:[at(4,-2)],dogs:[at(3,.3)]};
    assert.deepEqual(observe(car,behind,true),{blind:0,cross:right,close:true});
    assert.deepEqual(observe(car,behind,false),{blind:0,cross:0,close:false});
  });
}
test("the overlay projects the swept bumper onto the mirrored reversing feed",()=>{
  const {fov,aspect,pitch,x,y}=reverseLens;
  const camera=new T.PerspectiveCamera(fov,aspect,.1,120);
  camera.rotation.set(-pitch,-Math.PI/2,0,"YXZ");
  camera.position.set(x,y,0);
  camera.updateMatrixWorld(true);
  for(const k of [-.19,0,.22]) for(const d of [1,2,4,5.6]) for(const side of [-.95,.95]) {
    const point=guidePoint(k,d,side);
    const wheel=new T.Vector3(x,0,side);
    if(!k) wheel.x+=d;
    else {
      const centre=new T.Vector3(axle,0,-1/k);
      wheel.sub(centre).applyAxisAngle(camera.up,k*d).add(centre);
    }
    const uv=wheel.project(camera);
    assert.ok(Math.abs(point.u-(1-uv.x)/2)<1e-6);
    assert.ok(Math.abs(point.v-(1-uv.y)/2)<1e-6);
  }
});
