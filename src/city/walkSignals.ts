import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { countdownLength, crossings, walkCountdown, walkTime, walkWindow, type Junction } from "./junctions";
import type { Crosswalks } from "./crosswalks";

const columns=countdownLength+1;

function digits(c:CanvasRenderingContext2D,seconds:number) {
  // Amber seven-segment readout. Keep the ones lit while the hand blinks.
  const segments=["abcdef","bc","abdeg","abcdg","bcfg","acdfg","acdefg","abc","abcdefg","abcdfg"];
  const text=String(seconds);
  c.lineWidth=5.7;
  for(let i=0;i<text.length;i++) {
    const x=(text.length===1 ? 86:74)+24*i;
    const mask=segments[Number(text[i])];
    const lines=[[2,26,15,26],[17,29,17,45],[17,51,17,67],[2,70,15,70],
      [0,51,0,67],[0,29,0,45],[2,48,15,48]];
    for(let j=0;j<lines.length;j++){
      const [a,b,d,e]=lines[j];
      c.strokeStyle=mask.includes("abcdefg"[j]) ? "#ffab41":"#231f1a";
      c.beginPath();c.moveTo(x+a,b);c.lineTo(x+d,e);c.stroke();
    }
  }
}

function face(c:CanvasRenderingContext2D,index:number) {
  const count=index%columns;
  c.fillStyle="#10161c";c.fillRect(0,0,128,96);
  c.strokeStyle="#606567";c.lineWidth=1.7;
  c.strokeRect(2,2,124,92);
  c.fillStyle="#070b0f";c.fillRect(6,7,116,82);
  c.fillStyle="#9095a0";
  for(const x of [6,122])for(const y of [6,90]){
    c.beginPath();c.arc(x,y,1.7,0,Math.PI*2);c.fill();
  }
  c.lineCap=c.lineJoin="round";
  if(index===columns) {
    c.strokeStyle=c.fillStyle="#dcfff0";
    c.beginPath(); c.arc(66,18,8,0,Math.PI*2); c.fill();
    c.lineWidth=10;
    c.beginPath();
    c.moveTo(63,32); c.lineTo(60,54); c.lineTo(78,67); c.lineTo(86,81);
    c.moveTo(59,55); c.lineTo(50,71); c.lineTo(38,81);
    c.moveTo(39,51); c.lineTo(47,38); c.lineTo(64,32);
    c.lineTo(77,46); c.lineTo(92,51);
    c.stroke();
    return;
  }
  if(count)digits(c,count);
  if(index>columns)return;
  if(!count)c.translate(26,0);
  c.strokeStyle=c.fillStyle="#ff5729";
  c.beginPath();c.arc(35,59,21,0,Math.PI*2);c.fill();
  c.lineWidth=9;
  c.beginPath();
  for(let finger=0;finger<4;finger++) {
    const x=18+finger*11;
    c.moveTo(x,56); c.lineTo(x,[25,16,21,29][finger]);
  }
  c.moveTo(48,70); c.lineTo(64,43);
  c.stroke();
}

// One atlas and one draw for every corner. The top row has a raised
// hand. The bottom row holds WALK and the digits alone during a flash.
export function walkSignals(world:T.Group) {
  const map=canvasMap(112*columns,84*2,c=>{
    c.scale(.875,.875);
    for(let i=0;i<columns*2;i++) {
      c.save();
      c.translate(128*(i%columns),i>=columns ? 96:0);
      face(c,i);
      c.restore();
    }
  });
  const geometry=new T.PlaneGeometry(.62,.464);
  const tile=new T.InstancedBufferAttribute(new Float32Array(crossings.length*8),1);
  geometry.setAttribute("tile",tile);
  const material=new T.MeshBasicMaterial({toneMapped:false,map});
  material.onBeforeCompile=shader=>{
    shader.vertexShader="attribute float tile;\n"+shader.vertexShader.replace(
      "#include <uv_vertex>","#include <uv_vertex>\n"+
      "vMapUv=(vMapUv+vec2(mod(tile,"+columns+".),1.-step("+columns+".,tile)))/vec2("+columns+".,2.);");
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
    // Four corners, two faces each, all share the same exclusive phase.
    for(let i=0;i<nodes.length;i+=8) {
      const node=nodes[i],t=people ? people.elapsed(node,seconds):walkTime(node,seconds);
      const walk=people ? people.phase(node,seconds)==="walk":t>=0 && t<walkWindow;
      const count=walkCountdown(t);
      const index=walk ? columns:count && t%1>=.5 ? columns+count:count;
      if(tile.getX(i)===index)continue;
      tile.array.fill(index,i,i+8);
      tile.needsUpdate=true;
    }
  }
  return {corner,update};
}
