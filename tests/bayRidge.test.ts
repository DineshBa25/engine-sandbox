import {test} from "node:test";
import assert from "node:assert/strict";
import {bay,bayPoint} from "../src/aircraft/gannet";
import {bayRidge} from "../src/city/aviation/bayRidge";
import {bayBuildings} from "../src/city/aviation/bayBuildings";
import {obstacles} from "../src/city/plan";

test("The north ridge follows its rendered triangles and stays out of the 09L approach",()=>{
  const {mesh,elevation}=bayRidge();
  const {index,attributes:{position}}=mesh.geometry;
  let highest=0;
  for(let i=0;i<index!.count;i+=3){
    const a=index!.getX(i),b=index!.getX(i+1),c=index!.getX(i+2);
    const x=(position.getX(a)+position.getX(b)+position.getX(c))/3;
    const z=(position.getZ(a)+position.getZ(b)+position.getZ(c))/3;
    const y=(position.getY(a)+position.getY(b)+position.getY(c))/3;
    assert.ok(Math.abs(elevation(bay.x+x,bay.z+z)-y)<.001);
    highest=Math.max(highest,y);
  }
  assert.ok(highest>500);
  for(let u=-960;u<4180;u+=40){
    assert.ok(elevation(...bayPoint(u,0))<0);
    assert.ok(Math.abs(elevation(...bayPoint(u,-2216))-.7)<.001);
  }
});

test("A 738 can pass over a Gannet podium and beside the cut corner of its tower",()=>{
  const grid=obstacles(),sky=bayBuildings(grid);
  const [x,z]=bayPoint(1360,-1667);
  sky.building(1667,1360,0,93,114,16,"#bbbbbb",6);
  sky.building(1667,1360,16,52,52,39,"#885544",6);
  assert.ok(grid.blocked(x+34,z,15,2));
  assert.ok(!grid.blocked(x+34,z,17,2));
  assert.ok(grid.blocked(x+25,z,53,2));
  assert.ok(!grid.blocked(x+25,z+25,53,2));
  assert.ok(!grid.blocked(x,z,55.1,2));
  assert.ok(!grid.blocked(x+25,z+25,53,0));
});
