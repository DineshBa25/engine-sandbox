import {test} from "node:test";
import assert from "node:assert/strict";
import {Group, PerspectiveCamera, Vector3} from "three";
import {CityLayer, companionLayer} from "../src/city/cityLayer";
import {cityView} from "../src/city/visibility";

class Marker extends Group {
  visits=0;
  override updateMatrixWorld(force?:boolean) {
    this.visits++;
    super.updateMatrixWorld(force);
  }
  get worldX() { return new Vector3().setFromMatrixPosition(this.matrixWorld).x; }
}

test("the studio skips the entire city but disposal can still visit all its children",()=>{
  const scene=new Group(), city=new CityLayer(), outside=new CityLayer();
  const tree=new Marker(), garage=new Marker(), car=new Marker();
  scene.add(city,car);
  city.add(outside,garage);
  outside.add(tree);
  scene.updateMatrixWorld();
  city.visible=false;
  for(let i=0;i<10;i++)scene.updateMatrixWorld();
  assert.deepEqual([tree.visits,garage.visits,car.visits],[1,1,11]);
  const visited=new Set();
  scene.traverse(node=>visited.add(node));
  assert.deepEqual(visited,new Set([scene,car,city,outside,tree,garage]));
  city.visible=true;
  scene.updateMatrixWorld();
  assert.deepEqual([tree.visits,garage.visits,car.visits],[2,2,12]);
});

test("the garage still moves while the outdoor layer sleeps, and the first outdoor frame is current",()=>{
  const city=new CityLayer(), outside=new CityLayer(), tram=new Marker(), lift=new Marker();
  city.add(outside,lift);
  outside.add(tram);
  city.position.x=100;
  city.updateMatrixWorld();
  outside.visible=false;
  tram.position.x=32;
  lift.position.x=7;
  city.position.x=104;
  city.updateMatrixWorld();
  assert.equal(tram.visits,1);
  assert.equal(lift.worldX,111);
  outside.visible=true;
  city.updateMatrixWorld();
  assert.equal(tram.worldX,136);
  assert.equal(tram.visits,2);
});

test("a static layer remembers a parent movement that occurred only while it was hidden",()=>{
  const parent=new Group(), city=new CityLayer(), tower=new Marker();
  parent.add(city);
  city.add(tower);
  parent.matrixAutoUpdate=city.matrixAutoUpdate=tower.matrixAutoUpdate=false;
  parent.updateMatrixWorld(true);
  city.visible=false;
  parent.position.x=21;
  parent.updateMatrix();
  parent.updateMatrixWorld();
  assert.equal(tower.visits,1);
  city.visible=true;
  parent.updateMatrixWorld();
  assert.equal(tower.worldX,21);
});

const origin={x:0,z:0,height:0,bank:0,pitch:0,heading:0};

test("a companion outside the driver view sleeps until a mirror or the walking camera sees it",()=>{
  const city=new CityLayer(), view=cityView(city), plane=new Marker();
  const remote=companionLayer(plane,view);
  city.add(remote.group);
  city.scale.setScalar(4);
  const driver=new PerspectiveCamera(60,1,.1,8000);
  const rear=driver.clone();
  rear.rotation.y=Math.PI;
  let other={...origin,z:240,x:-8};
  view.prepare(driver);
  remote.place(origin,other,false);
  city.updateMatrixWorld();
  assert.equal(plane.visits,0);

  view.prepare(driver,rear);
  remote.place(origin,other,false);
  city.updateMatrixWorld();
  assert.equal(plane.visits,1);
  assert.equal(plane.worldX,-32);

  // Movement during a walk is resolved against the final camera direction.
  view.defer();
  remote.place(origin,other,false);
  view.prepare(driver);
  city.updateMatrixWorld();
  assert.equal(plane.visits,1);
  other={...other,x:14,bank:.4,pitch:.1,heading:-.3};
  view.defer();
  remote.place(origin,other,false);
  view.prepare(rear);
  city.updateMatrixWorld();
  assert.equal(plane.visits,2);
  assert.equal(plane.worldX,56);
  assert.deepEqual(remote.group.rotation.toArray(),[-.4,.3,-.1,"YZX"]);
});

test("nearby shadows, wing edges, reflections and the 1500 m range use city coordinates",()=>{
  const city=new CityLayer(), view=cityView(city), car=new Marker();
  const remote=companionLayer(car,view);
  city.add(remote.group);
  const eye={...origin,x:450,height:220};
  city.position.set(-eye.x,-eye.height,0);
  const lens=new PerspectiveCamera(90,1,.1,5000);
  function draw(z:number,x=0,jet=false) {
    remote.place(eye,{...eye,x:eye.x+x,z},jet);
    city.updateMatrixWorld();
    return remote.group.visible;
  }
  view.prepare(lens);
  assert.equal(draw(90),true);
  assert.equal(draw(120),false);
  assert.equal(draw(-120,125),true);
  assert.equal(draw(-120,142),false);
  assert.equal(draw(-1499),true);
  assert.equal(draw(-1500),false);
  assert.equal(draw(-40,0,true),false);
  view.defer();
  remote.place(eye,{...eye,z:220},false);
  view.prepare();
  city.updateMatrixWorld();
  assert.equal(car.visits,4);
  assert.equal(car.worldX,0);
});
