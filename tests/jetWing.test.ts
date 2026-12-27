import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {landingGear} from "../src/aircraft/jet/gear";
import {shell} from "../src/aircraft/jet/body";
import {mainWells} from "../src/aircraft/jet/mainWell";
import {model} from "../src/city/harbor/model";
import {leadingEdge} from "../src/aircraft/jet/leadingEdge";
import {flapNeedle,leadingLight} from "../src/aircraft/jet/instruments";
import {between,main,section,trailingEdge} from "../src/aircraft/jet/wing";
import {advanceJet,jetFlight,sticks,detents,type Jet} from "../src/aircraft/jet/flight";

// Look down through both flap leaves at each track. This exercises the
// actual triangles and nested transforms, including the change of sweep.
test("738 track housings stay below the flaps through deployment",()=>{
  const s=jetFlight("runway");
  const root=new T.Group(),fixed=model(),controls:((s:Jet)=>void)[]=[];
  for(const side of [-1,1])trailingEdge(root,fixed,side,false,controls);
  const fairings:T.Mesh[]=[];
  root.traverse(o=>{if(o instanceof T.Mesh && o.name==="Track fairing")fairings.push(o);});
  assert.equal(fairings.length,6);
  const ray=new T.Raycaster();
  ray.ray.direction.set(0,-1,0);
  for(const flap of [...detents,7.5,19,35,0]){
    s.flapAngle=flap;
    for(const pose of controls)pose(s);
    root.updateMatrixWorld(true);
    for(const housing of fairings){
      const box=new T.Box3().setFromObject(housing,true);
      const center=box.getCenter(new T.Vector3());
      const mid=housing.parent!.getObjectByName("Main flap skin")!;
      const aft=housing.parent!.getObjectByName("Aft flap skin")!;
      for(const skin of [mid,aft]){
        let samples=0;
        for(let i=0;i<44;i++){
          const x=box.min.x+(box.max.x-box.min.x)*(i+.5)/44;
          ray.ray.origin.set(x,6,center.z);
          const top=ray.intersectObject(skin,false)[0];
          if(!top)continue;
          const pod=ray.intersectObject(housing,false)[0];
          if(!pod)continue;
          assert.ok(pod.distance>top.distance,JSON.stringify({flap,x,z:center.z,part:skin.name}));
          samples++;
        }
        assert.ok(samples>=2,"missing track under "+skin.name+" at "+flap);
      }
    }
  }
});

test("leading edge holds its first stop, opens beyond five and reverses in transit",()=>{
  const s=jetFlight("runway"),c=sticks();
  assert.equal(s.leading,1);
  assert.equal(leadingLight(s),"EXT");
  s.flaps=10;
  advanceJet(s,c,.5);
  assert.ok(s.leading>1 && s.leading<2);
  assert.equal(leadingLight(s),"TRANSIT");
  assert.ok(flapNeedle(s.flapAngle)>3 && flapNeedle(s.flapAngle)<4);
  advanceJet(s,c,3);
  assert.equal(s.leading,2);
  assert.equal(leadingLight(s),"EXT");
  s.flaps=2;
  advanceJet(s,c,2);
  assert.equal(s.leading,2);
  advanceJet(s,c,4);
  assert.equal(s.leading,1);
  s.flaps=0;
  advanceJet(s,c,2);
  const halfway=s.leading;
  assert.ok(halfway>0 && halfway<1);
  s.flaps=1;
  advanceJet(s,c,.1);
  assert.ok(s.leading>halfway && s.leading<1);
  s.flaps=0;
  advanceJet(s,c,4);
  assert.equal(leadingLight(s),"OFF");
  for(const [i,angle] of detents.entries())assert.equal(flapNeedle(angle),i);
});

test("the slats cover the cove at takeoff and open a slot for landing",()=>{
  const s=jetFlight("runway"),ray=new T.Raycaster();
  ray.ray.direction.set(0,-1,0);
  for(const lite of [false,true]){
    const root=new T.Group(),fixed=model(),controls:((s:Jet)=>void)[]=[];
    for(const side of [-1,1])leadingEdge(root,fixed,side,lite,controls);
    root.add(new T.Mesh(fixed.finish(),new T.MeshBasicMaterial({side:T.DoubleSide})));
    for(const position of [0,1,2,1,0]){
      s.leading=position;
      for(const move of controls)move(s);
      root.updateMatrixWorld(true);
      // Probe between guide tracks, one ray per slat on each wing.
      for(const z of [7.83,10.62,13.3,15.5]){
        const i=main.findIndex(r=>r[0]>z);
        const a=main[i-1],b=main[i];
        const r=between(a,b,(z-a[0])/(b[0]-a[0]));
        for(const side of [-1,1]){
          ray.ray.origin.fromArray(section(r,.047,0,false,side));
          ray.ray.origin.y=7;
          const hit=ray.intersectObject(root,true)[0];
          assert.equal(hit?.object.name,position===2 ? undefined:"Slat skins and tracks");
        }
      }
    }
  }
});

test("both retracted main wheels seal the belly and restore full rim detail on extension",()=>{
  for(const lite of [false,true]){
    const parent=new T.Group(),well=model(),s=jetFlight("city");
    const gear=landingGear(parent,lite);
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
    mainWells(well,lite);
    parent.add(new T.Mesh(well.finish(),mat));
    for(const side of [-1,1]){
      parent.add(new T.Mesh(shell(side),mat),new T.Mesh(shell(side,.016),mat));
    }
    gear(s);
    parent.updateMatrixWorld(true);
    const wheels=parent.children.filter(q=>q.name==="Main bogie");
    assert.equal(wheels.length,2);
    for(const wheel of wheels){
      const tire=wheel.getObjectByName("Tire") as T.Mesh;
      const side=Math.sign(wheel.position.z);
      const fromBelow=(r:number)=>{
        const ray=new T.Raycaster(new T.Vector3(1.67+r,-1,1.35*side),new T.Vector3(0,1,0));
        return ray.intersectObject(parent,true)[0]?.object.name;
      };
      assert.ok(wheel.visible);
      assert.equal(fromBelow(0),"Outboard hubcap");
      assert.equal(fromBelow(.44),"Tire");
      assert.ok(tire.geometry.drawRange.count<tire.geometry.getIndex()!.count);
    }
    s.gear=.01;
    gear(s);
    for(const wheel of wheels){
      const tire=wheel.getObjectByName("Tire") as T.Mesh;
      assert.equal(tire.geometry.drawRange.count,tire.geometry.getIndex()!.count);
    }
  }
});
