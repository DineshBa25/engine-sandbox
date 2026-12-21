import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {charcoal,ivory,type Kit} from "./kit";
import {floorName,kiosk} from "./sites";
import type {Receipt} from "./access";

const mint="#58ffcb",amber="#ffd078";
const {u,v,depth}=kiosk;
const face=v-depth/2;

function paint(c:CanvasRenderingContext2D,name:string,level:string,r?:Receipt) {
  const tone=r && !r.paid ? amber:mint;
  function block(color:string,x:number,y:number,w:number,h:number) {
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function line(text:string,x:number,y:number,size:number,color:string,max=570) {
    c.font="bold "+size+"px monospace";c.fillStyle=color;c.fillText(text,x,y,max);
  }
  block("#071e27",0,0,640,288);
  block("#153743",0,0,640,57);
  block(tone,0,0,9,57);
  line(name.toUpperCase(),28,39,30,ivory,472);
  line(level,554,39,30,tone);
  line(r ? "TICKET "+r.serial:"PAY HERE",28,109,37,tone);
  line(r ? r.elapsed+" MIN":"30 MIN",393,109,35,ivory,220);
  line(r?.amount??"$2.00",23,199,90,"#ffffff",378);
  line(r ? r.paid ? "PAID":"DUE":"RATE",413,194,54,tone);
  block("#395055",26,222,588,2);
  line(!r ? "COLLECT AT ENTRY   /   $24 MAX":r.paid ? "EXIT CLEARED   /   THANK YOU":"PAY NOW   /   TAP OR PRESS E",28,265,28,tone);
  if(!r?.paid)return;
  block("#fff9eb",0,288,640,288);
  line(name.toUpperCase(),32,341,40,charcoal);
  line("TICKET "+r.serial+"   "+r.elapsed+" MIN",32,394,36,charcoal);
  line("PAID    "+r.amount,32,454,51,charcoal);
  for(let i=0;i<89;i++)block(charcoal,36+6.4*i,483,1+(i*17+r.elapsed)%5,58);
}

// Share one small atlas between the illuminated display and the printed
// receipt. Only the machine close to the visitor needs one.
function display(k:Kit) {
  const root=new T.Group();
  root.name="Payment terminal";
  const level=floorName(k.g,k.level);
  const map=canvasMap(640,576,()=>{});
  function panel(w:number,h:number,offset:number) {
    const geo=new T.PlaneGeometry(w,h);
    const uv=geo.getAttribute("uv");
    for(let i=0;i<uv.count;i++)uv.setY(i,(uv.getY(i)+offset)*.5);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map}));
    mesh.rotation.y=Math.PI;
    root.add(mesh);
    return mesh;
  }
  const screen=panel(.88,.396,1);
  screen.position.set(u,1.683,face-.09);
  const paper=panel(.246,.111,0);
  paper.name="Printed receipt";
  paper.geometry.translate(0,-.0555,0);
  paper.position.set(u+.261,1.165,face-.112);
  paper.rotation.order="YXZ";
  paper.rotation.x=-.73;
  paper.material.side=T.DoubleSide;
  paper.scale.y=0;
  k.root.add(root);
  let last="";
  return {root,refresh(r:Receipt|undefined,dt:number){
    const key=r ? [r.serial,r.elapsed,r.paid].join("/"):"idle";
    if(last!==key){
      last=key;
      paint(map.image.getContext("2d")!,k.g.name,level,r);
      map.needsUpdate=true;
    }
    paper.visible=!!r?.paid;
    paper.scale.y=paper.visible ? Math.min(1,paper.scale.y+dt*2.1):0;
  }};
}

function keypad({b}:Kit) {
  // Ink the key faces in the static batch, without twelve sign atlas tiles.
  const segments=["bc","abdeg","abcdg","bcfg","acdfg","acdefg","abc","abcdefg","abcdfg","","abcdef",""];
  b.box("#172831",[u-.239,1.211,face-.058],.343,.394,.04);
  segments.forEach((glyph,i)=>{
    const x=u-.14-i%3*.098,y=1.342-Math.floor(i/3)*.087,z=face-.104;
    const mark=(x1:number,y1:number,x2:number,y2:number)=>
      b.span("#101b25",[x-x1,y+y1,z],[x-x2,y+y2,z],.005);
    b.box(i===9 ? "#ec6760":i===11 ? mint:ivory,[x,y,face-.084],.083,.072,.037);
    for(const s of glyph) {
      if("adg".includes(s)) {
        const h=s==="a" ? .021:s==="d" ? -.021:0;
        mark(-.012,h,.012,h);
      } else {
        const w="bc".includes(s) ? .012:-.012;
        mark(w,0,w,"bf".includes(s) ? .021:-.021);
      }
    }
    if(i===9){mark(-.014,.014,.014,-.014);mark(.014,.014,-.014,-.014);}
    if(i===11){mark(-.016,0,-.005,-.013);mark(-.005,-.013,.017,.015);}
  });
}

export function paymentTerminal(k:Kit) {
  const {b,g,sign,lit}=k;
  b.box(charcoal,[u,1.133,v],kiosk.width,2.266,depth);
  b.box(g.accent,[u,2.138,v],kiosk.width+.02,.251,depth+.032);
  b.box(g.accent,[u,.25,v],kiosk.width+.02,.148,depth+.032);
  b.box("#708390",[u,1.423,face-.018],.99,1.09,.046);
  b.box(charcoal,[u,1.685,face-.053],.922,.467,.053);
  sign(u,1.683,face-.082,.88,.396,Math.PI,"PAY HERE","$2 / 30 MIN");
  lit.box(ivory,[u,1.985,face-.028],.925,.043,.048);
  sign(u,2.135,face-.023,.823,.194,Math.PI,"PAY STATION");
  // Recessed keypad, contactless reader and a separate receipt slot.
  keypad(k);
  b.box(charcoal,[u+.258,1.288,face-.062],.348,.255,.039);
  sign(u+.258,1.323,face-.091,.301,.116,Math.PI,"TAP");
  b.box("#10191e",[u+.261,1.158,face-.073],.295,.039,.081);
  const led=k.lamp([u+.258,1.227,face-.086],[.271,.026,.028],mint);
  for(let i=0;i<6;i++)b.box("#0e191e",[u,.52+i*.041,face-.008],.668,.019,.019);
  let screen:ReturnType<typeof display>|undefined;
  let due=false;
  return (near:boolean,r:Receipt|undefined,dt:number)=>{
    const billing=!!r && !r.paid;
    if(billing!==due){due=billing;led(due ? amber:mint);}
    if(near && !screen)screen=display(k);
    if(!screen)return;
    screen.root.visible=near;
    if(near)screen.refresh(r,dt);
  };
}
