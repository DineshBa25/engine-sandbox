import {test} from "node:test";
import assert from "node:assert/strict";
import {Group, Vector3} from "three";
import {CityLayer} from "../src/city/cityLayer";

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
