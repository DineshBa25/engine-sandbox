import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { crossings, walkTime, type Junction } from "./junctions";
import { lastEntry, type Crosswalks } from "./crosswalks";

// One atlas, one draw for all four corners and both crossing directions.
// Tile 0 is the raised hand, 1-11 count down clearance, 12 is WALK.
export function walkSignals(world:T.Group) {
  const tiles=13;
  const map=canvasMap(128*tiles,96,c=>{
    for(let i=0;i<tiles;i++) {
      c.save();
      c.translate(128*i,0);
      c.fillStyle="#0b1017";
      c.fillRect(0,0,128,96);
      c.lineCap=c.lineJoin="round";
      if(i===12) {
        c.strokeStyle=c.fillStyle="#dcfff0";
        c.beginPath(); c.arc(66,16,9,0,Math.PI*2); c.fill();
        c.lineWidth=11;
        c.beginPath();
        c.moveTo(63,32); c.lineTo(60,54); c.lineTo(78,67); c.lineTo(86,82);
        c.moveTo(59,55); c.lineTo(50,71); c.lineTo(38,82);
        c.moveTo(39,51); c.lineTo(47,38); c.lineTo(64,32);
        c.lineTo(77,46); c.lineTo(92,51);
        c.stroke();
      } else {
        c.strokeStyle=c.fillStyle="#ff5328";
        if(i===0) c.translate(27,0);
        c.beginPath();
        c.arc(35,59,21,0,Math.PI*2); c.fill();
        c.lineWidth=9;
        c.beginPath();
        for(let finger=0;finger<4;finger++) {
          const x=18+finger*11;
          c.moveTo(x,56); c.lineTo(x,[25,16,21,29][finger]);
        }
        c.moveTo(48,70); c.lineTo(64,43);
        c.stroke();
        if(i) {
          c.fillStyle="#ffb341"; c.font="bold 53px monospace";
          c.textAlign="center"; c.fillText(String(i),95,68,56);
        }
      }
      c.restore();
    }
  });
  const geometry=new T.PlaneGeometry(.62,.464);
  const tile=new T.InstancedBufferAttribute(new Float32Array(crossings.length*8),1);
  geometry.setAttribute("tile",tile);
  const material=new T.MeshBasicMaterial({toneMapped:false,map});
  material.onBeforeCompile=shader=>{
    shader.vertexShader="attribute float tile;\n"+shader.vertexShader.replace(
      "#include <uv_vertex>","#include <uv_vertex>\nvMapUv.x=(vMapUv.x+tile)/"+tiles+".;");
  };
  const boards=new T.InstancedMesh(geometry,material,tile.count);
  boards.name="Pedestrian signals";
  world.add(boards);
  const m=new T.Matrix4(),nodes:Junction[]=[];
  function corner(node:Junction,x:number,z:number,dx:number,dz:number) {
    for(const [a,b] of [[dx,dz],[-dz,dx]]) {
      m.makeRotationY(Math.atan2(a,b)).setPosition(x+.348*a,2.55,z+.348*b);
      boards.setMatrixAt(nodes.length,m);
      nodes.push(node);
    }
  }
  function update(seconds:number,people?:Crosswalks) {
    for(let i=0;i<nodes.length;i++) {
      const node=nodes[i],t=walkTime(node,seconds);
      const walk=people ? people.phase(node,seconds)==="walk":t>=0 && t<lastEntry;
      const index=walk ? 12:t>=lastEntry ? Math.ceil(13-t):0;
      if(tile.getX(i)===index) continue;
      tile.setX(i,index);
      tile.needsUpdate=true;
    }
  }
  return {corner,update};
}
