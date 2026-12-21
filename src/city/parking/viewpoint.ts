import * as T from "three";
import type {City} from "../scenery";
import {leaf,ring,turn,type Builder} from "../highlands/interiors/decor";
import {lookout,terraces,founders,worldPoint,near,far,type Garage} from "./sites";
import {cedar,charcoal,ivory,gold,sand,type Kit} from "./kit";

function border(b:Builder,x:number,z:number,length:number,y:number,axis:"u"|"v") {
  const du=axis==="u" ? 1:0,dv=1-du;
  b.box("#b9b09f",[x,y+.31,z],du*length+dv,.62,dv*length+du);
  b.box("#403a29",[x,y+.63,z],du*(length-.18)+dv*.82,.055,dv*(length-.18)+du*.82);
  const count=Math.floor(length*2.7);
  for(let i=0;i<count;i++) {
    const t=(i+.5)*length/count-length/2,angle=i*2.39+z;
    const p:[number,number,number]=[x+du*t+dv*.21*Math.cos(angle),y+.656,z+dv*t+du*.21*Math.cos(angle)];
    for(let j=0;j<9;j++)leaf(b,p,angle+j*2.4,.45-j*.024,.09+j*.067,.097,
      ["#829a54","#286354","#558044","#b2b761"][(i+j)%4]);
    if(i%4!==2)continue;
    const tip:[number,number,number]=[p[0],p[1]+.69+.12*Math.cos(angle),p[2]];
    b.span("#3d652b",p,tip,.029);
    b.add(new T.IcosahedronGeometry(.111),i%3 ? "#ffc476":"#ea724b",tip);
  }
}

export function landscape(b:Builder,city:City,g:Garage) {
  for(const s of [-1,1]) {
    const v=s<0 ? near-2.5:far+2.5;
    for(const u of [-12,2,16,30]) {
      border(b,u,v,10.47,.045,"u");
      const p=worldPoint(g,u,v);
      city.solids.add(p.x,p.z,1,10.47,1.14);
      b.box("#6c5644",[u,2.694,v],.279,5.388,.26);
      for(let i=0;i<6;i++){
        const a=i*2.4,x=u+Math.sin(a)*1.33,z=v+Math.cos(a)*1.32;
        const y=4.28+.56*i;
        b.span("#584f3b",[u,2.139+i*.32,v],[x,y,z],.135);
        b.add(new T.DodecahedronGeometry(1.5).scale(1.146,1.16,.822),
          ["#557e55","#71954e","#396954","#94a552"][i%4],[x,y,z]);
      }
    }
  }
  for(const [v,length] of [[-13.6,8.9],[9.25,2.71],[25.96,16.822]]){
    const u=g===founders && length>8 ? -19.37:-18.155;
    border(b,u,v,length,.051,"v");
    const p=worldPoint(g,u,v);
    city.solids.add(p.x,p.z,length,1,1.1);
  }
}

export function roofLookout({g,b,lit,sign}:Kit) {
  const {u,v}=lookout;
  // An inset timber deck beyond the turning circle and the parking aisles.
  for(let i=0;i<29;i++)b.box(i%3 ? "#ad7a4f":"#95653e",[39.428+i*.12,.016,v],.114,.044,14.07);
  for(const s of [-1,1]) {
    border(b,41.191,v+s*6.413,3.307,.038,"u");
    const z=v+s*4;
    for(const d of [-1,1]){
      const x=42.117;
      b.box(charcoal,[x,.259,z+d*.957],.55,.453,.091);
      b.box(charcoal,[x+.246,.676,z+d*.957],.074,.736,.081);
    }
    for(let i=0;i<5;i++){
      b.box(cedar,[41.85+i*.129,.532,z],.119,.091,2.494);
      b.box(cedar,[42.344,.669+i*.099,z],.092,.086,2.492);
    }
    b.box(charcoal,[39.437,.436,v+s*6.323],.18,.872,.18);
    lit.box(ivory,[39.437,.918,v+s*6.323],.18,.13,.18);
    for(let j=0;j<8;j++){
      const x=38.343-j*.471;
      b.box(ivory,[x,.012,v+s*1.456],.207,.021,2.33);
    }
  }
  b.box(charcoal,[42.726,.786,v],.216,.914,4.805);
  sign(42.605,.792,v-1.296,2.057,.612,-Math.PI/2,g===founders ? "ALDER  FC":"CITY VIEW");
  sign(42.605,.792,v+1.296,2.057,.612,-Math.PI/2,"TELESCOPE");
  turn(b,charcoal,[u,.04,v],[[.243,0],[.24,.084],[.122,.159],[.073,1.247],[.154,1.279],[.143,1.446],[0,1.446]]);
  for(const y of [.164,1.261,1.441])ring(b,gold,[u,y,v],.134,.021);
  const {heading}=terraces.find(t=>t===g)!;
  const dx=Math.sin(heading),dz=Math.cos(heading);
  for(const s of [-1,1]){
    b.span(cedar,[u+.154*dz*s,1.335,v+.154*dx*s],[u+.154*dz*s,1.608,v+.154*dx*s],.072);
    for(const [radius,depth,offset,c] of [[.108,.48,0,sand],[.113,.081,.214,charcoal],[.078,.023,.262,"#318db3"],
      [.084,.119,-.234,charcoal],[.056,.031,-.302,"#519db2"]] as const) {
      const tube=new T.CylinderGeometry(radius,radius,depth,16).rotateX(Math.PI/2).rotateY(-heading);
      b.add(tube,c,[u+.115*dz*s-offset*dx,1.648,v+.115*dx*s+offset*dz]);
    }
  }
  // A pair of directional floor stripes leads from the lift to the view.
  for(const z of [8,24])for(let i=0;i<5;i++) {
    const x=16+i*4;
    for(const d of [-1,1])b.span(gold,[x,.015,z+.562*d],[x+.651,.015,z],.092);
  }
}
