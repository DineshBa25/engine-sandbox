import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { isFlagship } from "../cafe/plan";
import { isBooks } from "../books/plan";
import type { City } from "../scenery";
import type { Shop } from "../market";

// Tenants share a trade, but not necessarily a brand or frontage.
const tenants=[
  ["Alder Coffee","First Light","Common Cup","Salt & Bean","Switchyard"],
  ["Central Books","North Star Books","Dog-Eared","Pine Press","The Bindery"],
  ["Market 45","Bay Produce","Good Earth","Lemon Grove","Garnet Foods"],
  ["East Bank","Alder Federal","First Mutual","Harbor Trust","Union Savings"],
  ["Harbor Hotel","The Marlow","Hotel Vale","Lakehouse","The Heron"],
  ["River Cycle","Gear Works","Loop Cycles","Pedal House","Breakaway"],
];
const legends=["COFFEE  /  ROASTERS","BOOKS  /  PRINT","FRESH  /  LOCAL","CASH  /  DEPOSITS","SUITES  /  LOBBY","BIKES  /  SERVICE"];
const paint=[
  ["#11524c","#a94923","#344653","#713925","#365648"],
  ["#862c27","#18415e","#814335","#3c604d","#414062"],
  ["#294965","#427756","#9d3732","#9e591e","#692937"],
  ["#135658","#234975","#62263a","#265a75","#2b403b"],
  ["#16364a","#634048","#334d48","#744124","#1e3763"],
  ["#a14f0c","#2c323d","#24474e","#c23a2c","#244578"],
];
export function identity(shop:Shop) {
  const {x,z,kind}=shop;
  const code=Math.abs(Math.floor(Math.sin(x*72+z*.23)*145301));
  const main=isFlagship(shop) || isBooks(shop) || (kind===2 && Math.abs(x+320)<1 && z===-404) ||
    (kind===3 && x===-529 && z===-436) || (kind===4 && x===-1031.5 && z===-436) ||
    (kind===5 && x===-811.5 && z===-596);
  const branch=main ? 0:1+code%4;
  const name=tenants[kind][branch];
  const stripe=kind<3 && branch%2===0;
  return {name,ink:paint[kind][branch],stripe,branch,style:(kind+branch)%3};
}

function enamel(shop:Shop) {
  const {name,ink,style}=identity(shop);
  const gold=style===1 ? "#93ebd3":"#ffce73";
  const map=canvasMap(768,128,c=>{
    c.fillStyle=ink;c.fillRect(0,0,768,128);
    c.lineWidth=3;c.strokeStyle=gold;
    if(style===1) {
      c.fillStyle=gold;c.fillRect(0,0,10,128);c.fillRect(758,0,10,128);
    } else c.strokeRect(6,6,756,116);
    c.fillStyle="#fffae4";c.textAlign="center";
    c.font=style===0 ? "bold 72px Georgia, serif":style===1 ? "900 61px sans-serif":"italic bold 69px Georgia, serif";
    c.fillText(style===1 ? name.toUpperCase():name,384,76,698);
    c.fillStyle=gold;c.font="bold 25px monospace";
    c.fillText(legends[shop.kind],384,108);
    for(const x of [158,506]) c.fillRect(x,98,104,3);
  });
  return new T.MeshBasicMaterial({map,toneMapped:false});
}

export function storefronts(city:City) {
  const materials=new Map<string,T.MeshBasicMaterial>();
  const panel=new T.PlaneGeometry(9,1.5);
  const boards:T.Mesh[]=[];
  function sign(x:number,z:number,side:number,length:number,width:number,height:number,end:number) {
    // Keep the same draw count as the original district generator.
    const style=Math.floor(city.random()*tenants.length);
    // Opposite Pedal House, the Willow corner has a produce market.
    // The next block starts with a bookshop across from The Heron.
    const union=x===-1141.5 && end===1;
    const kind=isFlagship({x,z}) ? 0:isBooks({x,z}) ? 1:
      union && z===-340 ? 2:union && z===-436 ? 1:style;
    const shop={x,z,side,kind,length,width,height,end};
    city.storefronts.push(shop);
    const {name,ink}=identity(shop);
    if(!materials.has(name)) materials.set(name,enamel(shop));
    const board=new T.Mesh(panel,materials.get(name));
    board.position.set(x,3.85,z+side*2);
    board.rotation.y=side<0 ? Math.PI:0;
    city.world.add(board);
    boards.push(board);
    city.box(ink,x,3.85,z+side*1.91,9.12,1.61,.165,true);
    for(const u of [-3.92,3.92]) city.box("#2f3937",x+u,4.05,z+side*.93,.089,.12,1.88,true);
    return shop;
  }
  function update(x:number,z:number) {
    for(const b of boards) b.visible=Math.hypot(b.position.x-x,b.position.z-z)<185;
  }
  return {sign,update};
}
