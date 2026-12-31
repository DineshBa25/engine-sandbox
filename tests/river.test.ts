import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { club, crews, row, atClub } from "../src/city/harbor/course";
import { riverTraffic } from "../src/city/harbor/river";
import { cityView } from "../src/city/visibility";
import { clubhouse } from "../src/city/harbor/club";
import { home, inWater } from "../src/city/plan";
import { scenery } from "../src/city/scenery";
import { streetNetwork } from "../src/city/streets";
import { sidewalks } from "../src/city/sidewalks";
import { directions } from "../src/city/navigation";
import { streetSession, walkingCamera } from "../src/city/walk";
import { unitsPerMetre as scale } from "../src/components/powertrain/layout";
import type { createCity } from "../src/city/world";

test("training laps stay clear of the banks, bridges and one another through the turns",()=>{
  for(let t=0;t<300;t+=.25) {
    const poses=crews.map(c=>row(c,t));
    for(const [i,p] of poses.entries()) {
      assert.ok(inWater(p.x,p.z,-7));
      const next=row(crews[i],t+.001);
      const v=Math.hypot(next.x-p.x,next.z-p.z)*1000;
      assert.ok(Math.abs(v-crews[i].speed)<.6);
      assert.ok(Math.abs(Math.cos(p.heading)*v-(next.x-p.x)*1000)<.001);
      assert.ok(Math.abs(Math.sin(p.heading)*v-(next.z-p.z)*1000)<.001);
      for(let j=0;j<i;j++) assert.ok(Math.hypot(p.x-poses[j].x,p.z-poses[j].z)>14);
    }
  }
});

test("crews have two moving oars per rower, dipping on the drive and feathered above water on recovery",()=>{
  const world=new T.Group();
  const move=riverTraffic(world);
  const meshes=world.getObjectByName("Alder scullers")!.children as T.InstancedMesh[];
  const blades=meshes.find(m=>m.count===crews.reduce((n,c)=>n+c.seats*2,0))!;
  const matrix=new T.Matrix4(),point=new T.Vector3();
  assert.ok(meshes.length<10);
  for(const time of [0,1.543,15.4,90,912.17]) {
    move(time);
    let i=0;
    for(const c of crews) {
      const pose=row(c,time);
      const drive=Math.sin(pose.phase);
      for(let j=0;j<c.seats*2;j++) {
        blades.getMatrixAt(i++,matrix);
        point.set(0,0,2.08).applyMatrix4(matrix);
        if(drive>.4) assert.ok(point.y<-2);
        if(drive<-.4) assert.ok(point.y>-1.82);
        assert.ok(Math.hypot(point.x-pose.x,point.z-pose.z)<6);
      }
    }
    for(const m of meshes) assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  }
});

test("the river wall hides crews from the fields and a high camera restores the current stroke",()=>{
  const world=new T.Group(),view=cityView(world),move=riverTraffic(world,view);
  world.scale.setScalar(4);
  world.position.set(10,16,32);
  world.updateMatrixWorld();
  const camera=(x:number,y:number,z:number)=>{
    const lens=new T.PerspectiveCamera(60,1,.1,20000);
    lens.position.copy(world.localToWorld(new T.Vector3(x,y,z)));
    lens.lookAt(world.localToWorld(new T.Vector3(-705,-2,-940)));
    return lens;
  };
  const bank=camera(1203,4.55,-1060),high=camera(1203,60,-1060);
  const root=world.getObjectByName("Alder scullers")!;
  view.prepare(bank);move(8);
  assert.equal(root.visible,false);
  view.defer();move(33);
  view.prepare(bank,high);
  assert.equal(root.visible,true);
  const other=new T.Group();
  riverTraffic(other)(33);
  const reference=other.getObjectByName(root.name)!;
  root.children.forEach((m,i)=>assert.deepEqual((m as T.InstancedMesh).instanceMatrix.array,
    (reference.children[i] as T.InstancedMesh).instanceMatrix.array));
  view.prepare(bank);move(34);
  assert.equal(root.visible,false);
  view.prepare(camera(1203,4.55,-1900));move(35);
  assert.equal(root.visible,true);
});

test("narrow views and the mirror keep each shell's original kit, stroke and wake",()=>{
  const world=new T.Group(),all=new T.Group(),view=cityView(world);
  const move=riverTraffic(world,view),full=riverTraffic(all);
  const fleet=(g:T.Group)=>g.getObjectByName("Alder scullers")!.children as T.InstancedMesh[];
  const [doubles,fours,shirts,,,,,foam]=fleet(world);
  function overhead(i:number,t:number){
    const {x,z}=row(crews[i],t);
    const camera=new T.PerspectiveCamera(8,1,.1,120);
    camera.position.set(x,40,z);
    camera.rotation.x=-Math.PI/2;
    return camera;
  }
  for(const time of [2,41,78,106]){
    const i=time%crews.length,j=(i+Math.floor(crews.length/2))%crews.length;
    view.prepare(overhead(i,time),overhead(j,time));
    move(time);full(time);
    assert.ok(doubles.count+fours.count>=2 && doubles.count+fours.count<crews.length);
    assert.equal(foam.count,5*(doubles.count+fours.count));
    assert.equal(shirts.count,doubles.count*2+fours.count*4);
    for(const index of [i,j]){
      const crew=crews[index],hulls=crew.seats===2 ? doubles:fours;
      const {x,z}=row(crew,time);
      let slot=0;
      for(;slot<hulls.count;slot++){
        const m=hulls.instanceMatrix.array;
        if(Math.hypot(m[slot*16+12]-x,m[slot*16+14]-z)<.01)break;
      }
      assert.ok(slot<hulls.count);
      const paint=new T.Color();
      hulls.getColorAt(slot,paint);
      assert.equal(paint.getHexString(),crew.color.slice(1));
    }
    // Every submitted instance must match the same full-detail animation.
    fleet(world).forEach((mesh,k)=>{
      const expected=fleet(all)[k];
      const matrix=new T.Matrix4(),other=new T.Matrix4();
      for(let slot=0;slot<mesh.count;slot++){
        mesh.getMatrixAt(slot,matrix);
        let index=0;
        for(;index<expected.count;index++){
          expected.getMatrixAt(index,other);
          if(other.equals(matrix))break;
        }
        assert.ok(index<expected.count);
        if(!expected.instanceColor)continue;
        const a=new T.Color(),b=new T.Color();
        mesh.getColorAt(slot,a);
        expected.getColorAt(index,b);
        assert.ok(a.equals(b));
      }
    });
  }
});

test("drive to the river walk, track and switch crews, then restore the pedestrian camera",()=>{
  const brush=new Proxy({},{get:()=>()=>brush});
  const handlers={addEventListener(){},removeEventListener(){}};
  Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush})},window:handlers});
  const city=scenery(new T.Group());
  streetNetwork(city);
  clubhouse(city);
  const life=sidewalks(city);
  const driver={...home.truck,...club};
  const gps=directions(club.name);
  gps.update(home.truck);
  assert.ok(gps.state.metres>0);
  gps.update(club);
  assert.equal(gps.state.instruction,"Arrived");
  const street=streetSession(),camera=new T.PerspectiveCamera();
  const walk=walkingCamera(street,camera,handlers as HTMLCanvasElement,"integra");
  const sim={seconds:0,cafes:[{x:1,z:2,side:1}],blocked:city.solids.blocked} as unknown as ReturnType<typeof createCity>;
  assert.ok(walk.enter(sim,driver));
  const p=street.pose!;
  const spot={...p};
  assert.ok(atClub(p) && !sim.blocked(p.x,p.z,0,.39));
  const step=(t:number)=>{
    Object.assign(sim,{seconds:t});
    street.encounter=life.update(p,t,driver,true);
    walk.update(sim,driver,.05);
  };
  step(0);
  assert.equal(street.encounter?.action,"Watch crews");
  street.action=true;
  step(.01);
  const visit=street.spectator!;
  assert.ok(visit.crews.length>=4);
  for(const aspect of [.46,1.86]) {
    camera.aspect=aspect;
    for(let i=0;i<visit.crews.length;i++) {
      street.changeSeat=true;
      step(i*6);
      assert.equal(visit.index,(i+1)%visit.crews.length);
      const boat=row(visit.crews[visit.index],i*6);
      const ray=camera.getWorldDirection(new T.Vector3());
      const distance=(boat.x*scale-camera.position.x)/ray.x;
      assert.ok(distance>0);
      assert.ok(Math.abs(camera.position.z+distance*ray.z-boat.z*scale)<.001);
      assert.ok(camera.fov>1 && camera.fov<=72);
    }
  }
  street.action=true;
  step(120);
  assert.equal(street.spectator,undefined);
  assert.deepEqual(street.pose,spot);
  assert.equal(camera.fov,72);
  street.action=true;
  step(121);
  walk.dispose();
  assert.equal(street.spectator,undefined);
});
