import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {computeTileBox, InstanceBatch} from "../src/city/instanceBatch";

test("the two lenses select whole blocks in order and restore the skyline without stale colors",()=>{
  const batch=new InstanceBatch();
  for(let district=0;district<4;district++)for(let door=0;door<8;door++){
    const x=district*400+door*10;
    batch.add(new T.Matrix4().makeScale(8,4,5).setPosition(x,2,0),new T.Color(x/1800,.6,.4));
  }
  let main=400,mirror=1200;
  const {mesh,districts}=batch.tile(new T.BoxGeometry(),new T.MeshLambertMaterial(),undefined,
    b=>(b.containsPoint(new T.Vector3(main-3,2,0)) ? 1:0) | (b.containsPoint(new T.Vector3(mirror,2,0)) ? 2:0));
  const draw=(depth:number)=>districts!(depth,true);
  const transforms=mesh.instanceMatrix.array.slice(),colors=mesh.instanceColor!.array.slice();
  const bounds=mesh.boundingBox!.clone();
  assert.equal(draw(100),3);
  assert.equal(mesh.count,16);
  assert.deepEqual(mesh.instanceMatrix.array.slice(0,128),transforms.slice(128,256));
  assert.deepEqual(mesh.instanceColor!.array.slice(24,48),colors.slice(72,96));
  const version=mesh.instanceMatrix.version;
  assert.equal(draw(100),3);
  assert.equal(mesh.instanceMatrix.version,version);
  main=-200;
  assert.equal(draw(100),2);
  assert.equal(mesh.count,8);
  assert.deepEqual(mesh.instanceMatrix.array.slice(0,128),transforms.slice(384));
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:0,count:256}]);
  main=0;mirror=400;
  assert.equal(draw(100),3);
  assert.deepEqual(mesh.instanceMatrix.array.slice(0,256),transforms.slice(0,256));
  assert.deepEqual(mesh.instanceColor!.array.slice(0,48),colors.slice(0,48));
  assert.deepEqual(mesh.boundingBox,bounds);
});

test("unequal street groups keep their transforms and tints through overlapping moves",()=>{
  const batch=new InstanceBatch();
  const groups=[3,1,51,2,8],streets:number[]=[];
  for(const [block,size] of groups.entries())for(let j=0;j<size;j++){
    streets.push(block);
    batch.add(new T.Matrix4().makeRotationY(j*.12).setPosition(block*400,j,0),
      new T.Color(block/5,j/60,.2));
  }
  let visible:number[]=[];
  const {mesh,districts}=batch.tile(new T.BoxGeometry(),new T.MeshBasicMaterial(),undefined,
    b=>Number(visible.includes(Math.round(b.min.x/400))));
  const transforms=mesh.instanceMatrix.array.slice(),tints=mesh.instanceColor!.array.slice();
  for(visible of [[2,4],[0,1,3],[1,2,3],[0,4],[],[4],[0,1,2,3,4]]){
    districts!(Infinity,true);
    const ids=streets.flatMap((block,id)=>visible.includes(block) ? [id]:[]);
    assert.equal(mesh.count,ids.length);
    for(const [slot,id] of ids.entries()){
      assert.deepEqual(mesh.instanceMatrix.array.slice(slot*16,slot*16+16),transforms.slice(id*16,id*16+16));
      assert.deepEqual(mesh.instanceColor!.array.slice(slot*3,slot*3+3),tints.slice(id*3,id*3+3));
    }
  }
});

test("returning from the farm restores the structural rows without moving a live door",()=>{
  const walls=new InstanceBatch(),doors=new InstanceBatch();
  const color=new T.Color("teal"),cube=new T.BoxGeometry();
  for(const x of [4,350,780])walls.add(new T.Matrix4().makeTranslation(x,0,0),color);
  let move!:(matrix:T.Matrix4)=>void;
  doors.add(new T.Matrix4(),new T.Color("tan"),bind=>{move=bind;});
  let returning=false;
  const {mesh,districts}=walls.tile(cube,new T.MeshBasicMaterial(),doors,
    bounds=>returning || bounds.min.x>500 ? 1:0);
  const positions=()=>[0,1,2,3].map(i=>mesh.instanceMatrix.array[16*i+12]);
  districts!(Infinity,false);
  assert.equal(mesh.count,1);
  assert.equal(positions()[0],780);
  move(new T.Matrix4().makeTranslation(77,0,0));
  returning=true;
  districts!(Infinity,true);
  assert.deepEqual(positions(),[4,350,780,77]);
  assert.equal(mesh.count,4);
});

test("a hidden garage can finish opening while the mirror draws a different door in its slot",()=>{
  const blocks=new InstanceBatch(),doors=new InstanceBatch();
  const set:((matrix:T.Matrix4)=>void)[]=[];
  for(const x of [0,350,700])
    doors.add(new T.Matrix4().makeTranslation(x,1,0),new T.Color(x/700,.5,.3),move=>set.push(move));
  let front=350,rear=700;
  const {mesh,districts}=blocks.tile(new T.BoxGeometry(),new T.MeshBasicMaterial(),doors,
    b=>(b.containsPoint(new T.Vector3(front,3,0)) ? 1:0)|(b.containsPoint(new T.Vector3(rear,3,0)) ? 2:0));
  const pose=(i:number)=>Array.from(mesh.instanceMatrix.array.slice(16*i+12,16*i+15));
  assert.equal(districts!(800,true),3);
  assert.equal(mesh.count,2);
  mesh.instanceMatrix.clearUpdateRanges();
  mesh.instanceColor!.clearUpdateRanges();
  set[0](new T.Matrix4().makeTranslation(0,2,0));
  assert.deepEqual(pose(0),[350,1,0]);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[]);
  set[1](new T.Matrix4().makeTranslation(350,2,0));
  set[2](new T.Matrix4().makeTranslation(700,3,0));
  front=0;
  districts!(800,true);
  assert.deepEqual(pose(0),[0,2,0]);
  assert.deepEqual(pose(1),[700,3,0]);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:0,count:32}]);
  assert.equal(districts!(800,false),0);
  set[1](new T.Matrix4().makeTranslation(350,3,0));
  rear=350;
  assert.equal(districts!(800,true),3);
  assert.deepEqual(pose(1),[350,3,0]);
  assert.equal(mesh.instanceColor!.array[3],.5);
});

test("packed tiles copy transforms and linear colors across full and partial blocks",()=>{
  const matrix=new T.Matrix4(), color=new T.Color();
  for (const count of [1,256,519]) {
    const batch=new InstanceBatch();
    const geometry=new T.BoxGeometry(), material=new T.MeshStandardMaterial();
    const reference=new T.InstancedMesh(geometry,material,count);
    for(let i=0;i<count;i++) {
      matrix.makeRotationY(i*.043).setPosition(i*.77,12.82,-i);
      color.setHSL(i/count,.7,.48);
      batch.add(matrix,color);
      reference.setMatrixAt(i,matrix);
      reference.setColorAt(i,color);
    }
    const mesh=batch.finish(geometry,material);
    assert.equal(mesh.count,count);
    assert.equal(mesh.geometry,geometry);
    assert.equal(mesh.material,material);
    assert.deepEqual(mesh.instanceMatrix.array,reference.instanceMatrix.array);
    assert.deepEqual(mesh.instanceColor?.array,reference.instanceColor?.array);
    reference.computeBoundingSphere();
    reference.computeBoundingBox();
    assert.deepEqual(mesh.boundingSphere,reference.boundingSphere);
    assert.deepEqual(mesh.boundingBox,reference.boundingBox);
  }
});

test("affine tile bounds match Three for rotated, reflected and off-center instances",()=>{
  const geometry = new T.BoxGeometry(1.1,2.3,4.5).translate(-17.75,4,11.125);
  const mesh = new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),520);
  for (let i=0;i<520;i++) {
    const rotation=new T.Euler(i*.43,i*.073,-i*.219);
    const m=new T.Matrix4().makeRotationFromEuler(rotation);
    m.scale(new T.Vector3(i%2 ? -3 : 7, .075*i-2, i%7-4));
    m.setPosition(i*9.22,-i*13.23,i*.269);
    mesh.setMatrixAt(i,m);
  }
  for (const count of [520,257,1,2,3,0]) {
    mesh.count=count;
    mesh.computeBoundingBox();
    const expected=mesh.boundingBox!.clone();
    mesh.boundingBox=null;
    computeTileBox(mesh);
    assert.deepEqual(mesh.boundingBox,expected);
  }
});

test("moving city fixtures keep their instance index, bounds margin and partial GPU uploads",()=>{
  const batch=new InstanceBatch();
  let move!:(m:T.Matrix4)=>void;
  for (let i=0;i<300;i++) {
    batch.add(new T.Matrix4().makeTranslation(i,0,0), new T.Color(), i===257 ? set=>{move=set;} : undefined);
  }
  const mesh=batch.finish(new T.BoxGeometry(),new T.MeshBasicMaterial());
  assert.equal(mesh.boundingBox!.max.y,3.5);
  const next=new T.Matrix4().makeTranslation(257,2,1);
  move(next);
  const actual=new T.Matrix4();
  mesh.getMatrixAt(257,actual);
  assert.deepEqual(actual,next);
  mesh.getMatrixAt(256,actual);
  assert.equal(actual.elements[13],0);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:257*16,count:16}]);
  assert.equal(mesh.instanceMatrix.version,1);
});

test("a garage door can move while its tile only draws the house",()=>{
  const shells=new InstanceBatch(),trim=new InstanceBatch();
  let move!:(m:T.Matrix4)=>void;
  shells.add(new T.Matrix4(),new T.Color());
  trim.add(new T.Matrix4().makeTranslation(4,1,0),new T.Color(),set=>move=set);
  const mesh=shells.finish(new T.BoxGeometry(),new T.MeshBasicMaterial(),trim);
  mesh.count=shells.length;
  const raised=new T.Matrix4().makeTranslation(4,3,1);
  move(raised);
  assert.ok(mesh.boundingBox!.containsPoint(new T.Vector3(4,3,1)));
  mesh.count=mesh.instanceMatrix.count;
  const actual=new T.Matrix4();
  mesh.getMatrixAt(0,actual);
  assert.deepEqual(actual,new T.Matrix4());
  mesh.getMatrixAt(1,actual);
  assert.deepEqual(actual,raised);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:16,count:16}]);
});
