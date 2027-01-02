import * as T from "three";
import {fascia} from "./standSigns";
import {model} from "../harbor/model";
import {appleTrays} from "./appleTrays";
import {standJoinery} from "./standJoinery";
import {type obstacles,type Pose} from "../plan";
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

// All dimensions are relative to the pad. Keep the orchard crates,
// timberwork and fixed hardware in the same draw.
export function appleStand(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,lamp:Lamp,detail?:FarmDetail){
  const g=new T.Group(),b=model();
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
    // Shielded task lights below the canopy.
    round(metal,u,2.202,-.46,.051,.343);
    round(metal,u,2.02,-.46,.071,.114,.166);
    round("#ffd688",u,1.931,-.46,.072,.083);
    lamp(.46-stand.z,stand.x+u,stand.height+1.93,"#ffe2a8",.72);
  }
  box("#d5a765",0,1.589,-.68,.362,.158,.072);
  standJoinery(b);
  const trays=appleTrays(g,b,light);
  const pour=ciderBarrel(g,b,light);
  gardenArbor(b,solids,lamp);
  const structure=surface(g,b);
  farmFinishes(structure,light,"stand");
  detail?.(structure,g);
  const labels=fascia();
  g.add(labels);
  solids.add(stand.x,stand.z-.175,3.57,1.574,stand.height+3.18);
  return (x:number,z:number,p?:Pose,order?:Service,now=0)=>{
    const dx=x-stand.x,dz=z-stand.z;
    const d2=dx*dx+dz*dz;
    trays.update(now,d2);
    g.visible=d2<236**2;
    if(!g.visible)return;
    labels.material.color.setScalar(1-.32*light.lamps.value);
    pour(order);
    if(p && Math.abs(dx)<1.92 && dz<-.82 && dz> -3.16 && Math.abs(p.height-stand.height)<.41){
      // An order already pouring belongs to this entire counter.
      if(order?.drink==="cider")return counter;
      if(trays.busy())return;
      return trays.offer(p,now)??counter;
    }
  };
}
