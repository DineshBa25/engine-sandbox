// Compare the same 38 near and distant highway meshes in fresh processes.
// The canvas stub excludes actual rasterization. Hashing runs after timing.
import "./bench-city-fixture";
import {Group,Mesh} from "three";
import {createHash} from "node:crypto";
import {buildTerrain} from "../src/city/highlands/terrain";
import {scenery} from "../src/city/scenery";

const world=new Group(),city=scenery(world);
const before=world.children.length;
const steps=buildTerrain(city);
const samples:number[]=[];
for(;;) {
  const start=process.threadCpuUsage();
  const next=steps.next();
  const {user,system}=process.threadCpuUsage(start);
  samples.push((user+system)/1000);
  if(next.done)break;
}
const hash=createHash("sha256");
let meshes=0,vertices=0,triangles=0;
for(const tile of world.children.slice(before)) {
  if(!(tile instanceof Mesh))throw Error(tile.name);
  const g=tile.geometry;
  meshes++;
  vertices+=g.attributes.position.count;
  triangles+=g.index.count/3;
  hash.update(JSON.stringify([tile.name,tile.userData.middle,tile.userData.far,tile.receiveShadow]));
  for(const key of ["position","normal","color","uv"])
    if(g.attributes[key])hash.update(g.attributes[key].array);
  hash.update(g.index.array);
}
console.log(JSON.stringify({meshes,vertices,triangles,digest:hash.digest("hex"),steps:samples.length,
  peakMs:Math.max(...samples),totalMs:samples.reduce((a,b)=>a+b,0)}));
