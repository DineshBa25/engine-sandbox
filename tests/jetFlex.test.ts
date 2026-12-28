import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {model} from "../src/city/harbor/model";
import {advanceJet,jetFlight,sticks,type Jet} from "../src/aircraft/jet/flight";
import {rad} from "../src/aircraft/jet/engines";
import {wingSpar} from "../src/aircraft/jet/flex";
import {main,section,trailingEdge} from "../src/aircraft/jet/wing";
import {winglet} from "../src/aircraft/jet/winglet";

test("738 lift bends both wings on the roll, unloads the turning side and settles after landing",()=>{
  const s=jetFlight("departure"),c=sticks();
  assert.equal(s.leftWing.bend,0);
  advanceJet(s,c,18);
  assert.equal(s.height,0);
  assert.ok(s.rightWing.bend>.25 && s.rightWing.bend<.5);
  advanceJet(s,c,9);
  assert.ok(s.height>0 && Math.abs(s.leftWing.bend-1)<.06);
  assert.equal(s.leftWing.bend,s.rightWing.bend);
  advanceJet(s,c,260);
  assert.equal(s.leg,"Arrived");
  assert.ok(Math.abs(s.rightWing.bend)<.002 && Math.abs(s.leftWing.bend)<.002);

  for(const roll of [-1,1]){
    const jet=jetFlight("final");
    advanceJet(jet,{...c,roll},.6);
    assert.ok((jet.leftWing.bend-jet.rightWing.bend)*roll>.15);
  }
});

test("738 wing sections meet through loading and the winglet cant follows the tip",()=>{
  for(const side of [-1,1]){
    const root=new T.Group(),spar=wingSpar(root,model(),side),tip=spar.at(5);
    winglet(tip.parent,tip.fixed,side,new T.MeshBasicMaterial(),false);
    const update=spar.assemble(),s=jetFlight("runway");
    const surface=tip.parent.getObjectByName("Blended winglet") as T.Mesh;
    const positions=surface.geometry.getAttribute("position");
    const seam=new Map<number,T.Vector3>();
    for(let i=0;i<positions.count;i++){
      const p=new T.Vector3().fromBufferAttribute(positions,i);
      if(Math.abs(p.z-side*main[5][0])<1e-5)seam.set(i,p);
    }
    assert.ok(seam.size>30);
    for(const bend of [0,.34,1,1.42,-.25,0]){
      (side>0 ? s.leftWing:s.rightWing).bend=bend;
      update(s);
      root.updateMatrixWorld(true);
      for(let k=2;k<=4;k++)for(const sign of [-1,1]){
        const p=new T.Vector3(...section(main[k],.35,sign,false,side));
        const left=p.clone().applyMatrix4(spar.at(k-1).parent.matrixWorld);
        assert.ok(left.distanceTo(p.applyMatrix4(spar.at(k).parent.matrixWorld))<1e-6);
      }
      for(const [index,p] of seam){
        const a=new T.Vector3().fromBufferAttribute(positions,index).applyMatrix4(tip.parent.matrixWorld);
        assert.ok(a.distanceTo(p.clone().applyMatrix4(spar.at(4).parent.matrixWorld))<2e-6);
      }
      const point=(k:number)=>new T.Vector3(...section(main[k],0,0,false,side)).applyMatrix4(tip.parent.matrixWorld);
      const axis=point(10).sub(point(8));
      assert.ok(Math.abs(Math.atan2(side*axis.z,axis.y)/rad-(15-bend*9))<.001);
    }
  }
});

test("extended 738 spoiler rods keep their attachments while the wing flexes at fixed spoiler angle",()=>{
  for(const side of [-1,1]){
    const root=new T.Group(),b=model(),spar=wingSpar(root,b,side),s=jetFlight("runway");
    const controls:((s:Jet)=>void)[]=[];
    trailingEdge(root,b,side,false,controls,spar.at);
    const flex=spar.assemble();
    const rams=root.getObjectByName("Spoiler actuators") as T.InstancedMesh;
    const blade=spar.at(3).parent.getObjectByName("Flight spoiler")!;
    const matrix=new T.Matrix4(),inverse=new T.Matrix4();
    s.spoilers=.48;
    const pins:T.Vector3[]=[];
    for(const bend of [0,.6,1,1.4,0]){
      (side>0 ? s.leftWing:s.rightWing).bend=bend;
      flex(s);
      controls.forEach(place=>place(s));
      root.updateMatrixWorld(true);
      inverse.copy(blade.matrixWorld).invert();
      for(const i of [3,4]){
        rams.getMatrixAt(i*3+2,matrix);
        const pin=new T.Vector3(1,0,0).applyMatrix4(matrix).applyMatrix4(inverse);
        pins[i]??=pin;
        assert.ok(pin.distanceTo(pins[i])<.00001);
      }
    }
  }
});
