// Reproducible CPU benchmark for the same district layout used in the architecture suite.
// The stub canvas excludes real texture painting, GPU uploads and frame rendering.
import {createHash} from "node:crypto";
import * as T from "three";
import assert from "node:assert/strict";
import {computeTileBox} from "../src/city/instanceBatch";
import {scenery} from "../src/city/scenery";
import {destinations} from "../src/city/plan";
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

// Static tiles have a fixed transform and color per instance. The planting
// batches are filled from the camera frustum and use per-vertex color.
const meshes=world.children.slice(offset) as T.InstancedMesh[];
const tiles=meshes.filter(m=>m.instanceMatrix.usage!==T.DynamicDrawUsage);
const dynamic=meshes.filter(m=>m.instanceMatrix.usage===T.DynamicDrawUsage);
// Include every matrix and RGB channel in tile order. Exclude hashing from timing.
let total=0;
const hash=createHash("sha256");
for(const item of tiles){
  total+=item.count;
  hash.update(item.instanceMatrix.array);
  hash.update(item.instanceColor!.array);
}

console.log(JSON.stringify({
  meshes:meshes.length, dynamic:dynamic.length, total, digest:hash.digest("hex"),
  generate:Math.round(generated-start), finish:Math.round(end-generated), ms:Math.round(end-start),
  heapMB:Math.round(before.heapUsed/1e6), buffersMB:Math.round(before.arrayBuffers/1e6),
  rssMB:Math.round(before.rss/1e6), afterMB:Math.round(after.rss/1e6), peakMB:Math.round(peak*1024/1e6),
}));

// npm run bench:scenery -- --walk
// Count static tiles surviving Three's usual sphere test in 64 walking
// views per aspect ratio. Compare each rejection with the city-space box.
if (process.argv.includes("--walk")) {
  world.updateMatrixWorld();
  const camera=new T.PerspectiveCamera(72,1,.1,4500);
  const frustum=new T.Frustum();
  for(const aspect of [400/320,320/480,320/568,568/320,390/844,844/390,768/1024,1366/768]){
    camera.aspect=aspect;
    camera.updateProjectionMatrix();
    const triangles=[0,0],draws=[0,0];
    let dynamicDraws=0,dynamicTriangles=0;
    for(const {x,z} of destinations)for(let i=0;i<8;i++){
      camera.position.set(x,1.69,z);
      camera.rotation.set(0,Math.PI/2-i*Math.PI/4,0,"YXZ");
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      city.detail(x,z,0);
      const earlier=tiles.filter(m=>m.visible && frustum.intersectsObject(m));
      city.view.prepare(camera);
      city.detail(x,z,0);
      for(const mesh of dynamic)if(mesh.visible && mesh.count){
        dynamicDraws++;
        dynamicTriangles+=mesh.count*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
      }
      for(const mesh of earlier){
        const count=mesh.count*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
        triangles[0]+=count;
        draws[0]++;
        assert.equal(mesh.visible,frustum.intersectsBox(mesh.boundingBox!));
        if(mesh.visible){
          triangles[1]+=count;
          draws[1]++;
        }
      }
      city.view.prepare();
      city.detail(x,z,0);
      assert.ok(earlier.every(mesh=>mesh.visible));
    }
    assert.ok(triangles[1]<triangles[0] && draws[1]<draws[0]);
    console.log(JSON.stringify({aspect,triangles,draws,dynamicDraws,dynamicTriangles,
      savedPercent:+(100*(1-triangles[1]/triangles[0])).toFixed(1)}));
  }
}

// npm run bench:scenery -- --bounds
// Use the same tiles for both paths. This check excludes the extra padding for
// moving fixtures, which InstanceBatch adds after computing the initial box.
if (process.argv.includes("--bounds")) {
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
