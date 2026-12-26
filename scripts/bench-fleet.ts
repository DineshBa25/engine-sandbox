// Bundle with esbuild for Node. Measure procedural traffic separately
// from registering the two GLBs, after decoding and before scene packing.
import "./bench-city-fixture";
import {Group, Mesh, type Object3D} from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {buildFleet} from "../src/city/fleet";
let seed=421;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const models=new Map<string,Object3D>();
for(const id of ["sierra","integra"]) {
  const b=readFileSync("models/traffic/"+id+".glb");
  const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");
  models.set(id,gltf.scene.children[0]);
}
const world=new Group(), work=buildFleet(world,[]);
const times:number[]=[];
let next;
do {
  const previous=process.threadCpuUsage();
  next=work.next();
  const cpu=process.threadCpuUsage(previous);
  times.push((cpu.user+cpu.system)/1000);
} while(!next.done);
const downloaded=process.threadCpuUsage();
for(const kind of ["sierra","integra"] as const) next.value.register(kind,models.get(kind)!);
const {user,system}=process.threadCpuUsage(downloaded);
let elements=0,vertices=0,bytes=0,indexed=0,parts=0,top=0;
const hash=createHash("sha256");
for(const m of world.children) {
  if(!(m instanceof Mesh))throw Error(m.name);
  const g=m.geometry;
  parts++;
  if(g.index){indexed++;bytes+=g.index.array.byteLength;}
  const count=g.index?.count??g.attributes.position.count;
  elements+=count;
  vertices+=g.attributes.position.count;
  top=Math.max(top,g.attributes.position.count);
  hash.update(JSON.stringify([m.material.type,m.material.vertexColors,m.material.transparent,count]));
  const check=g.index?g.toNonIndexed():g;
  for(const key of Object.keys(g.attributes).sort()){
    const data=g.attributes[key];
    bytes+=data.array.byteLength;
    hash.update(key);
    hash.update(check.attributes[key].array);
  }
}
console.log(JSON.stringify({parts,indexed,top,vertices,elements,bytes,digest:hash.digest("hex"),steps:times.length,
    peakMs:Math.max(...times),buildMs:times.reduce((a,b)=>a+b,0),downloadedMs:(user+system)/1000}));
