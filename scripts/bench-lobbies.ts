// Measure a first build of the four hotel interiors. As in bench-balcony,
// canvas painting, browser uploads and the rest of the city are excluded.
import "./bench-city-fixture";
import {Mesh} from "three";
import {createHash} from "node:crypto";
import {hotels} from "../src/city/parking/hotels";
import {buildLobbyDecor,lobbyStyles} from "../src/city/parking/salon";

const hash=createHash("sha256");
let meshes=0, vertices=0, triangles=0;
const times:number[]=[];
for(const hotel of hotels) {
  const work=buildLobbyDecor(lobbyStyles[hotel.style],hotel.style,16,undefined,hotel);
  for(;;) {
    const start=process.threadCpuUsage();
    const step=work.next();
    const {user,system}=process.threadCpuUsage(start);
    times.push((user+system)/1000);
    if(!step.done)continue;
    step.value.updateMatrixWorld();
    step.value.traverse(obj=>{
      if(!(obj instanceof Mesh))return;
      const g=obj.geometry;
      meshes++;
      vertices+=g.attributes.position.count;
      triangles+=(g.index?.count??g.attributes.position.count)/3;
      hash.update(JSON.stringify([obj.name,obj.matrixWorld.elements]));
      for(const key of ["position","normal","color","uv"])
        if(g.attributes[key])hash.update(g.attributes[key].array);
      if(g.index)hash.update(g.index.array);
    });
    break;
  }
}
console.log(JSON.stringify({steps:times.length,peakMs:Math.max(...times),totalMs:times.reduce((a,b)=>a+b,0),
  meshes,vertices,triangles,digest:hash.digest("hex")}));
