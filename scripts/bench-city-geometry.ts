// Compare expanded triangle attributes across builds without depending on
// how a part stores its vertices. Count shared buffers once, before expansion.
import {createHash} from "node:crypto";
import {BufferGeometry,Mesh} from "three";
import {buildCity} from "./bench-city-fixture";

let seed=421;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const cpu=process.cpuUsage(), start=performance.now();
const field=buildCity();
const elapsed=performance.now()-start, peak=process.resourceUsage().maxRSS;
const {user,system}=process.cpuUsage(cpu);
const buffers=new Set<ArrayBufferLike>();
const seen=new Set<BufferGeometry>();
const digest=createHash("sha256");
let bytes=0,vertices=0,triangles=0;
field.world.traverse(m=>{
  if(!(m instanceof Mesh) || seen.has(m.geometry))return;
  const g:BufferGeometry=m.geometry;
  seen.add(g);
  for(const attribute of [g.index,...Object.values(g.attributes)]) {
    if(!attribute || buffers.has(attribute.array.buffer))continue;
    buffers.add(attribute.array.buffer);
    bytes+=attribute.array.buffer.byteLength;
  }
  if(!g.attributes.position)return;
  vertices+=g.attributes.position.count;
  const expanded=g.index ? g.toNonIndexed():g;
  triangles+=expanded.attributes.position.count/3;
  for(const key of ["position","normal","color"]) {
    const a=expanded.attributes[key];
    if(a)digest.update(a.array);
  }
});
console.log(JSON.stringify({geometries:seen.size,vertices,triangles,bytes,elapsed:Math.round(elapsed),cpuMs:Math.round((user+system)/1000),
  rssMB:Math.round(peak*1024/1e6),digest:digest.digest("hex")}));
field.dispose();
