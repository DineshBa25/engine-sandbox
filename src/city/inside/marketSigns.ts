import type {Kit} from "./kit";
import type {Bay,Layout} from "./layout";

// One record for the aisle sign, crate, fruit in the bag and till.
type Crop=[label:string,shade:string,skin:string,item:string,cents:number];
export const orchard:Crop[]=[
  ["Apples","#b52e21","#dd4530","apple",85],["Pears","#a2b344","#d6ca4d","pear",95],
  ["Peaches","#ec9954","#e67344","peach",125],["Plums","#62334c","#95355a","plum",75],
  ["Melons","#778445","#b8bc68","melon",350],["Apricots","#ef9a3a","#f2ba49","apricot",65]
];
const grove:Crop[]=[
  ["Lemons","#ebbe1a","#fed637","lemon",65],["Limes","#759431","#90bf44","lime",50],
  ["Oranges","#fa8027","#e85b12","orange",95],["Grapefruit","#ea8849","#e5aa62","grapefruit",150],
  ["Mandarins","#dd651c","#f58a23","mandarin",75],["Pomelos","#b6bd50","#ded759","pomelo",250]
];
const harvest=(l:Layout)=>l.market==="Lemon Grove" ? grove:orchard;
// Read the same table order for the hanging boards and the fruit bins.
function table(l:Layout,b:Bay){
  let index=0;
  for(const other of l.bays){
    if(other===b)break;
    if(other.kind==="market")index++;
  }
  return index%harvest(l).length;
}
export const crop=(l:Layout,b:Bay)=>harvest(l)[table(l,b)];

// Fit the produce hall artwork below the existing door plates. The big
// panel takes 1024 × 288 and the aisle names share the final 128 px.
export function marketArtwork(c:CanvasRenderingContext2D,l:Layout,y:number){
  const citrus=l.market==="Lemon Grove";
  const {ink,gold,stone}=l.palette;
  const fruit=citrus ? "#ffbf30":"#ed6841",leaf=citrus ? "#729647":"#a9c665";
  c.save();
  c.translate(0,y);
  c.fillStyle=ink;c.fillRect(0,0,1024,288);
  c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(13,13,998,262);
  c.textAlign="center";
  c.fillStyle=stone;c.font="bold 89px Georgia,serif";
  c.fillText(l.market!,512,158,640);
  c.fillStyle=gold;c.font="bold 25px Arial,sans-serif";
  c.fillText("P O R T   A L D E R",512,67);
  c.fillText(citrus ? "CITRUS   /   FRESH JUICE":"ORCHARD FRUIT   /   CUT FLOWERS",512,223);
  for(const s of [-1,1]){
    c.save();
    c.translate(512+s*385,153);c.rotate(s*.24);
    c.fillStyle=fruit;
    c.beginPath();
    if(citrus)c.ellipse(0,0,56,73,0,0,2*Math.PI);
    else for(const dx of [-1,1])c.ellipse(dx*18,5,43,59,-dx*.21,0,2*Math.PI);
    c.fill();
    c.fillStyle=leaf;c.beginPath();c.ellipse(-19,-70,30,12,.54,0,2*Math.PI);c.fill();
    c.fillStyle=stone;c.beginPath();c.ellipse(27,-20,6,18,-.31,0,2*Math.PI);c.fill();
    c.restore();
  }
  for(const [i,name] of ["Checkout",...harvest(l).map(row=>row[0])].entries()){
    const x=i%4*256,y=288+Math.floor(i/4)*64;
    c.fillStyle=ink;c.fillRect(x,y,256,64);
    c.fillStyle=gold;c.fillRect(x+6,y+6,6,52);
    c.fillStyle=stone;c.font="bold 38px Arial,sans-serif";
    c.fillText(name,x+132,y+45,221);
  }
  c.restore();
}

export function marketSigns(k:Kit,l:Layout,pos:number[],uv:number[],top:number,height:number){
  const {ink,gold,wood}=l.palette;
  const h=l.floor.height;
  // The wall faces the entrance. The hanging boards read from either
  // end of the aisle and follow the furniture when the room plan changes.
  function panel(x:number,y:number,z:number,w:number,rise:number,row:number,side=1){
    for(const j of [0,1,2,2,1,3]){
      const u=j%2,v=Math.floor(j/2);
      pos.push(x+side*(u-.5)*w,y+(v-.5)*rise,z);
      const a=row<0 ? 3+1018*u:row%4*256+2+252*u;
      const b=row<0 ? 3+282*(1-v):290+Math.floor(row/4)*64+60*(1-v);
      uv.push(a/1024,1-(top+b)/height);
    }
  }
  const wall=l.walls.find(r=>r.w>r.d && r.z<0);
  if(!wall)return;
  const z=wall.z+wall.d*.5;
  const width=Math.min(8.18,wall.w*1.17);
  k.box(wood,0,1.68,z+.067,width+.24,2.46,.12);
  k.box(gold,0,1.68,z+.139,width+.081,2.334,.036);
  panel(0,1.68,z+.17,width,2.26,-1);
  for(const side of [-1,1]){
    k.box(wood,side*(width/2+.346),h/2,z+.08,.201,h,.14);
    k.lit("#ffe1ab",side*(width/2+.346),1.68,z+.162,.066,1.791,.029);
  }
  for(const b of l.bays){
    if(b.z<=z || b.kind!=="counter" && b.kind!=="market")continue;
    const y=h-.77;
    for(const s of [-1,1])k.box(ink,b.x+s*.91,h-.22,b.z,.033,.44,.033);
    k.box(wood,b.x,y,b.z,2.86,.747,.123);
    k.box(gold,b.x,y,b.z,2.792,.691,.138);
    for(const s of [-1,1])panel(b.x,y,b.z+s*.081,2.714,.632,b.kind==="counter" ? 0:1+table(l,b),s);
  }
}
