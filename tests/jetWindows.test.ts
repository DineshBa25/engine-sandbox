import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { jetFlight } from "../src/aircraft/jet/flight";
import { landingGear } from "../src/aircraft/jet/gear";
import { aimNoseLight } from "../src/aircraft/jet/noseGear";
import { wipers } from "../src/aircraft/jet/wipers";
import { shell } from "../src/aircraft/jet/body";
import { flightDeckWindows } from "../src/aircraft/jet/livery";
import { arcs, nose, pilotEye, tail } from "../src/aircraft/jet/shape";
import { sidewalls } from "../src/aircraft/jet/sidewalls";
import { model } from "../src/city/harbor/model";

function throughPane(x:number,arc:number) {
  return flightDeckWindows.some(pane=>{
    let inside=false;
    for(let i=0,j=pane.length-1;i<pane.length;j=i++) {
      const [a,b]=pane[i], [c,d]=pane[j];
      if((b>arc)!==(d>arc) && x<a+(arc-b)*(c-a)/(d-b))inside=!inside;
    }
    return inside;
  });
}

// Intersect the actual loft, then read the same texture coordinates as
// the cutouts. The captain sits closer to the left side.
function windowView(side:number) {
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const wall=new T.Mesh(shell(side),material);
  const consoles=new T.Group(),builder=model();
  sidewalls(consoles,builder,material);
  consoles.add(new T.Mesh(builder.finish(),material));
  consoles.updateMatrixWorld(true);
  const origin=new T.Vector3(...pilotEye);
  return (bearing:number,elevation:number)=>{
    const yaw=bearing*Math.PI/180;
    const direction=new T.Vector3(-Math.cos(yaw), Math.tan(elevation*Math.PI/180), side*Math.sin(yaw)).normalize();
    const ray=new T.Raycaster(origin,direction);
    const [hit]=ray.intersectObject(wall);
    assert.ok(hit?.uv);
    ray.far=hit.distance;
    if(ray.intersectObject(consoles).length)return false;
    return throughPane(nose+hit.uv.x*(tail-nose), (1-hit.uv.y)*arcs);
  };
}

test("the 738 pilot can see the horizon and nearby ground through both side windows",()=>{
  for(const side of [-1,1]) {
    const visible=windowView(side);
    for(const yaw of [70,75,78.5,82,85,90,95]) {
      for(const pitch of [5,0,-6,-8]) {
        assert.ok(visible(yaw,pitch),JSON.stringify({side,yaw,pitch}));
      }
      if(side===1)assert.ok(visible(yaw,-18),String(yaw));
    }
    const aft=side===1 ? 125:110;
    assert.ok(visible(aft,0) && visible(aft,-7));
  }
});

test("the side frames retain a solid lower wall and a pillar between the panes",()=>{
  for(const side of [-1,1]) {
    const visible=windowView(side);
    for(const yaw of [70,78.5,90,95]) {
      assert.equal(visible(yaw,side===1 ? -35:-20),false);
    }
  }
  assert.equal(throughPane(-14.48,2),false);
  assert.equal(throughPane(-14.7,3.05),false);
});

test("paired wipers follow the flight clock and finish the wet stroke before parking",()=>{
  const root=new T.Group(),wipe=wipers(root);
  const mesh=root.getObjectByName("Windshield wipers") as T.Mesh;
  const v=mesh.geometry.getAttribute("position") as T.BufferAttribute;
  const parked=Array.from(v.array);
  wipe(2,0);
  assert.deepEqual(Array.from(v.array),parked);
  const dry=v.version;
  wipe(2.25,.5);
  assert.ok(v.version>dry);
  const moving=v.version;
  wipe(2.25,.5);
  assert.equal(v.version,moving);
  for(let i=0;i<v.count/2;i++){
    const j=i+v.count/2;
    assert.equal(v.getX(i),v.getX(j));
    assert.equal(v.getY(i),v.getY(j));
    assert.equal(v.getZ(i),-v.getZ(j));
  }
  wipe(2.5,0);
  assert.ok(Math.max(...Array.from(v.array).filter((_,i)=>i%3===1))>4.5);
  wipe(3,0);
  assert.deepEqual(Array.from(v.array),parked);
  wipe(3.5,.15);
  assert.ok(v.version>moving);
  wipe(4.1,.15);
  assert.deepEqual(Array.from(v.array),parked);
  const waiting=v.version;
  wipe(9.9,.15);
  assert.equal(v.version,waiting);
  wipe(10.25,.15);
  assert.ok(v.version>waiting);
  wipe(0,0);
  assert.deepEqual(Array.from(v.array),parked);
});

test("the nose well opens through both shell layers while the neighboring belly stays closed",()=>{
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  for(const side of [-1,1])for(const inset of [0,.016]){
    const wall=new T.Mesh(shell(side,inset),mat);
    const solid=(x:number,z:number)=>{
      const ray=new T.Raycaster(new T.Vector3(x,.5,z*side),new T.Vector3(0,1,0),0,1.7);
      return ray.intersectObject(wall).length>0;
    };
    for(const x of [-15.95,-15.25,-14,-13.1]){
      assert.ok(!solid(x,.14) && solid(x,.54));
    }
    assert.ok(solid(-16.4,.12) && solid(-12.7,.12));
    wall.geometry.dispose();
  }
  mat.dispose();
});

test("the tiller follows nose steering without turning the wheel well doors",()=>{
  for(const lite of [false,true]){
    const group=new T.Group(),gear=landingGear(group,lite),s=jetFlight("runway");
    const left=group.getObjectByName("Left nose door")!;
    const right=group.getObjectByName("Right nose door")!;
    const fork=group.getObjectByName("Nose steering")!;
    const turn=sidewalls(group,model(),new T.MeshBasicMaterial());
    const tiller=group.getObjectByName("Nose wheel steering tiller")!;
    const lamp=new T.SpotLight();
    const pose=()=>{
      gear(s,1);
      turn(s);
      aimNoseLight(lamp,s,1);
      group.updateMatrixWorld(true);
      assert.ok(tiller.rotation.z===-fork.rotation.y);
    };
    pose();
    const hinges=[left.matrixWorld.clone(),right.matrixWorld.clone()];
    const axle=fork.getWorldPosition(new T.Vector3());
    s.steer=.45;s.compression=.13;
    pose();
    assert.ok(left.matrixWorld.equals(hinges[0]) && right.matrixWorld.equals(hinges[1]));
    assert.ok(Math.abs(fork.getWorldPosition(new T.Vector3()).y-axle.y-.13)<1e-6);
    assert.ok(lamp.intensity>0 && lamp.target.position.z<0 && fork.rotation.y<0);
    s.steer=-.45;
    pose();
    assert.ok(tiller.rotation.z<0 && lamp.target.position.z>0);
    s.gearDown=false;s.compression=0;s.gear=.5;
    pose();
    assert.equal(lamp.intensity,0);
    assert.ok(fork.rotation.y===0 && fork.getWorldPosition(new T.Vector3()).x<axle.x-1);
    s.gear=.09;
    pose();
    const opening=left.rotation.x;
    assert.ok(opening<0 && opening>-Math.PI/2 && opening===-right.rotation.x);
    s.gear=0;
    pose();
    assert.ok(!fork.parent!.visible && left.rotation.x===0 && right.rotation.x===0);
    s.gearDown=true;s.gear=.09;
    pose();
    assert.equal(left.rotation.x,opening);
  }
});
