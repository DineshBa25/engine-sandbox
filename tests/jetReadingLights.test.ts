import assert from "node:assert/strict";
import test from "node:test";
import {Euler,PerspectiveCamera,Ray,Vector3} from "three";
import {changeLamp,hitLamp,lampBit,lampX,panel,readingView,seatBank} from "../src/aircraft/jet/readingLights";
import {cabinRows} from "../src/aircraft/jet/shape";
import {jetFlight,sticks,advanceJet} from "../src/aircraft/jet/flight";
import {hitReadingKey,passengerEye,screenAngles} from "../src/aircraft/jet/seatback";

const seats=["10A","10F","24A","24F"] as const;

test("twelve independent reading switches follow the passenger rows and leave guidance unchanged",()=>{
  const s=jetFlight("gannet");
  for(const seat of seats){
    const column=seat.endsWith("A") ? 0:2;
    assert.ok(changeLamp(s,seat));
    assert.equal(s.reading,lampBit(seatBank(seat),column));
    assert.ok(changeLamp(s,seat));
    assert.equal(s.reading,0);
  }
  for(const seat of seats)for(let i=0;i<3;i++)assert.ok(changeLamp(s,seat,i));
  assert.equal(s.reading,4095);
  advanceJet(s,sticks(),45);
  assert.equal(s.reading,4095);
  assert.ok(s.auto);
  assert.equal(changeLamp(s,"Galley"),false);
  assert.equal(changeLamp(s,"Aisle"),false);
  assert.equal(jetFlight("stand").reading,0);
});

test("from both window sides each overhead lens and letter select their own seat, away from the nozzles",()=>{
  for(const seat of seats){
    const {eye}=readingView(seat,2,460,false,false);
    const side=seat.endsWith("A") ? 1:-1;
    for(let i=0;i<3;i++){
      const x=cabinRows[parseInt(seat)-1]+panel.x+side*lampX(i);
      const ray=(z:number)=>new Ray(new Vector3(...eye),new Vector3(x,panel.y-.005,side*(panel.z+z)).sub(new Vector3(...eye)).normalize());
      assert.equal(hitLamp(ray(panel.key),seat),i);
      assert.equal(hitLamp(ray(panel.light),seat),i);
      assert.equal(hitLamp(ray(.108),seat),undefined);
    }
  }
});

test("seatback light key stays above camera controls and never catches a tap on the map",()=>{
  for(const seat of seats)for(const [w,h] of [[320,480],[568,320],[390,844],[768,1024],[1366,768]])for(const hangar of [true,false]){
    const height=hangar ? h-(w<375 || h<581 ? 44:56):h;
    const camera=new PerspectiveCamera(45,w/height,.018,100);
    const [yaw,tilt,field]=screenAngles(camera.aspect,height,hangar,w<460);
    camera.position.set(...passengerEye(seat));
    camera.fov=field;
    camera.quaternion.setFromEuler(new Euler(tilt,Math.PI/2+yaw,0,"YXZ"));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const key=new Vector3(cabinRows[parseInt(seat)-2]+.44,4.026,camera.position.z);
    const ray=(target:Vector3)=>new Ray(camera.position,target.clone().sub(camera.position).normalize());
    assert.ok(hitReadingKey(ray(key),seat));
    assert.equal(hitReadingKey(ray(key.clone().add(new Vector3(0,.086,0))),seat),false);
    const y=height*(1-key.project(camera).y)/2;
    assert.ok(y<height-(hangar && height>=540 ? 146:100));
  }
});
