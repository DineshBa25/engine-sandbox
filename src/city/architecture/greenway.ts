import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { curbHeight, lawnHeight } from "../paving";
import { halfRoad, type Block } from "../plan";
import { ridgeJunction } from "../junctions";
import { reflectiveSigns } from "../routeSigns";
import type { City } from "../scenery";
import { streetAt } from "../streetNames";

export const pathHalf=1.27;
const pathTop=.154, ramp=2.35, setback=5.4, pier=2.34;
const iron="#243b3d",cream="#e9daba",timber="#a26136",cedar="#754226",stone="#938777";
const face=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);

export function libraryGate(b:Block,inset:number,reserve:number) {
  const street=ridgeJunction.x,side=Math.sign(b.x-street);
  if(b.z<108 || b.x-side*(b.length/2+halfRoad)!==street)return;
  const start=street+side*(halfRoad+inset);
  return {x:start+side*setback,z:b.z,side,reserve,span:b.length-2*inset,
    to:streetAt(2*b.x-street),from:streetAt(street)};
}
export type TrailGate=NonNullable<ReturnType<typeof libraryGate>>;

function path(city:City,{x,z,side,span}:TrailGate) {
  const middle=x+side*(span/2-setback),flat=span-2*ramp;
  city.box("#d6c7a8",middle,pathTop-.09,z,flat,.18,pathHalf*2);
  city.pavingTops.add(middle,z,flat,pathHalf*2,pathTop);
  // Both aprons rise 94 mm at 4%. Rotate around the top of the slab so
  // its edge and the tire and walking samples meet the sidewalk exactly.
  const rise=pathTop-curbHeight;
  for(const s of [-1,1]) {
    const a=middle+s*(span-ramp)/2,y=curbHeight+rise/2;
    const angle=-s*Math.atan2(rise,ramp);
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle);
    city.part("box","#c8bfae",a+.09*Math.sin(angle),y-.09*Math.cos(angle),z,
      Math.hypot(ramp,rise),.18,pathHalf*2,false,q);
    city.pavingTops.add(a,z,ramp,pathHalf*2,y,-s*rise/ramp);
    for(const d of [-1,0,1])city.part("box","#827b72",a+d*.64,y-d*.64*s*rise/ramp,z,
      .022,.004,pathHalf*2,true,q);
  }
}

export function trailEntrance(city:City,gate:TrailGate) {
  const {x,z,side}=gate;
  const {box,part,solids,shade}=city;
  path(city,gate);
  for(const s of [-1,1]) {
    const v=z+s*pier;
    box(stone,x,lawnHeight+.475,v,.93,.95,.93);
    box(cream,x,1.124,v,1.01,.11,1.01,true);
    box(timber,x,2.68,v,.417,3.06,.417);
    solids.add(x,v,1.01,1.01,1.18);
    solids.add(x,v,.417,.417,4.2);
    for(const h of [1.24,2.96,3.95])box(iron,x,h,v,.453,.129,.453,true);
    for(const t of [-1,1]) {
      box("#6a6259",x,.602+.171*t,v,.938,.022,.938,true);
      box(cedar,x+.21*t,3.945,v,.106,.308,1.28,true);
    }
    // Shielded lantern, with the light under the cap facing the path.
    const u=x-side*.332;
    box(iron,u,2.31,v,.38,.61,.404,true);
    part("light","#ffdfaa",u-side*.072,2.323,v,.36,.45,.35);
    box(iron,u,2.674,v,.55,.136,.586,true);
    shade.pool(u,v,6.4,false,.69);
    shade.posts.push({x:u,y:2.32,z:v,facing:-s});
    bed(city,gate,s);
  }
  box(cedar,x,3.051,z,.448,.148,5.26);
  box(iron,x,3.544,z,.238,.914,4.35);
  box(timber,x,4.084,z,.532,.25,5.73);
  part("roof","#384b4d",x,4.707,z,5.98,1.04,1.95,false,face);
  box(iron,x,5.225,z,2.08,.111,.198,true);
  for(const s of [-1,1]){
    box(iron,x,4.193,z+s*2.942,2.02,.144,.144,true);
    for(const t of [-1,1])city.beam(cream,[x+t*.979,4.218,z+s*2.96],[x+t*.979,5.23,z],.103);
  }
  solids.add(x,z,1.95,5.98,5.28,2.977);
}

function bed(city:City,{x,z,side}:TrailGate,s:number) {
  const u=x-side*2.62,v=z+s*2.56;
  city.box(stone,u,lawnHeight+.128,v,4.02,.256,1.57,true);
  city.box("#654539",u,.386,v,3.77,.05,1.31,true);
  city.solids.add(u,v,4.02,1.57,.415);
  const bloom=["#eca055","#db785e","#ae95c6","#f2d58c"][Math.floor(z/56)%4];
  for(let i=-2;i<=2;i++) {
    const a=u+i*side*.698,h=.47+.38*(i+2)/4;
    city.part("leaf",i%2 ? "#517242":"#345b47",a,.38+h*.35,v+s*.12,.99,h,1.19,true);
    for(const t of [-1,1])city.part("leaf",t>0 ? bloom:"#e8d7bb",a+t*.154,.38+h*.79,v+s*t*.28,.364,.237,.328,true);
  }
}

// One atlas entry per named street. The sign on the reverse face directs
// walkers coming the other way, with correctly oriented lettering.
export function trailSigns(city:City,gates:TrailGate[]) {
  if(!gates.length)return;
  const names=[...new Set(gates.flatMap(g=>[g.from,g.to]))];
  const height=128*names.length;
  const map=canvasMap(512,height,c=>{
    c.textAlign="center";
    names.forEach((name,row)=>{
      c.save();
      c.translate(0,row*128);
      c.fillStyle="#114a41";
      c.fillRect(0,0,512,128);
      c.strokeStyle="#edd4a1";
      c.lineWidth=3;
      c.strokeRect(8,8,496,112);
      c.fillStyle="#f4bd60";
      c.beginPath();c.arc(66,63,40,0,Math.PI*2);c.fill();
      c.fillStyle="#114a41";
      for(const y of [29,46,63]){
        c.beginPath();c.moveTo(66,y);c.lineTo(43,y+27);c.lineTo(89,y+27);c.fill();
      }
      c.fillRect(62,84,8,21);
      c.fillStyle="#f7d98d";
      c.font="bold 26px sans-serif";
      c.fillText("P I N E   H I L L S",282,46);
      c.fillStyle="#fffce8";
      c.font="bold 53px sans-serif";
      c.fillText(name,282,101,314);
      c.fillRect(459,43,8,53);
      c.beginPath();c.moveTo(463,28);c.lineTo(442,53);c.lineTo(484,53);c.fill();
      c.restore();
    });
  });
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const {x,z,side,to,from} of gates)for(const d of [side,-side]){
    const row=names.indexOf(d===side ? to:from),base=positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(x-d*.13,3.106+v*.86,z+(u-.5)*d*4.066);
      uv.push(u,1-(row+1-v)/names.length);
    }
    indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  const signs=reflectiveSigns(city,map,positions,uv,indices);
  signs.name="Pine Hills / greenway signs";
  city.world.add(signs);
}
