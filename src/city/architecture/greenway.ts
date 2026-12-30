import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { curbHeight, lawnHeight, pathTop } from "../paving";
import { halfRoad, seeded, type Block } from "../plan";
import { centralAvenue, centralBlocks, trailSeat, pocket, trailPocket } from "../central";
import { ridgeJunction } from "../junctions";
import { reflectiveSigns } from "../routeSigns";
import type { City } from "../scenery";
import { streetAt } from "../streetNames";

export const pathHalf=1.27;
const ramp=2.35, setback=5.4, pier=2.34;
const iron="#243b3d",cream="#e9daba",timber="#a26136",cedar="#754226",stone="#938777";
const face=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);

function streetGate(street:number,b:Block,inset:number,reserve:number) {
  const side=Math.sign(b.x-street);
  if(b.z<108 || b.x-side*(b.length/2+halfRoad)!==street)return;
  const start=street+side*(halfRoad+inset);
  return {street,x:start+side*setback,z:b.z,side,reserve,span:b.length-2*inset,
    to:streetAt(2*b.x-street),from:streetAt(street)};
}
export const libraryGate=(b:Block,inset:number,reserve:number)=>streetGate(ridgeJunction.x,b,inset,reserve);
export function centralGate(b:Block,inset:number,reserve:number) {
  if(centralBlocks.some(block=>b.z===block.mid))return streetGate(centralAvenue,b,inset,reserve);
}
export type TrailGate=NonNullable<ReturnType<typeof libraryGate>>;

function path(city:City,{x,z,side,span}:TrailGate) {
  const middle=x+side*(span/2-setback),flat=span-2*ramp;
  city.part("trail","#d6c7ae",middle,pathTop-.09,z,flat,.18,pathHalf*2);
  city.pavingTops.add(middle,z,flat,pathHalf*2,pathTop);
  // Both aprons rise 94 mm at 4%. Rotate around the top of the slab so
  // its edge and the tire and walking samples meet the sidewalk exactly.
  const rise=pathTop-curbHeight;
  for(const s of [-1,1]) {
    const a=middle+s*(span-ramp)/2,y=curbHeight+rise/2;
    const angle=-s*Math.atan2(rise,ramp);
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle);
    city.part("trail","#d6c7ae",a+.09*Math.sin(angle),y-.09*Math.cos(angle),z,
      Math.hypot(ramp,rise),.18,pathHalf*2,false,q);
    city.pavingTops.add(a,z,ramp,pathHalf*2,y,-s*rise/ramp);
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
  if(gate.street===centralAvenue){
    // Open rafters let daylight reach the walk between the two gardens.
    for(let i=-4;i<=4;i++)box(cedar,x,4.31,z+i*.69,1.82,.202,.144,true);
    for(const s of [-1,1])box(iron,x+s*.72,4.448,z,.094,.074,5.99,true);
    solids.add(x,z,1.82,5.99,4.49,2.977);
    for(const along of [-1,1]){
      const pad=trailPocket(z,side,along);
      city.part("trail","#d3c2ab",pad.x,curbHeight-.09,pad.z,pocket.depth,.18,pocket.width);
      city.pavingTops.add(pad.x,pad.z,pocket.depth,pocket.width,curbHeight);
      garden(city,gate,pad.x+side*pocket.depth/2,pad.z,along);
    }
    trailBench(city,gate);
    trailLights(city,gate);
    return;
  }
  part("roof","#384b4d",x,4.707,z,5.98,1.04,1.95,false,face);
  box(iron,x,5.225,z,2.08,.111,.198,true);
  for(const s of [-1,1]){
    box(iron,x,4.193,z+s*2.942,2.02,.144,.144,true);
    for(const t of [-1,1])city.beam(cream,[x+t*.979,4.218,z+s*2.96],[x+t*.979,5.23,z],.103);
  }
  solids.add(x,z,1.95,5.98,5.28,2.977);
}

function garden(city:City,gate:TrailGate,edge:number,z:number,along:number){
  const {side}=gate;
  const roll=seeded(Math.round(15971+edge*7+z*25));
  const width=pocket.width;
  const tree=edge+side*(2.24+roll()*.61);
  const seat=along===side;
  city.tree(tree,z+.69*along,9.34+roll()*1.82,false,seat ? "#c6a252":"#49914f");
  // The low stone edging returns up both sides of the landing. Leave an
  // open place alongside the end of the bench and in front of each bowl.
  for(const s of [-1,1]){
    city.box("#90816f",edge-side*pocket.depth/2,.09,z+s*(width/2+.052),pocket.depth,.129,.104,true);
  }
  const x=edge+side*.65;
  city.box("#927a65",x,(.338+curbHeight)/2,z,1.32,.338-curbHeight,width,true);
  city.box("#c8b89f",x,.347,z,1.342,.058,width+.064,true);
  city.box("#544234",x,.378,z,1.126,.034,width-.18,true);
  city.solids.add(x,z,1.34,width+.064,.87);
  // Two staggered rows leave glimpses of soil at the front of the bed.
  const bloom=gate.z>250 ? ["#de7158","#ffd489"]:["#ad8cd6","#ffbc72"];
  for(let j=-3;j<=3;j++){
    const v=z+j*.56,h=.59+.41*roll();
    city.part("shrub",j%2 ? "#b6d4ac":"#e3d795",x+side*.22,.374+h*.37,v,1.14,h,1.16,true);
    city.part("shrub","#c9ebbd",x-side*.29,.476,v,.66,.399,.741,true);
    for(const d of [-1,1]){
      const a=x-side*(d>0 ? .081:.367);
      const y=d>0 ? .38+h*.68:.64;
      city.part("blossom",bloom[Number(d>0)],a,y,v+d*.16,.299,.257,.367,true);
    }
  }
}

function trailLights(city:City,{x,z,span,side}:TrailGate){
  // The existing firs are at least 2.86 m from the centre. Keep the
  // lamps in the narrow strip between their trunks and the stone walk.
  const count=Math.floor((span-setback)/10.4);
  for(let i=0;i<count;i++){
    const s=side*(i%2 ? -1:1),v=z+s*1.84;
    const u=x+side*((i+.82)*(span-setback)/(count+.42));
    city.box(stone,u,.173,v,.394,.113,.394,true);
    city.box(iron,u,.536,v,.191,.662,.191,true);
    city.box(cedar,u,.519,v,.207,.462,.207,true);
    city.part("light","#ffdfa0",u,.958,v,.168,.186,.168,true);
    city.box(iron,u,1.081,v,.268,.078,.268,true);
    city.box(timber,u,1.133,v,.191,.032,.191,true);
    city.solids.add(u,v,.282,.282,1.15);
    city.shade.pool(u,v,6.68,false,.85);
    for(const d of [-1,1]){
      for(let j=0;j<3;j++){
        const a=u+d*(.6+j*.67);
        city.part("shrub",j===1 ? "#dfeba5":"#bdd9bb",a,.292,v,.94,.48+.062*j,.811,true);
        city.part("blossom",d===side ? "#eea051":"#eed5ca",a,.47+.048*j,v-s*.087,.284,.24,.313,true);
      }
    }
  }
}

function trailBench(city:City,gate:TrailGate) {
  const {side}=gate;
  cedarBench(city,trailSeat(gate.z,side),side);
}

export function cedarBench(city:City,{x,z}:{x:number;z:number},side:number){
  const {box,solids}=city;
  for(const d of [-1,1]) {
    const u=z+d*.849;
    box(stone,x,(.211+curbHeight)/2,u,.68,.211-curbHeight,.214,true);
    box(iron,x,.366,u,.14,.31,.11,true);
    box(iron,x,.511,u,.60,.061,.107,true);
    city.beam(iron,[x+side*.228,.513,u],[x+side*.34,1.097,u],.084);
    box(iron,x-side*.156,.643,u,.062,.244,.062,true);
    box(iron,x+side*.055,.759,u,.492,.052,.084,true);
  }
  for(let i=-2;i<=2;i++)box(i%2 ? timber:cedar,x+i*.107,.566,z,.096,.054,2.02,true);
  for(let i=0;i<3;i++)box(i===1 ? cedar:timber,x+side*(.2+i*.026),.741+i*.138,z,.066,.116,2.02,true);
  // A wider end on one arm supports the player's takeaway cup.
  box(timber,x-side*.1,.76,z+side*.968,.26,.044,.154,true);
  solids.add(x,z,.68,2.085,1.1);
}

function bed(city:City,{x,z,side}:TrailGate,s:number) {
  const u=x-side*2.62,v=z+s*2.56;
  city.box(stone,u,lawnHeight+.128,v,4.02,.256,1.57,true);
  city.box("#654539",u,.386,v,3.77,.05,1.31,true);
  city.solids.add(u,v,4.02,1.57,.415);
  const bloom=["#eca055","#db785e","#ae95c6","#f2d58c"][Math.floor(z/56)%4];
  for(let i=-2;i<=2;i++) {
    const a=u+i*side*.698,h=.47+.38*(i+2)/4;
    city.part("shrub",i%2 ? "#d5e9cf":"#afdcce",a,.38+h*.35,v+s*.12,.99,h,1.19,true);
    for(const t of [-1,1])city.part("blossom",t>0 ? bloom:"#e8d7bb",a+t*.154,.38+h*.79,v+s*t*.28,.364,.237,.328,true);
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
  signs.name=gates[0].street===centralAvenue ? "Central Avenue / greenway signs":"Pine Hills / greenway signs";
  city.world.add(signs);
}
