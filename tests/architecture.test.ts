import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { scenery } from "../src/city/scenery";
import { districts } from "../src/city/districts";
import { buildMarket } from "../src/city/market";
import { libraryFront } from "../src/city/retail/library";
import { streetNetwork } from "../src/city/streets";
import { viaduct } from "../src/city/rail/viaduct";
import { taxiStands } from "../src/city/taxi/stands";
import { shelters } from "../src/city/bus/shelters";
import { home } from "../src/city/plan";
import { directions } from "../src/city/navigation";
import { exchange, parkingAt, trail } from "../src/city/architecture/trail";
import { shoot, photoWalk, viewfinder, streetLens } from "../src/city/architecture/album";
import { streetSession, walkingCamera } from "../src/city/walk";
import type { createCity } from "../src/city/world";

const brush=new Proxy({},{get:()=>()=>brush});
const handlers={addEventListener(){},removeEventListener(){}};
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>brush,toDataURL:()=>"photo"})},window:handlers});
const city=scenery(new T.Group());
streetNetwork(city);
const update=districts(city);
viaduct(city);taxiStands(city);shelters(city);
const marketWork=buildMarket(city);
let marketStep=marketWork.next(),fronts=0;
const displays:number[]=[];
while(!marketStep.done) {
  const count=city.world.children.length;
  if(!displays.length)fronts++;
  marketStep=marketWork.next();
  const added=city.world.children.slice(count).filter(m=>m instanceof T.Mesh && m.geometry.name==="Window display");
  if(added.length)displays.push(added.length);
}
const shops=marketStep.value;
city.finish();
const blocked=city.solids.blocked;
const sim={blocked,seconds:0,paving:city.pavingTops.height,cafes:city.storefronts.filter(s=>s.kind===0)} as unknown as ReturnType<typeof createCity>;
const batch=(name:string)=>city.world.getObjectByName(name) as T.InstancedMesh;

test("storefronts, side walls and each window display can yield during city entry",()=>{
  assert.ok(fronts>=city.storefronts.length*3);
  assert.ok(displays.length>1 && displays.every(n=>n===1));
  assert.ok(shops.meetings.length>=city.storefronts.length);
});

test("the eight Library Street signs face both approaches and leave the sidewalk clear",()=>{
  const signs=city.world.getObjectByName("Library Street / projecting shop signs") as T.Mesh;
  const tenants=city.storefronts.filter(libraryFront);
  assert.equal(tenants.length,8);
  const {position,normal}=signs.geometry.attributes;
  assert.equal(position.count,8*tenants.length);
  for(const [i,shop] of tenants.entries()){
    const wall=shop.x+shop.end*shop.length*.5;
    for(let j=0;j<8;j++){
      const k=i*8+j,x=position.getX(k)+signs.position.x;
      assert.ok((x-wall)*shop.end>.69 && Math.abs(x+1000)>10);
      assert.ok(position.getY(k)+signs.position.y>3.55);
      assert.equal(normal.getZ(k),j<4 ? -1:1);
    }
    const x=wall+shop.end*1.49,z=shop.z-shop.side*9.52;
    assert.ok(!blocked(x,z,.06,.29) && blocked(x,z,4.74,.12));
  }
  shops.update({x:-1004,z:-489});
  assert.ok(signs.visible);
  shops.update({x:-1004,z:380});
  assert.ok(!signs.visible);
});

test("Exchange Street has one continuous photo walk past six real painted panels",()=>{
  const session=streetSession();
  const eye=new T.PerspectiveCamera(72,1.55);
  const walk=walkingCamera(session,eye,handlers as HTMLCanvasElement,"integra");
  const image={width:1200,height:800} as HTMLCanvasElement;
  assert.equal(trail.length,6);
  for(const t of trail) {
    const driver={...home.truck,...parkingAt(t.index)};
    const gps=directions(driver.name,driver);
    gps.update(home.truck);
    assert.ok(gps.state.metres>0);
    gps.update(driver);
    assert.equal(gps.state.instruction,"Arrived");
    assert.equal(blocked(driver.x,driver.z),false);
    assert.ok(walk.enter(sim,driver));
    walk.update(sim,driver,.02);
    shops.update(session.pose!);
    const p=session.pose!;
    assert.ok(photoWalk(session)?.v?.framed);
    assert.equal(viewfinder({...p,heading:0})?.framed,false);
    assert.equal(viewfinder({...p,x:exchange+1}),undefined);
    assert.equal(viewfinder({...p,height:8}),undefined);
    const wall=city.world.getObjectByName(t.name) as T.Mesh;
    assert.ok(wall.visible);
    assert.equal(wall.position.z,t.z);
    wall.updateMatrixWorld();
    const ray=new T.Raycaster(new T.Vector3(p.x,p.height+1.77,p.z),eye.getWorldDirection(new T.Vector3()),0,6.5);
    assert.ok(ray.intersectObject(wall).length,t.name);
    for(const aspect of [.46,.61,1,1.7]) {
      const a=streetLens(p,aspect)*Math.PI/360;
      assert.ok((wall.position.x-p.x)*Math.tan(a)*aspect>3.96,t.name+" cropped at "+aspect);
      assert.equal(streetLens({...p,heading:0},aspect),72);
    }
    assert.ok(blocked(wall.position.x,wall.position.z,0,.29));
    shoot(session,image);
    shoot(session,image);
    assert.equal(session.album.photos.size,t.index+1);
    session.album.reviewing=t.index;
    session.keys.add("w");
    const before=p.x;
    walk.update(sim,driver,.25);
    assert.equal(p.x,before);
    walk.exit();
    assert.equal(session.album.reviewing,undefined);
  }
  for(let z=trail[0].z;z>trail[5].z;z-=.15) assert.ok(!blocked(exchange+8.58,z,0,.31),"blocked at "+z);
  assert.ok(batch("Escape ladders").count>0);
  shops.update({x:exchange,z:trail[5].z,height:320});
  assert.equal(batch("Escape ladders").count,0);
  for(const t of trail) assert.equal(city.world.getObjectByName(t.name)!.visible,false);
  walk.dispose();
});

test("roof furniture follows the viewer, with aircraft obstacles at the height of the actual mesh",()=>{
  update(-1090,-580,220,0);
  const matrix=new T.Matrix4(),center=new T.Vector3();
  for(const name of ["waterTank","terrace","panels","condenser"]) {
    const mesh=batch("Roof / "+name);
    assert.ok(mesh.count>20 && mesh.count<mesh.instanceMatrix.count);
    mesh.geometry.computeBoundingBox();
    const h=mesh.geometry.boundingBox!.max.y;
    for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,matrix);
      center.setFromMatrixPosition(matrix);
      assert.ok(blocked(center.x,center.z,center.y+h-.03,.1),name);
      assert.ok(!blocked(center.x,center.z,center.y+h+.08,.1),name);
    }
  }
  const bulbs=batch("Aviation beacons");
  assert.ok(bulbs.visible && bulbs.count>10);
  assert.equal(bulbs.instanceMatrix.usage,T.StaticDrawUsage);
  bulbs.getMatrixAt(0,matrix);
  center.setFromMatrixPosition(matrix);
  assert.ok(blocked(center.x,center.z,center.y));
  assert.ok(!blocked(center.x+4,center.z,center.y));
  update(-1090,-580,220,.91);
  assert.equal(bulbs.visible,false);
  update(0,0,1700,2);
  assert.equal(batch("Roof / waterTank").count,0);
  assert.equal(batch("Roof / panels").count,0);
});
