// Reproducible CPU benchmark for the same district layout used in the architecture suite.
// The stub canvas excludes real texture painting, GPU uploads and frame rendering.
import {createHash} from "node:crypto";
import * as T from "three";
import assert from "node:assert/strict";
import {computeTileBox} from "../src/city/instanceBatch";
import {scenery} from "../src/city/scenery";
import {streetNetwork} from "../src/city/streets";
import {districts} from "../src/city/districts";
import {viaduct} from "../src/city/rail/viaduct";
import {taxiStands} from "../src/city/taxi/stands";
import {shelters} from "../src/city/bus/shelters";

const brush=new Proxy({},{get:()=>()=>brush});
Object.assign(globalThis,{
  document:{createElement:()=>({getContext:()=>brush})},
  window:{addEventListener(){},removeEventListener(){}},
});

const start=performance.now();
const world=new T.Group();
const city=scenery(world);
streetNetwork(city);
districts(city);
viaduct(city);
taxiStands(city);
shelters(city);
const generated=performance.now();
const before=process.memoryUsage();
const offset=world.children.length;
city.finish();
const end=performance.now();
const peak=process.resourceUsage().maxRSS;
const after=process.memoryUsage();

// Include every matrix and RGB channel in tile order. Exclude hashing from timing.
let total=0;
const hash=createHash("sha256");
for(const item of world.children.slice(offset) as T.InstancedMesh[]){
  total+=item.count;
  hash.update(item.instanceMatrix.array);
  hash.update(item.instanceColor!.array);
}

console.log(JSON.stringify({
  meshes:world.children.length-offset, total, digest:hash.digest("hex"),
  generate:Math.round(generated-start), finish:Math.round(end-generated), ms:Math.round(end-start),
  heapMB:Math.round(before.heapUsed/1e6), buffersMB:Math.round(before.arrayBuffers/1e6),
  rssMB:Math.round(before.rss/1e6), afterMB:Math.round(after.rss/1e6), peakMB:Math.round(peak*1024/1e6),
}));

// npm run bench:scenery -- --bounds
// Use the same tiles for both paths. This check excludes the extra padding for
// moving fixtures, which InstanceBatch adds after computing the initial box.
if (process.argv.includes("--bounds")) {
  const tiles=world.children.slice(offset) as T.InstancedMesh[];
  for (const mesh of tiles) {
    mesh.computeBoundingBox();
    const expected=mesh.boundingBox!.clone();
    computeTileBox(mesh);
    assert.deepEqual(mesh.boundingBox,expected);
  }
  function measure(compute:(mesh:T.InstancedMesh)=>void) {
    const start=process.cpuUsage();
    for (const mesh of tiles) compute(mesh);
    const elapsed=process.cpuUsage(start);
    return (elapsed.user+elapsed.system)/1000;
  }
  const reference=(mesh:T.InstancedMesh)=>mesh.computeBoundingBox();
  const stock:number[]=[], affine:number[]=[];
  for (let i=-4;i<15;i++) {
    const first=i%2===0;
    const a=measure(first ? reference : computeTileBox);
    const b=measure(first ? computeTileBox : reference);
    if (i>=0) {
      stock.push(first ? a : b);
      affine.push(first ? b : a);
    }
  }
  const median=(xs:number[])=>xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)];
  console.log(JSON.stringify({
    identical:tiles.length,instances:total,pairs:stock.length,
    stockMedianCpuMs:median(stock),affineMedianCpuMs:median(affine),
  }));
}
