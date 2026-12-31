import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {orchardFruit} from "../retail/orchardFruit";
import {seeded,type obstacles,type Pose} from "../plan";
import type {Service} from "../coffee";
import type {Encounter} from "../sidewalks";
import type {Lighting} from "../lighting";
import {surface} from "./bayPavement";
import type {Lamp} from "./bayLights";
import {yards} from "./farmGround";
import {farmFinishes,flagstone} from "./farmFinishes";
import {ciderBarrel} from "./ciderBarrel";
import {gardenArbor,standSite} from "./orchardArbor";
import {ciderRoof} from "./orchardCover";
import type {FarmDetail} from "./farmDetail";

const yard=yards[0];
export const stand={x:yard.x+standSite.x,z:yard.z+standSite.z,height:yard.level};
const counter:Encounter={x:stand.x,z:stand.z-.86,name:"Orchard Farm",line:"Apple stand",
  action:"Pour cider",reply:"Fresh from the press.",cafe:"cider"};

// Keep the varietal labels, cooper's plate and fascia in one texture.
function fascia(){
  const map=canvasMap(1024,272,c=>{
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
    c.fillStyle="#192e29";c.fillRect(0,160,1024,112);
    for(const [x,name,tint] of [[192,"Orin","#e6f48c"],[832,"Honeycrisp","#ffb183"]] as const){
      c.strokeStyle="#e5dfb3";c.strokeRect(x-178,174,356,84);
      c.font="italic bold 63px Georgia, serif";
      c.fillStyle=tint;c.fillText(name,x,236,324);
    }
    c.fillStyle="#822d1e";c.fillRect(384,160,256,112);
    c.strokeStyle="#ffe5a2";c.strokeRect(398,174,228,84);
    c.fillStyle="#ffebc2";c.font="bold 61px Georgia, serif";c.fillText("CIDER",512,237,207);
  });
  map.anisotropy=8;
  function label(x:number,y:number,z:number,w:number,h:number,l:number,t:number,r:number,d:number){
    const g=new T.PlaneGeometry(w,h).rotateY(Math.PI).translate(x,y,z);
    const uv=g.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(uv.getX(i) ? r:l)/1024,1-(uv.getY(i) ? t:d)/272);
    return g;
  }
  return new T.Mesh(mergeGeometries([
    label(0,2.449,-1.205,3.6,.5625,0,0,1024,160),
    label(.998,1.112,-.846,.563,.155,5,165,379,267),
    label(-.998,1.112,-.846,.563,.155,645,165,1019,267),
    label(0,1.589,-.719,.342,.135,391,166,633,266)
  ]),new T.MeshBasicMaterial({map,toneMapped:false}));
}

// All dimensions are relative to the pad. Keep the orchard crates,
// timberwork and fixed hardware in the same draw.
export function appleStand(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,lamp:Lamp,detail?:FarmDetail){
  const g=new T.Group(),b=model(),rng=seeded(1958);
  const apple=orchardFruit("apple");
  g.name="Orchard Farm / Cider stand";
  g.position.set(stand.x,stand.height,stand.z);
  root.add(g);
  const wood="#805a38",pine="#c18b54",cream="#ffe8b8",metal="#35413e",claret="#99352b";
  const box=(tint:string,x:number,y:number,z:number,w:number,h:number,d:number)=>
    b.box(tint,[x,y,z],w,h,d);
  const round=(tint:string,x:number,y:number,z:number,r:number,h:number,r2=r)=>
    b.addOwned(new T.CylinderGeometry(r,r2,h,16),tint,[x,y,z]);
  // Turn both courses from the gate onto the apron. The last porch
  // flag ends 684 mm in front of the counter origin.
  for(let row=0;row<4;row++){
    const z=-.975-row*.569;
    for(const s of [-1,1])flagstone(b,-6+s*.511,z,1.002,.548,row*3+s+2);
    for(let i=row===0 ? 6:0;i<12;i++){
      flagstone(b,-4.682+i*.58,z,.564,.548,i*7+row*row+Math.floor(i/3));
    }
  }
  box(wood,0,.425,-.09,3.36,1.03,1.35);
  for(let i=0;i<18;i++)box(i%3 ? claret:"#ab4935",(i-8.5)*.18,.47,-.773,.17,.84,.04);
  for(const h of [.056,.831])box(cream,0,h,-.809,3.35,.083,.06);
  box(pine,0,.929,-.18,3.65,.111,1.6);
  box(wood,0,2.45,-1.136,3.74,.64,.12);
  for(const s of [-1,1]){
    box("#765138",s*1.626,.45,-.824,.131,.864,.095);
    b.span("#a87143",[s*1.607,.771,-.82],[s*.877,.136,-.82],.079);
    box("#945934",s*.872,.47,-.834,.09,.812,.085);
    for(const d of [-.68,.548]){
      box("#765138",1.61*s,1.39,d,.143,3.02,.143);
      b.span(pine,[s*1.61,1.81,d],[s*1.09,2.367,d],.106);
    }
    box(wood,1.61*s,2.31,-.11,.125,.153,1.75);
    // Shallow pitched red and cream canvas with a scalloped lower hem.
    for(let i=0;i<17;i++){
      const tone=i%2 ? cream:"#b94430",x=(i-8)*.235;
      b.addOwned(new T.BoxGeometry(.235,.062,1.201).rotateX(s*.306),tone,[x,2.982,-.11+.57*s]);
      box(tone,x,2.758,-.11+ciderRoof.half*s,.235,.153,.055);
      b.addOwned(new T.CylinderGeometry(.117,.117,.056,10).rotateX(Math.PI/2),tone,
        [x,2.736,-.11+ciderRoof.half*s]);
    }
    const u=s*.998;
    // Two slatted crates of eating apples, including stalks and leaves.
    box(wood,u,1.033,-.453,.901,.108,.713);
    box("#b39261",u,1.112,-.826,.592,.18,.034);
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
      apple(b,x,y,z,fruit[Math.floor(3*rng())],i%2===j%2 ? .83:-.62);
    }
    // Shielded task lights below the canopy.
    round(metal,u,2.202,-.46,.051,.343);
    round(metal,u,2.02,-.46,.071,.114,.166);
    round("#ffd688",u,1.931,-.46,.072,.083);
    lamp(.46-stand.z,stand.x+u,stand.height+1.93,"#ffe2a8",.72);
  }
  box("#d5a765",0,1.589,-.68,.362,.158,.072);
  const pour=ciderBarrel(g,b,light);
  gardenArbor(b,solids,lamp);
  const structure=surface(g,b);
  farmFinishes(structure,light,"stand");
  detail?.(structure,g);
  const labels=fascia();
  g.add(labels);
  solids.add(stand.x,stand.z-.175,3.57,1.574,stand.height+3.18);
  return (x:number,z:number,p?:Pose,order?:Service)=>{
    const dx=x-stand.x,dz=z-stand.z;
    g.visible=dx*dx+dz*dz<236**2;
    if(!g.visible)return;
    labels.material.color.setScalar(1-.32*light.lamps.value);
    pour(order);
    if(p && Math.abs(dx)<1.92 && dz<-.82 && dz> -3.16 && Math.abs(p.height-stand.height)<.41)return counter;
  };
}
