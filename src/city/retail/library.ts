import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {Shop} from "../market";
import type {City} from "../scenery";
import {identity} from "./identity";

// Eight existing corner tenants on Library Street between Crown Center
// and the fuel stop. The signs follow the end walls, including their setbacks.
export function libraryFront(shop:Shop) {
  const x=shop.x+shop.end*shop.length/2;
  return Math.abs(x+1000)<16 && shop.z>=-500 && shop.z<=-340;
}

export function crownMarket(shop:Shop) {
  return shop.kind===2 && shop.side===-1 && shop.z===-500 && libraryFront(shop);
}

const cream="#fff4d6",brass="#ffca69",steel="#192f39";
function paint(c:CanvasRenderingContext2D,shop:Shop) {
  const {ink,name,style}=identity(shop);
  c.fillStyle=ink;c.fillRect(0,0,256,384);
  c.strokeStyle=brass;c.lineWidth=5;
  c.beginPath();c.roundRect(11,11,234,362,style===1 ? 6:26);c.stroke();
  c.textAlign="center";
  const [first,last]=name.split(" ");
  c.font=style===0 ? "bold 58px Georgia,serif":"900 54px sans-serif";
  c.fillStyle=cream;c.fillText(first.toUpperCase(),128,237,196);
  c.fillStyle=brass;c.font="bold 38px sans-serif";c.fillText((last??"Cycles").toUpperCase(),128,296,198);
  c.fillRect(64,330,128,4);
  c.translate(128,111);
  c.lineWidth=8;c.strokeStyle=c.fillStyle=cream;
  c.lineJoin=c.lineCap="round";
  const circle=(r:number)=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();};
  if(shop.kind===0){
    c.beginPath();c.arc(32,-2,18,-Math.PI/2,Math.PI/2);c.stroke();
    c.beginPath();c.roundRect(-43,-20,75,56,12);c.fill();
    for(const x of [-19,4]) {
      c.beginPath();c.moveTo(x,-33);c.bezierCurveTo(x+15,-44,x-9,-46,x,-59);c.stroke();
    }
    c.fillRect(-53,45,99,7);
  } else if(shop.kind===1) {
    for(const d of [-1,1]) {
      c.beginPath();c.moveTo(5*d,42);c.lineTo(d*52,29);c.lineTo(d*52,-43);c.lineTo(d*5,-30);c.fill();
    }
    c.fillStyle=brass;c.fillRect(-4,-15,8,72);
  } else if(shop.kind===2 && shop.end===1){
    for(const d of [-1,1]){
      c.beginPath();c.ellipse(d*17,11,29,34,.28*d,0,Math.PI*2);c.fill();
    }
    c.fillStyle=brass;c.beginPath();c.ellipse(12,-39,20,10,-.59,0,Math.PI*2);c.fill();
  } else if(shop.kind===3){
    c.beginPath();c.moveTo(-55,-22);c.lineTo(0,-52);c.lineTo(55,-22);c.fill();
    for(const x of [-39,-13,13,39])c.fillRect(x-6,-14,12,48);
    c.fillRect(-54,42,108,10);
  } else if(shop.kind===4){
    c.font="bold 102px Georgia,serif";c.fillText("H",0,29);
    c.fillStyle=brass;
    for(const x of [-34,0,34])c.fillRect(x-6,47,12,12);
  } else {
    // A citrus slice for Lemon Grove, a spoked hub for the cycle shops.
    circle(50);circle(shop.kind===2 ? 6:14);
    for(let i=0;i<8;i++) {
      c.rotate(Math.PI/4);c.fillRect(-3,11,6,shop.kind===2 ? 29:39);
    }
  }
}

export function librarySigns(city:City) {
  const shops=city.storefronts.filter(libraryFront);
  if(!shops.length)return;
  const rows=Math.ceil(shops.length/4);
  const map=canvasMap(1024,384*rows,c=>{
    shops.forEach((shop,i)=>{
      c.save();c.translate(i%4*256,Math.floor(i/4)*384);
      paint(c,shop);c.restore();
    });
  });
  const points:number[]=[],uv:number[]=[],indices:number[]=[];
  const baseX=-1000,baseZ=-420;
  shops.forEach((shop,i)=>{
    const dir=shop.end,wall=shop.x+dir*shop.length/2,z=shop.z-shop.side*9.52;
    // Centred on the masonry pier between two canopies. Only brackets
    // touch the building. The lower edge is 3.54 m above the street.
    const x=wall+dir*1.49,y=4.74;
    city.box(steel,wall+dir*.24,y,z,.16,2.21,.33,true);
    for(const s of [-1,1]){
      city.box(steel,wall+dir*.56,y+s*.899,z,.81,.075,.114,true);
      city.box("#cb9652",x,y+s*1.178,z,1.71,.045,.236,true);
    }
    city.box(steel,x,y,z,1.65,2.33,.20,true);
    city.solids.add(x,z,1.71,.236,y+1.2,y-1.2);
    for(const face of [-1,1]) {
      const start=points.length/3;
      for(const t of [0,1])for(const s of [0,1]) {
        points.push(x-baseX+face*(s-.5)*1.55,(t-.5)*2.26,z-baseZ+face*.113);
        uv.push((i%4*256+2+252*s)/1024,1-(Math.floor(i/4)*384+2+380*(1-t))/(384*rows));
      }
      indices.push(start,start+1,start+2,start+2,start+1,start+3);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const finish=new T.MeshLambertMaterial({map});
  city.floodlight(finish,.96);
  const signs=new T.Mesh(g,finish);
  signs.position.set(baseX,4.74,baseZ);
  signs.name="Library Street / projecting shop signs";
  city.world.add(signs);
  return signs;
}
