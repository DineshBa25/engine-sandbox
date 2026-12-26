// Time only the balcony builder on the calling thread. The benchmark uses
// the same city shims as bench-city-geometry. Compare the mesh and collision
// data too, so skipping part of the garden cannot make the result look faster.
import "./bench-city-fixture";
import {createHash} from "node:crypto";
import {Group,Mesh} from "three";
import {scenery} from "../src/city/scenery";
import {houseKit} from "../src/city/highlands/houseKit";
import {buildGardenBalcony} from "../src/city/highlands/veranda";

const house=houseKit(scenery(new Group()));
const contact=house.solid;
const solids:Parameters<typeof contact>[]=[];
house.solid=(...args)=>{
  solids.push(args);
  contact(...args);
};

const times:number[]=[];
const work=buildGardenBalcony(house);
for (;;) {
  const start=process.threadCpuUsage();
  const result=work.next();
  const {user,system}=process.threadCpuUsage(start);
  times.push((user+system)/1000);
  if(result.done)break;
}
for(const part of [house.outside,house.glass,house.glow])house.root.add(new Mesh(part.finish()));
let meshes=0,vertices=0,triangles=0;
const hash=createHash("sha256");
house.root.traverse(object=>{
  if(!(object instanceof Mesh))return;
  const g=object.geometry;
  vertices+=g.attributes.position.count;
  triangles+=(g.index?.count??g.attributes.position.count)/3;
  meshes++;
  for(const key of ["position","normal","color"])if(g.attributes[key])hash.update(g.attributes[key].array);
  if(g.index)hash.update(g.index.array);
});
hash.update(JSON.stringify(solids));
console.log(JSON.stringify({
  steps:times.length,peakMs:Math.max(...times),totalMs:times.reduce((a,b)=>a+b,0),
  meshes,vertices,triangles,solids:solids.length,digest:hash.digest("hex"),
}));
