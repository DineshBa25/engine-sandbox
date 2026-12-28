import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {model} from "../src/city/harbor/model";
import {controls} from "../src/aircraft/jet/yoke";
import {pressWheel,wheelSide,wheelLimit,stationZ} from "../src/aircraft/jet/controlWheel";
import {pilotEye} from "../src/aircraft/jet/shape";
import {jetFlight} from "../src/aircraft/jet/flight";
import {applyJetSwitch} from "../src/aircraft/jet/inputs";
import {spoilerMix} from "../src/aircraft/jet/spoilerMix";

function fixture(){
  const root=new T.Group();
  const deck=controls(root,model(),new T.MeshBasicMaterial({side:T.DoubleSide}),new T.MeshBasicMaterial());
  const s=jetFlight();
  function draw(){deck.update(s,0);root.updateMatrixWorld();}
  draw();
  return {s,draw,pair:deck.pair};
}

test("both wheels clear the seats and leave the primary screen in sight throughout combined travel",()=>{
  const {s,draw,pair}=fixture();
  let margin=1;
  const v=new T.Vector3();
  // Plane through the eye and the lower edge of the installed display.
  const lower=new T.Vector3(.028,-.239/2,0).applyAxisAngle(new T.Vector3(0,0,1),.19);
  lower.x-=15.874;lower.y+=3.686;
  const slope=(pilotEye[1]-lower.y)/(pilotEye[0]-lower.x);
  for(const pitch of [-1,0,1])for(let roll=-8;roll<=8;roll++){
    s.elevator=pitch;s.aileron=roll/8;
    draw();
    for(const seat of [0,1] as const){
      const {wheel}=pair[seat];
      assert.equal(wheel.rotation.x,-s.aileron*wheelLimit);
      assert.equal(wheel.parent!.rotation.z,pair[0].wheel.parent!.rotation.z);
      const bounds=new T.Box3().setFromObject(wheel,true);
      assert.ok(bounds.max.x< -15.106 && bounds.min.x> -15.73);
      assert.ok(bounds.min.z>stationZ*wheelSide(seat)-.22 && bounds.max.z<stationZ*wheelSide(seat)+.22);
      wheel.traverse(obj=>{
        if(!(obj instanceof T.Mesh))return;
        const pos=obj.geometry.getAttribute("position");
        for(let k=0;k<pos.count;k++){
          v.fromBufferAttribute(pos,k).applyMatrix4(obj.matrixWorld);
          margin=Math.min(margin,pilotEye[1]+(v.x-pilotEye[0])*slope-v.y);
        }
      });
    }
  }
  assert.ok(margin>.005,"sight line margin "+margin+" m");
});

test("the outboard grip and the three reminder drums remain pickable at either seat and during a turn",()=>{
  const {s,draw,pair}=fixture();
  s.elevator=.8;s.aileron=-.75;
  draw();
  for(const seat of [0,1] as const){
    const {wheel,pick}=pair[seat],side=wheelSide(seat);
    function ray(y:number,z:number){
      const at=wheel.localToWorld(new T.Vector3(.17,y,z));
      const dir=new T.Vector3(-1,0,0).transformDirection(wheel.matrixWorld);
      return new T.Raycaster(at,dir);
    }
    assert.equal(pick(ray(-.04,0)),"checklist");
    assert.equal(pick(ray(.058,side*.143)),"switches");
    assert.equal(pick(ray(.058,side*.143),"switches"),"down");
    assert.equal(pick(ray(.031,side*.143),"switches"),"up");
    assert.equal(pick(ray(.011,side*.09),"switches"),"disconnect");
    for(const i of [0,1,2]){
      const r=ray(.042,-side*.142+(1-i)*.015);
      assert.equal(pick(r),"memory");
      assert.equal(pick(r,"memory"),i);
    }
  }
});

test("memory changes leave guidance alone and paired trim switches spring back independently",()=>{
  const {s,draw,pair}=fixture();
  s.auto=true;
  for(let i=0;i<3;i++)pressWheel(s,1,2);
  assert.deepEqual(s.wheels[1].digits,[7,3,1]);
  assert.deepEqual(s.wheels[0].digits,[7,3,8]);
  assert.ok(s.auto);
  pressWheel(s,0,"disconnect");
  assert.equal(s.auto,false);
  const angle=(index:number)=>pair[index].wheel.getObjectByName("Stabilizer trim switches")!.rotation.z;
  assert.ok(applyJetSwitch(s,"BracketRight",true));
  draw();
  assert.equal(s.trim,.5);
  assert.ok(angle(1)<0 && !angle(0));
  s.elapsed+=.4;draw();
  assert.ok(!angle(1));
  assert.ok(applyJetSwitch(s,"BracketLeft"));
  draw();
  assert.equal(s.trim,0);
  assert.ok(angle(0)>0 && !angle(1));
  s.trim=-6;
  assert.ok(!applyJetSwitch(s,"BracketLeft",true));
  assert.equal(s.wheels[1].trimAt,0);
});

test("the roll mixer starts just beyond ten degrees of wheel travel",()=>{
  const bank=(degrees:number)=>spoilerMix({spoilers:0,aileron:degrees*Math.PI/180/wheelLimit});
  assert.equal(bank(10).right,0);
  assert.equal(bank(-10).left,0);
  assert.ok(bank(10.1).right>0 && bank(-10.1).left>0);
});
