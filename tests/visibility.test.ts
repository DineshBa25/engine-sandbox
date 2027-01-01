import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { cityView,ruralSigns } from "../src/city/visibility";
import { scenePixelRatio } from "../src/city/resolution";
import { windbreaks } from "../src/city/aviation/foliage";
import {cottageFlowers,type FlowerGroup} from "../src/city/aviation/farmFlowers";
import {farmDetail} from "../src/city/aviation/farmDetail";
import {bins,binApples,binHeight} from "../src/city/aviation/harvestLane";

test("an orchard bin retains its full load at arm’s length and through a zoom lens",()=>{
  const world=new T.Group(),view=cityView(world),queue:(()=>void)[]=[];
  binApples(world,new T.MeshStandardMaterial(),farmDetail(view,queue));
  const fruit=world.children[0] as T.Mesh;
  const {x,z,y}=bins[0],lens=new T.PerspectiveCamera(48,1,.05,48);
  function look(distance:number,zoom=1){
    lens.position.set(x,y+binHeight+distance,z);
    lens.up.set(0,0,-1);
    lens.lookAt(x,y+binHeight,z);
    lens.zoom=zoom;lens.updateProjectionMatrix();
    view.prepare(lens);
    queue.forEach(f=>f());
    const g=fruit.geometry,a=g.index!.array.slice(0,g.drawRange.count),p=g.attributes.position;
    for(const i of a)assert.ok(i<p.count && Math.abs(p.getX(i)-x)<.61);
    return a;
  }
  const near=look(2),mid=look(15),far=look(25);
  assert.ok(near.length>mid.length && mid.length>far.length && far.length>0);
  assert.deepEqual(look(25,9),near);
});

test("flower groups keep their outline and restore every petal on approach or zoom",()=>{
  const world=new T.Group(),view=cityView(world),draw:(()=>void)[]=[];
  world.scale.setScalar(3);
  const plants:FlowerGroup[]=[],g=cottageFlowers(false,plants);
  const plant=plants[0],p=g.attributes.position,tip=new T.Vector3();
  for(const group of plants){
    assert.ok(group.middle.length<group.full.length && group.far.length<group.middle.length);
    for(const range of [group.middle,group.far]){
      let high=-Infinity,low=Infinity;
      for(const ix of range){
        tip.fromBufferAttribute(p,ix);
        assert.ok(group.box.containsPoint(tip));
        high=Math.max(high,tip.y);
        low=Math.min(low,tip.y);
      }
      assert.ok(high>=group.box.max.y-.002 && low<=group.box.min.y+.001);
    }
  }
  const mesh=new T.Mesh(g);
  world.add(mesh);
  mesh.position.set(104,4,-640);
  mesh.scale.z=-1;
  farmDetail(view,draw)(mesh,mesh,0,[plant]);
  const eye=plant.box.getCenter(new T.Vector3());
  eye.z=-plant.box.min.z;
  eye.add(mesh.position);
  const camera=new T.PerspectiveCamera(72,2,.1,300);
  const render=(distance:number,zoom=1)=>{
    camera.position.copy(eye).add(new T.Vector3(0,0,distance)).multiplyScalar(3);
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
    view.prepare(camera);
    mesh.visible=true;
    draw[0]();
    assert.ok(mesh.visible);
    return g.index!.array.slice(0,g.drawRange.count);
  };
  assert.deepEqual(render(4),plant.full);
  const version=g.index!.version;
  assert.deepEqual(render(6.48),plant.full);
  assert.equal(g.index!.version,version);
  assert.deepEqual(render(7),plant.middle);
  assert.deepEqual(render(6.48),plant.middle);
  assert.deepEqual(render(14),plant.far);
  assert.deepEqual(render(12.6),plant.far);
  assert.deepEqual(render(16,3),plant.full);
  assert.deepEqual(render(20),plant.far);
  assert.deepEqual(render(2),plant.full);
});

test("driver and mirror keep opposite flower beds in one shared index buffer",()=>{
  const world=new T.Group(),view=cityView(world),draw:(()=>void)[]=[];
  const plants:FlowerGroup[]=[],g=cottageFlowers(false,plants);
  const left=plants[0],right=plants.filter(p=>p.box.min.x>14)[0];
  const mesh=new T.Mesh(g);
  world.add(mesh);
  farmDetail(view,draw)(mesh,mesh,0,[left,right]);
  const front=new T.PerspectiveCamera(72,2,.1,100);
  front.position.set(0,.68,-12.7);
  front.rotation.y=Math.PI/2;
  const rear=front.clone();
  rear.rotation.y=-Math.PI/2;
  function take(camera:T.Camera,mirror:T.Camera){
    view.prepare(camera,mirror);
    mesh.visible=true;
    draw[0]();
    const other=mesh.children[0] as T.Mesh;
    assert.ok(mesh.visible && other.visible);
    assert.equal(other.geometry.index,g.index);
    assert.ok(camera.layers.test(mesh.layers) && !mirror.layers.test(mesh.layers));
    const {start,count}=other.geometry.drawRange;
    return [g.index!.array.slice(0,g.drawRange.count),g.index!.array.slice(start,start+count)];
  }
  assert.deepEqual(take(front,rear),[left.full,right.far]);
  assert.deepEqual(take(rear,front),[right.far,left.full]);
  front.zoom=5;
  front.updateProjectionMatrix();
  // The narrow lens looking the other way must not inflate the far tier.
  assert.deepEqual(take(front,rear),[left.full,right.far]);
});

test("the farm view skips distant sign uploads, keeps the skyline and restores signs on return",()=>{
  const world=new T.Group(),station=new T.Group();
  world.scale.setScalar(4.7);
  world.position.set(9000,1,4500);
  world.add(station);
  const paint=new T.MeshBasicMaterial({map:new T.CanvasTexture({} as HTMLCanvasElement)});
  const sign=new T.Mesh(new T.PlaneGeometry(3,.64),paint);
  const tower=new T.Mesh(new T.PlaneGeometry(27,52),paint);
  station.add(sign,tower);
  const guide=sign.clone();
  guide.position.x=2200;
  world.add(guide);
  const update=ruralSigns(world);
  update(2600,40,0);
  assert.equal(sign.layers.mask,0);
  assert.equal(guide.layers.mask,1);
  assert.equal(tower.layers.mask,1);
  station.position.x=2000;
  update(2600,40,1.1);
  assert.equal(sign.layers.mask,1);
  station.position.x=0;
  update(2600,40,2.2);
  assert.equal(sign.layers.mask,0);
  update(0,0,2.3);
  assert.equal(sign.layers.mask,1);
});

test("apple rows keep their tint across skipped frames, walk turns and mirror views",()=>{
  const world=new T.Group(),view=cityView(world),material=new T.MeshBasicMaterial();
  const front=new T.PerspectiveCamera(65,1,.1,100),back=front.clone();
  // Two picking trees in the same 32 m block, two planting intervals
  // apart. Turning around on the aisle must exchange the visible crown.
  front.position.z=back.position.z=10.25;
  back.rotation.y=Math.PI;
  const draw=windbreaks(world,material,[4,16.5].map(z=>({
    x:0,y:0,z,r:2,h:4,turn:0,tint:z<front.position.z ? "#ff0000":"#00ff00",apple:true
  })),view);
  const trees=world.children[0] as T.InstancedMesh;
  view.prepare(front);
  draw();
  assert.equal(trees.count,1);
  assert.equal(trees.instanceMatrix.array[14],4);
  view.defer();
  draw();
  assert.equal(trees.instanceMatrix.array[14],4);
  view.prepare(back);
  assert.equal(trees.count,1);
  assert.equal(trees.instanceMatrix.array[14],16.5);
  assert.equal(trees.instanceColor!.array[1],1);
  view.prepare(front,back);
  draw();
  const reverse=world.children[1] as T.InstancedMesh;
  const forwardTips=trees.getObjectByName(trees.name+" / lower shoots") as T.InstancedMesh;
  const rearTips=trees.getObjectByName(forwardTips.name+" / mirror") as T.InstancedMesh;
  assert.equal(forwardTips.count,1);
  assert.equal(rearTips.count,1);
  assert.equal(forwardTips.instanceMatrix.array[14],4);
  assert.equal(rearTips.instanceMatrix.array[14],16.5);
  assert.ok(front.layers.test(forwardTips.layers) && !back.layers.test(forwardTips.layers));
  assert.ok(!front.layers.test(rearTips.layers) && back.layers.test(rearTips.layers));
  assert.equal(trees.geometry,reverse.geometry);
  assert.equal(trees.count,1);
  assert.equal(reverse.count,1);
  assert.ok(front.layers.test(trees.layers) && !back.layers.test(trees.layers));
  assert.ok(back.layers.test(reverse.layers) && !front.layers.test(reverse.layers));
  assert.equal(trees.instanceMatrix.array[14],4);
  assert.equal(reverse.instanceMatrix.array[14],16.5);
  assert.deepEqual(Array.from(trees.instanceColor!.array.slice(0,3)),[1,0,0]);
  assert.deepEqual(Array.from(reverse.instanceColor!.array.slice(0,3)),[0,1,0]);
  const version=trees.instanceMatrix.version,rearVersion=reverse.instanceMatrix.version;
  draw();
  assert.equal(trees.instanceMatrix.version,version);
  assert.equal(reverse.instanceMatrix.version,rearVersion);
  // Both lenses now see the same tree. Keep the mirror independently
  // tinted, including a move through a frame without a rear camera.
  back.rotation.y=0;
  view.prepare(front);
  draw();
  assert.ok(!reverse.visible && reverse.count===0);
  assert.ok(!rearTips.visible && rearTips.count===0);
  view.defer();
  draw();
  view.prepare(front,back);
  assert.ok(reverse.visible);
  assert.ok(!rearTips.visible && back.layers.test(forwardTips.layers));
  assert.equal(reverse.instanceMatrix.array[14],4);
  assert.equal(reverse.instanceColor!.array[0],1);
  // A camera-free frame has to restore every tree, with pending updates
  // covering the two moves made since the last upload.
  view.prepare();
  draw();
  assert.equal(trees.count,2);
  assert.deepEqual(Array.from(trees.instanceColor!.array),[1,0,0,0,1,0]);
  assert.equal(trees.instanceMatrix.updateRanges[0].count,32);
});

test("the orchard restores the hidden fork detail on approach and stays out of the opposite lens",()=>{
  const world=new T.Group(),view=cityView(world);
  const driver=new T.PerspectiveCamera(60,1,.1,4000),rear=driver.clone();
  rear.rotation.y=Math.PI;
  const draw=windbreaks(world,new T.MeshBasicMaterial(),[
    {x:0,y:0,z:-320,r:2,h:4,turn:.86,tint:"#ffeedd",apple:true}
  ],view);
  const trees=world.getObjectByName("South Inlet / apple rows") as T.InstancedMesh;
  const shoots=trees.getObjectByName(trees.name+" / lower shoots") as T.InstancedMesh;
  const update=(z:number)=>{
    driver.position.z=rear.position.z=z;
    view.prepare(driver,rear);
    draw();
    assert.equal(trees.count,1);
    assert.equal(driver.layers.test(trees.layers),z>-320);
    assert.equal(rear.layers.test(trees.layers),z<-320);
    return trees.geometry.drawRange.count;
  };
  const far=update(0);
  assert.ok(far>0 && far<trees.geometry.index!.count);
  assert.ok(!shoots.visible);
  // The rotated two-metre crown overlaps both frusta at the trunk.
  // Stand beyond the full box before expecting a single visible lens.
  update(-315);
  assert.ok(shoots.visible && driver.layers.test(shoots.layers) && !rear.layers.test(shoots.layers));
  driver.position.z=rear.position.z=-320;
  // The shared shoot batch is above a low camera's narrow view.
  // Raise both lenses into the band of leaves to see both sides.
  driver.position.y=rear.position.y=1.55;
  view.prepare(driver,rear);
  draw();
  assert.ok(shoots.visible && driver.layers.test(shoots.layers) && rear.layers.test(shoots.layers));
  update(-325);
  assert.ok(shoots.visible && rear.layers.test(shoots.layers) && !driver.layers.test(shoots.layers));
  assert.equal(update(-224),trees.geometry.index!.count);
  assert.ok(!shoots.visible);
  assert.equal(update(-335),trees.geometry.index!.count);
  assert.equal(update(-590),far);
  const skyline=update(-1160);
  assert.ok(skyline>0 && skyline<far);
  assert.equal(update(520),skyline);
  assert.equal(update(-340),trees.geometry.index!.count);
  assert.equal(update(0),far);
});

test("visibility follows the driving scale and the aircraft's moving origin",()=>{
  const world=new T.Group(), view=cityView(world);
  const camera=new T.PerspectiveCamera(60,1,.1,100);
  camera.position.set(30,0,0);
  world.scale.setScalar(3);
  view.prepare(camera);
  assert.ok(view.sees(10,0,-5,1));
  assert.ok(!view.sees(0,0,-5,1));
  assert.ok(!view.sees(10,0,-40,1));
  // Include objects whose centre is just outside the edge of the image.
  assert.ok(view.sees(13,0,-5,1));

  camera.position.set(0,0,0);
  world.scale.setScalar(1);
  world.position.set(-750,-400,24);
  view.prepare(camera);
  assert.ok(view.sees(750,400,-30,1));
  assert.ok(!view.sees(750,400,-20,1));
});

test("only a complete opaque face can screen a distant street from each lens",()=>{
  const world=new T.Group(),view=cityView(world);
  world.scale.setScalar(4);
  const front=new T.PerspectiveCamera(75,1,.2,5000),rear=front.clone();
  front.position.y=rear.position.y=12;
  rear.position.x=104;
  view.solidWall(0,6,-60,28,12,20);
  const garage=new T.Box3(new T.Vector3(-24,-1,-350),new T.Vector3(24,36,-280));
  view.prepare(front);
  assert.equal(view.boxMask(garage),1);
  assert.equal(view.streetMask(garage),0);
  const roof=garage.clone();
  roof.max.y=55;
  assert.equal(view.streetMask(roof),1);
  const edge=garage.clone();
  edge.min.x=-80;
  assert.equal(view.streetMask(edge),1);
  view.prepare(front,rear);
  const mask=view.streetMask(garage);
  assert.ok((mask&rear.layers.mask) && !(mask&front.layers.mask));
  view.defer();
  assert.equal(view.streetMask(garage),1);
  view.prepare(rear);
  assert.equal(view.streetMask(garage),1);
  front.near=285;
  front.updateProjectionMatrix();
  view.prepare(front);
  assert.equal(view.streetMask(garage),1,"the wall is behind the near plane");
});

test("a street remains visible under the upper floors of a walk-in building",()=>{
  const view=cityView(new T.Group()),eye=new T.PerspectiveCamera(60,1,.1,1000);
  eye.position.y=1.6;
  eye.rotation.y=Math.PI/2;
  view.solidWall(-42,12,0,16,16,48);
  const street=new T.Box3(new T.Vector3(-335,0,10),new T.Vector3(-300,7,24));
  view.prepare(eye);
  assert.equal(view.streetMask(street),1);
  eye.position.y=8;
  view.prepare(eye);
  assert.equal(view.streetMask(street),0);
  eye.position.y=48;
  view.prepare(eye);
  assert.equal(view.streetMask(street),1);
});

test("turning in place refreshes static props and mirrors restore both directions",()=>{
  const view=cityView(new T.Group());
  const camera=new T.PerspectiveCamera(60,1,.1,100);
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2);
  const front=new T.Matrix4().makeTranslation(0,0,-10),back=new T.Matrix4().makeTranslation(0,0,10);
  const batch=view.batch(mesh,new Map([[front,new T.Color(1,0,0)],[back,new T.Color(0,1,0)]]));
  batch.candidates.push(front,back);
  view.prepare(camera);
  batch.draw(true);
  assert.equal(mesh.count,1);
  assert.equal(mesh.instanceMatrix.array[14],-10);
  assert.equal(mesh.instanceColor!.array[0],1);
  const version=mesh.instanceMatrix.version;
  camera.position.x=.1;
  view.prepare(camera);
  batch.draw(false);
  assert.equal(mesh.instanceMatrix.version,version);
  camera.rotation.y=Math.PI;
  view.prepare(camera);
  batch.draw(false);
  assert.equal(mesh.count,1);
  assert.equal(mesh.instanceMatrix.array[14],10);
  assert.equal(mesh.instanceColor!.array[1],1);
  view.prepare();
  batch.draw(false);
  assert.equal(mesh.count,2);
  assert.deepEqual([...mesh.instanceColor!.array],[1,0,0,0,1,0]);
  assert.ok(view.sees(0,0,-10,1));
  assert.ok(view.sees(0,0,10,1));
  batch.candidates.length=0;
  batch.draw(true);
  assert.equal(mesh.count,0);
});

test("driver and mirror share one selection even with opposing scaled cameras",()=>{
  const world=new T.Group(), view=cityView(world);
  world.position.set(7,-2,21);
  world.scale.setScalar(4);
  const driver=new T.PerspectiveCamera(60,1,.1,100);
  driver.position.copy(world.position);
  const mirror=driver.clone();
  mirror.rotation.y=Math.PI;
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3);
  const props=view.batch(mesh);
  props.candidates.push(new T.Matrix4().makeTranslation(0,0,-10),
    new T.Matrix4().makeTranslation(0,0,10),new T.Matrix4().makeTranslation(10,0,0));
  const box=(x:number,z:number)=>new T.Box3().setFromCenterAndSize(new T.Vector3(x,0,z),new T.Vector3(1,1,1));
  const draw=(rear?:T.Camera)=>{
    view.prepare(driver,rear);
    props.draw(false);
  };
  draw(mirror);
  assert.equal(mesh.count,2);
  const version=mesh.instanceMatrix.version;
  for(const z of [-10,10]){
    assert.ok(view.sees(0,0,z,1) && view.intersects(box(0,z)));
  }
  assert.ok(view.sees(6,0,10,1)); // The centre is outside, the edge is visible.
  assert.ok(!view.sees(10,0,0,1) && !view.intersects(box(10,0)));
  draw(mirror);
  assert.equal(mesh.instanceMatrix.version,version);
  // A change to the mirror alone must refresh the selection.
  mirror.rotation.y=-Math.PI/2;
  draw(mirror);
  assert.equal(mesh.count,2);
  assert.equal(mesh.instanceMatrix.array[16+12],10);
  assert.equal(mesh.instanceMatrix.version,version+1);
  assert.ok(!view.intersects(box(0,10)) && view.sees(10,0,0,1));
  // Looking across the mirror view cannot submit a prop twice.
  driver.rotation.y=mirror.rotation.y;
  draw(mirror);
  assert.equal(mesh.count,1);
  assert.equal(mesh.instanceMatrix.array[12],10);
  // Full-screen reverse has no secondary pass.
  driver.rotation.y=Math.PI;
  draw(mirror);
  assert.equal(mesh.count,2);
  draw();
  assert.equal(mesh.count,1);
  assert.ok(!view.sees(10,0,0,1) && view.sees(0,0,10,1));
  draw(mirror);
  assert.equal(mesh.count,2);
  view.prepare();
  props.draw(false);
  assert.equal(mesh.count,3);
});

test("a batch needed by only one lens leaves the other render pass without an upload",()=>{
  const view=cityView(new T.Group()),front=new T.PerspectiveCamera(60,1,.1,100),back=front.clone();
  back.rotation.y=Math.PI;
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
  const props=view.batch(mesh);
  props.candidates.push(new T.Matrix4().makeTranslation(0,0,-20));
  const box=new T.Box3(new T.Vector3(-1,-1,-21),new T.Vector3(1,1,-19));
  const draw=(driver:T.Camera,rear?:T.Camera)=>{
    view.prepare(driver,rear);
    props.draw(false);
    assert.equal(mesh.count,1);
    assert.equal(mesh.layers.mask,view.boxMask(box));
    return [driver.layers.test(mesh.layers),rear?.layers.test(mesh.layers)];
  };
  assert.deepEqual(draw(front,back),[true,false]);
  const version=mesh.instanceMatrix.version;
  assert.deepEqual(draw(back,front),[false,true]);
  back.rotation.y=0;
  assert.deepEqual(draw(front,back),[true,true]);
  assert.deepEqual(draw(front),[true,undefined]);
  assert.equal(mesh.layers.mask,1);
  assert.equal(mesh.instanceMatrix.version,version);
});

test("walking defers prop selection until the camera settles and preserves distance refreshes",()=>{
  const view=cityView(new T.Group());
  const camera=new T.PerspectiveCamera(60,1,.1,100);
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3);
  const batch=view.batch(mesh);
  const at=(z:number)=>new T.Matrix4().makeTranslation(0,0,z);
  batch.candidates.push(at(-10),at(10));
  view.prepare(camera);
  batch.draw(true);
  const version=mesh.instanceMatrix.version;
  view.defer();
  batch.draw(false);
  assert.ok(view.sees(0,0,10,1));
  assert.ok(view.intersects(new T.Box3().setFromCenterAndSize(new T.Vector3(0,0,10),new T.Vector3(1,1,1))));
  camera.rotation.y=Math.PI;
  assert.equal(mesh.instanceMatrix.array[14],-10);
  view.prepare(camera);
  assert.equal(mesh.count,1);
  assert.equal(mesh.instanceMatrix.array[14],10);
  assert.equal(mesh.instanceMatrix.version,version+1);

  view.defer();
  batch.candidates.push(at(15));
  batch.draw(true);
  batch.draw(false);
  assert.equal(mesh.count,1);
  view.prepare(camera);
  assert.equal(mesh.count,2);
  assert.equal(mesh.instanceMatrix.version,version+2);
  view.defer();
  batch.draw(false);
  view.prepare(camera);
  assert.equal(mesh.instanceMatrix.version,version+2);
  view.defer();
  batch.draw(false);
  view.prepare();
  assert.equal(mesh.count,3);
  view.prepare(camera);
  batch.draw(false);
  assert.equal(mesh.count,2);
});

test("city supersampling is budgeted without downscaling CSS pixels or the studio",()=>{
  assert.equal(scenePixelRatio(1440,900,2,false),2);
  assert.equal(scenePixelRatio(1440,900,2,true),Math.sqrt(1.6));
  assert.equal(scenePixelRatio(3840,2160,2,true),1);
  assert.equal(scenePixelRatio(390,844,3,true),2);
});

test("haze culls only tiles entirely beyond the depth of both driving cameras",()=>{
  const world=new T.Group(),view=cityView(world);
  world.scale.setScalar(4.5);
  world.position.set(-450,0,0);
  const front=new T.PerspectiveCamera(100,2,.1,20000),mirror=front.clone();
  mirror.rotation.y=Math.PI;
  const tile=(x:number,z:number)=>new T.Box3().setFromCenterAndSize(
    new T.Vector3(x+100,0,z),new T.Vector3(8,8,10));
  view.prepare(front,mirror);
  for(const side of [-1,1]){
    assert.ok(view.intersects(tile(500,side*1004),1000));
    assert.ok(!view.intersects(tile(0,side*1006),1000));
    assert.ok(view.intersects(tile(0,side*1006)));
  }
  view.prepare(front);
  assert.ok(!view.intersects(tile(0,990),1000));
  front.rotation.y=Math.PI/2;
  view.prepare(front);
  assert.ok(view.intersects(tile(-1002,0),1000));
  assert.ok(!view.intersects(tile(-1010,0),1000));
});
