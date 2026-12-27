import * as T from "three";
import { canvasMap } from "../../aircraft/geometry";
import { coolerFace, marketFront, station } from "../fuel";
import type { City } from "../scenery";
import { canBase, canBody, canLabels } from "./drinkCan";
import { cans, cost, flavours, slots, tills, type Basket } from "./marketGoods";

export const ledge=(row:number)=>.389+.243*row;
const rows=8, width=7;
const feature=5, middle=3;
const index=(side:number,row:number,column:number)=>(side*rows+row)*width+column;

function drinks() {
  const map=canLabels();
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  const matrix=new T.Matrix4();
  return flavours.map((drink,i)=>{
    const mesh=new T.InstancedMesh(canBody(drink,true),material,2*rows*width);
    mesh.name="Chilled "+cans[drink].name;
    mesh.position.set(station.x,0,coolerFace);
    for(let side=0;side<2;side++) {
      const offset=slots[side*3+i].x-station.x;
      for(let row=0;row<rows;row++)for(let n=0;n<width;n++) {
        matrix.makeTranslation(offset+.078*(n-middle),ledge(row)+.012-canBase,.098);
        mesh.setMatrixAt(index(side,row,n),matrix);
      }
    }
    mesh.computeBoundingSphere();
    return mesh;
  });
}

function register() {
  let brush!:CanvasRenderingContext2D;
  const map=canvasMap(320,360,c=>{brush=c;});
  const geometry=new T.BufferGeometry();
  const points:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let i=0;i<tills.length;i++) {
    const x=tills[i]-station.x;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      points.push(x-a*.294,1.493+b*.169,3.306);
      uv.push(.5+.497*a,1-(i+.5-.49*b)/2);
    }
    const k=i*8;
    indices.push(k,k+1,k+2,k,k+2,k+3);
    // Sample the register's status band on the indicator next to the glass.
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      points.push(x+.244-a*.012,1.274,3.042+b*.089);
      uv.push(.03,.94-i*.5);
    }
    indices.push(k+4,k+5,k+6,k+4,k+6,k+7);
  }
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const screens=new T.Mesh(geometry,new T.MeshBasicMaterial({map,toneMapped:false}));
  screens.name="Alder Market self checkout";
  screens.position.set(station.x,0,marketFront);
  function update(basket?:Basket) {
    const c=brush;
    c.save();
    c.textAlign="center";
    c.textBaseline="middle";
    for(const x of tills) {
      const item=basket?.till===x ? basket.slot.drink:undefined;
      c.fillStyle="#082832";
      c.fillRect(0,0,320,180);
      c.fillStyle=item ? "#85edb9":"#ffca59";
      c.fillRect(0,0,320,42);
      c.fillStyle="#0d323a";
      c.font="bold 24px sans-serif";
      c.fillText(item ? basket?.paid ? "PAID" : "1 ITEM" : "ALDER MARKET",160,24);
      c.fillStyle="#edf8f5";
      c.font="bold 31px sans-serif";
      c.fillText(item ? cans[item].name : "Self checkout",160,82);
      c.fillStyle="#85edb9";
      c.font=item ? "bold 48px sans-serif":"26px sans-serif";
      c.fillText(item ? cost(item):"Scan your drink",160,137);
      c.translate(0,180);
    }
    c.restore();
    map.needsUpdate=true;
  }
  return {screens,update};
}

export function marketDisplays(city:City) {
  const group=new T.Group();
  group.name="Alder Market merchandise";
  city.world.add(group);
  let stock:ReturnType<typeof drinks>|undefined;
  let display:ReturnType<typeof register>|undefined;
  let lastSlot:Basket["slot"]|undefined,lastTill:number|undefined,paid=false;
  const saved=new T.Matrix4(),gap=new T.Matrix4().makeScale(0,0,0);
  function pick(slot:Basket["slot"],remove:boolean) {
    const mesh=stock![flavours.indexOf(slot.drink)];
    const at=index(slot.x<station.x ? 0:1,feature,middle);
    if(remove)mesh.getMatrixAt(at,saved);
    mesh.setMatrixAt(at,remove ? gap:saved);
    mesh.instanceMatrix.needsUpdate=true;
  }
  city.market.display=(p,basket)=>{
    group.visible=Math.abs(p.x-station.x)<23 && Math.abs(p.z-marketFront)<24 && p.height<10;
    if(!group.visible)return;
    if(!stock || !display) {
      stock=drinks();
      display=register();
      display.update();
      group.add(...stock,display.screens);
    }
    if(lastSlot!==basket?.slot) {
      if(lastSlot)pick(lastSlot,false);
      if(basket)pick(basket.slot,true);
      lastSlot=basket?.slot;
    }
    if(basket?.readAt===undefined && (lastTill!==basket?.till || paid!==!!basket?.paid)) {
      display.update(basket);
      paid=!!basket?.paid;
      lastTill=basket?.till;
    }
  };
}
