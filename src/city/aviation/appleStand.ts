import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {seeded,type obstacles,type Pose} from "../plan";
import type {Service} from "../coffee";
import type {Encounter} from "../sidewalks";
import type {Lighting} from "../lighting";
import {surface} from "./bayPavement";
import type {Lamp} from "./bayLights";
import {yards} from "./farmGround";
import {farmFinishes} from "./farmFinishes";

const yard=yards[0];
export const stand={x:yard.x+29,z:yard.z+.15,height:yard.level};
const counter:Encounter={x:stand.x,z:stand.z-.86,name:"Orchard Farm",line:"Apple stand",
  action:"Pour cider",reply:"Fresh from the press.",cafe:"cider"};

function fascia(){
  const map=canvasMap(1024,160,c=>{
    c.fillStyle="#1e4736";c.fillRect(0,0,1024,160);
    c.strokeStyle="#f9d585";c.lineWidth=4;c.strokeRect(10,10,1004,140);
    c.fillStyle="#fff2ca";c.textAlign="center";
    c.font="bold 84px Georgia, serif";c.fillText("ORCHARD FARM",512,91,740);
    c.font="bold 34px sans-serif";c.fillStyle="#ffd577";
    c.fillText("FRESH  APPLES    •    PRESSED  CIDER",512,132,669);
    for(const x of [85,939]){
      c.fillStyle="#f2603a";
      for(const sign of [-1,1]){
        c.beginPath();c.ellipse(x+sign*12,90,24,34,.37*sign,0,Math.PI*2);c.fill();
      }
      c.fillStyle="#ebc271";c.fillRect(x-3,39,6,27);
      c.fillStyle="#bad170";
      c.beginPath();c.ellipse(x+14,44,17,8,-.49,0,Math.PI*2);c.fill();
    }
  });
  map.anisotropy=8;
  const board=new T.Mesh(new T.PlaneGeometry(3.6,.5625),new T.MeshBasicMaterial({map,toneMapped:false}));
  board.position.set(0,2.449,-1.205);board.rotation.y=Math.PI;
  return board;
}

// All dimensions are relative to the pad. Only the cup and the stream
// change during a pour. Keep the orchard crates and timberwork batched.
export function appleStand(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,lamp:Lamp){
  const g=new T.Group(),b=model(),rng=seeded(1958);
  g.name="Orchard Farm / Cider stand";
  g.position.set(stand.x,stand.height,stand.z);
  root.add(g);
  const wood="#805a38",pine="#c18b54",cream="#ffe8b8",metal="#35413e",claret="#99352b";
  const box=(tint:string,x:number,y:number,z:number,w:number,h:number,d:number)=>
    b.box(tint,[x,y,z],w,h,d);
  const round=(tint:string,x:number,y:number,z:number,r:number,h:number,r2=r)=>
    b.addOwned(new T.CylinderGeometry(r,r2,h,16),tint,[x,y,z]);
  // Flush stone path along the passenger side, joining the front walk
  // at the garden gate. Continue the final courses up to the counter.
  for(let row=0;row<4;row++){
    const start=row===3 ? 6:0;
    for(let i=start;i<13;i++){
      const stone=["#bda681","#c6b293","#b59f82","#ccb58c"][(i*7+row*row+Math.floor(i/3))%4];
      box(stone,-5.705+i*.608,-.049,-2.939+row*.576,.592,.102,.558);
    }
  }
  box(wood,0,.425,-.09,3.36,1.03,1.35);
  for(let i=0;i<18;i++)box(i%3 ? claret:"#ab4935",(i-8.5)*.18,.47,-.773,.17,.84,.04);
  for(const h of [.056,.831])box(cream,0,h,-.809,3.35,.083,.06);
  box(pine,0,.929,-.18,3.65,.111,1.6);
  box(wood,0,2.45,-1.136,3.74,.64,.12);
  for(const s of [-1,1]){
    for(const d of [-.68,.548]){
      box(wood,1.61*s,1.39,d,.143,3.02,.143);
      b.span(pine,[s*1.61,1.81,d],[s*1.09,2.367,d],.106);
    }
    box(wood,1.61*s,2.31,-.11,.125,.153,1.75);
    // Shallow pitched red and cream canvas with a scalloped lower hem.
    for(let i=0;i<17;i++){
      const tone=i%2 ? cream:"#b94430",x=(i-8)*.235;
      b.addOwned(new T.BoxGeometry(.235,.062,1.201).rotateX(s*.306),tone,[x,2.982,-.11+.57*s]);
      box(tone,x,2.758,-.11+1.135*s,.235,.153,.055);
      b.addOwned(new T.CylinderGeometry(.117,.117,.056,10).rotateX(Math.PI/2),tone,
        [x,2.736,-.11+1.135*s]);
    }
    const u=s*.998;
    // Two slatted crates of eating apples, including stalks and leaves.
    box(wood,u,1.033,-.453,.901,.108,.713);
    for(const side of [-1,1]){
      for(const h of [1.12,1.214]){
        box(pine,u,h,-.453+.34*side,.908,.079,.035);
        box(pine,u+.44*side,h,-.453,.034,.079,.641);
      }
      for(const j of [-1,1])box(wood,u+side*.392,1.162,-.453+.296*j,.055,.29,.05);
    }
    for(let i=0;i<6;i++)for(let j=0;j<5;j++){
      const x=u+(i-2.5)*.133,z=-.45+(j-2)*.123;
      const y=1.225+.078*Math.sin(.62*i)*Math.sin(.74*j)+.024*rng();
      const fruit=s<0 ? ["#a92d19","#cb3a20","#ed642d"]:["#b5bd4a","#a6b639","#e2bd48"];
      b.addOwned(new T.IcosahedronGeometry(.072,0),fruit[Math.floor(3*rng())],[x,y,z]);
      b.span(wood,[x,y+.048,z],[x+.012,y+.084,z],.009);
      if(i%2===j%2)b.addOwned(new T.BoxGeometry(.046,.011,.024).rotateZ(.43),"#577633",[x+.027,y+.086,z]);
    }
    // Shielded task lights below the canopy.
    round(metal,u,2.202,-.46,.051,.343);
    round(metal,u,2.02,-.46,.071,.114,.166);
    round("#ffda8b",u,1.931,-.46,.072,.083);
    lamp(.46-stand.z,stand.x+u,stand.height+1.93,"#ffe2a8",.72);
  }
  // Coopered cider dispenser, iron hoops and brass tap.
  round(wood,0,1.123,-.37,.232,.281);
  round("#b37b3f",0,1.545,-.37,.305,.637);
  for(const y of [1.266,1.352,1.754,1.847])round(metal,0,y,-.37,.313,.053);
  round(pine,0,1.901,-.37,.316,.066);
  round(metal,0,1.967,-.37,.065,.075);
  b.addOwned(new T.CylinderGeometry(.033,.033,.215,12).rotateX(Math.PI/2),"#d7a255",[0,1.31,-.778]);
  round("#d7a255",0,1.291,-.859,.038,.157);
  box(claret,0,1.382,-.859,.152,.028,.037);
  const structure=surface(g,b);
  farmFinishes(structure,light);
  g.add(fascia());
  solids.add(stand.x,stand.z-.175,3.57,1.574,stand.height+3.18);
  const serving=model();
  serving.addOwned(new T.CylinderGeometry(.054,.037,.145,18),"#fff3ce",[0,1.059,-.859]);
  serving.addOwned(new T.CylinderGeometry(.051,.043,.071,18),"#982e1f",[0,1.056,-.859]);
  const cup=surface(g,serving);
  const stream=new T.Mesh(new T.CylinderGeometry(.009,.008,.098,6),new T.MeshStandardMaterial({color:"#df9229"}));
  stream.position.set(0,1.172,-.859);g.add(stream);
  return (x:number,z:number,p?:Pose,order?:Service)=>{
    const dx=x-stand.x,dz=z-stand.z;
    g.visible=dx*dx+dz*dz<236**2;
    cup.visible=order?.drink==="cider";
    stream.visible=order?.drink==="cider" && order.progress>.06 && order.progress<.91;
    if(p && Math.abs(dx)<1.92 && dz<-.82 && dz> -3.16 && Math.abs(p.height-stand.height)<.41)return counter;
  };
}
