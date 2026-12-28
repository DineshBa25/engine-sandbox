import * as T from "three";
import {arcades,lanterns,lawn,wheel,rimAngle,turn} from "../../aircraft/jet/landing";
import {bay} from "../../aircraft/gannet";
import {island} from "../../aircraft/jet/causeway";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {surface,type Batch} from "./bayPavement";
import {lenses} from "./bayLights";
import {luminous} from "./boardingBridge";
import type {Solids} from "./bayBuildings";

type V=[number,number,number];
const ivory="#eee7d4",steel="#35505c",copper="#ce582c",teal="#147678",gold="#ffb163";
const {x,z,r,hub,count}=wheel;
const station=turn/count;
const radial=(s:number,a:number,d:number):V=>[s,-Math.cos(a)*d,-Math.sin(a)*d];

// Paired rims outside the cabin ends, crossed spokes and a third inner
// chord. The rider stays level around the horizontal axle.
function frame(parent:T.Group,light:Lighting,near:boolean){
  const rotor=new T.Group();
  const b=model(),lit=model(),points=lenses(rotor,light,.035);
  // Beyond the channel the half-metre cross braces are below pixel size.
  // Keep the rim and suspension cables legible with two-sided ribbons.
  if(!near){
    for(let j=0;j<2*count;j++){
      const a=j*station*.5,c=a+station*.5;
      const color=j%16<8 ? "#ffac5e":"#6eeaed";
      for(const side of [-1,1]){
        const v=3.34*side;
        const A=radial(v,a,51.6),B=radial(v,a,54.9),C=radial(v,c,51.6),D=radial(v,c,54.9);
        b.faces(ivory,[A,B,C,C,D,B,B,D,radial(-v,c,54.9)]);
        lit.faces(color,[A,B,C,C,D,B]);
        if(j%2===0)b.faces(ivory,[radial(v,a-.024,52),radial(v,a+.024,52),radial(v,a+.41,3.1)]);
      }
      const [,y,pz]=radial(0,a,54.9);
      points.lamp(-pz,0,y,color,2.42);
    }
  }else for(let i=0;i<count;i++){
    const a=i*station;
    for(const side of [-1,1]){
      const bearing=radial(side*3.25,a,r);
      b.span(steel,radial(side*2.68,a,r),radial(side*3.82,a,r),.69);
      b.span(ivory,radial(side*3.25,a-station/4,53),bearing,.38);
      b.span(ivory,radial(side*3.25,a+station/4,53),bearing,.38);
      b.span(ivory,radial(side*5.15,a+.45,3.1),radial(side*3.25,a,53),.21);
      if(i%2===0)b.span(steel,radial(side*5.15,a-.68,3.1),radial(side*3.25,a,53),.18);
      const color=i%8<4 ? "#ff9947":"#6eeaed";
      for(let j=0;j<4;j++){
        const angle=a+j*station/4,next=angle+station/4;
        b.span(ivory,radial(side*3.25,angle,53),radial(side*3.25,next,53),.64);
        lit.span(color,radial(side*3.59,angle,53),radial(side*3.59,next,53),.27);
        b.span(ivory,radial(side*3.25,angle,53),radial(0,j%2 ? next:angle,50.5),.22);
        if(side>0)b.span(ivory,radial(0,angle,50.5),radial(0,next,50.5),.43);
        const [px,y,pz]=radial(side*3.77,angle,53);
        points.lamp(-pz,px,y,color,1.6);
      }
    }
  }
  const truss=surface(rotor,b);
  const strip=luminous(rotor,lit);
  points.finish();
  parent.add(rotor);
  return (a:number,close:boolean)=>{
    rotor.visible=near===close;
    if(!rotor.visible)return;
    truss.visible=near || light.lamps.value<=.08;
    rotor.rotation.x=a;
    strip.visible=light.lamps.value>.08;
  };
}

function cabins(parent:T.Group,near:boolean){
  const b=model();
  b.box("#204259",[0,-.49,0],5.5,2.87,3.95);
  for(const s of [-1,1]){
    b.box(ivory,[0,s*1.42-.49,0],5.7,.22,4.18);
    if(!near)continue;
    b.box(copper,[0,s*1.19-.49,0],5.58,.31,4.09);
    for(const k of [-1,1])b.box(ivory,[s*2.73,-.49,k*1.97],.15,2.56,.15);
  }
  const pods=new T.InstancedMesh(b.finish(),new T.MeshStandardMaterial({vertexColors:true}),count);
  pods.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pods.boundingSphere=new T.Sphere(new T.Vector3(),r+4);
  parent.add(pods);
  const mat=new T.Matrix4();
  return (a:number,close:boolean)=>{
    pods.visible=near===close;
    if(!pods.visible)return;
    for(let j=0;j<count;j++){
      const angle=a+station*j;
      mat.makeTranslation(0,-r*Math.cos(angle),-r*Math.sin(angle));
      pods.setMatrixAt(j,mat);
    }
    pods.instanceMatrix.needsUpdate=true;
  };
}

function pier(b:Batch,lamps:ReturnType<typeof lenses>){
  b.box("#ac9d88",[-904.5,.59,0],47,2.4,136);
  b.box("#926f50",[-822,1.47,0],118,.62,35);
  for(let i=0;i<11;i++){
    const u=-878+i*11.1;
    b.box(steel,[u,1.04,0],1.2,.36,35.3);
    for(const v of [-16,-5,5,16])b.box("#564943",[u,-.7,v],1.25,4,1.25);
  }
  for(const s of [-1,1]){
    for(const u of arcades){
      b.box(steel,[u,6.97,7*s],18.98,.27,5.37);
      b.span(ivory,[u,3.1,7*s],[u,6.82,4.45*s],.21);
      b.span(ivory,[u,3.1,7*s],[u,6.82,9.55*s],.21);
      b.box(teal,[u,4.41,7*s],.51,5.22,.51);
      b.box(copper,[u,6.8,4.3*s],18.98,.42,.25);
    }
    for(const u of lanterns){
      b.box(steel,[u,4.11,14.4*s],.18,4.62,.18);
      lamps.lamp(-14.4*s,u,6.35,gold,1.5);
    }
    for(const v of lawn){
      const u=x+10*s;
      b.box(ivory,[u,2.12,v],5,.64,7);
      b.box("#568046",[u,2.45,v],4.73,.12,6.76);
      b.box("#705040",[u,4.53,v],.42,4.52,.45);
      b.addOwned(new T.IcosahedronGeometry(3.5,1).scale(.89,1.28,1),s>0 ? "#567b50":"#749445",[u,8.1,v]);
    }
  }
}

// Visible from either aircraft. All bearings, deck heights and island
// offsets match the pedestrian coordinates without another map transform.
export function soundLanding(parent:T.Group,light:Lighting,solids:Solids){
  const root=new T.Group(),axle=new T.Group(),base=model();
  root.name="Sound Landing";
  root.position.z=z;
  axle.position.set(x,hub,0);
  parent.add(root);
  root.add(axle);
  const lights=lenses(root,light,.07);
  pier(base,lights);
  for(const side of [-1,1]){
    for(const v of [-25,25]){
      const u=x+side*12;
      base.box(steel,[u,2.6,v],6,1.62,6);
      base.box(copper,[u,3.63,v],4.6,.45,4.6);
      base.span(ivory,[u,3.6,v],[x+side*7.3,hub,0],2.16);
      base.span(teal,[u+side*1.12,3.6,v],[x+side*8.42,hub,0],.63);
      lights.lamp(-v,u,4.12,"#ffd789",1.8);
    }
    for(const [d,offset,color] of [[4.86,5.36,ivory],[4.31,6.05,copper],[3.2,8.36,steel],[2.54,8.7,teal]] as const)
      base.addOwned(new T.CylinderGeometry(d,d,.78,24).rotateZ(Math.PI/2),color,[x+side*offset,hub,0]);
    lights.lamp(0,x+side*9.16,hub,"#46b1ff",3.6);
  }
  base.addOwned(new T.CylinderGeometry(3.06,3.06,16,24).rotateZ(Math.PI/2),steel,[x,hub,0]);
  surface(root,base);
  lights.finish();
  for(let j=-5;j<=5;j++){
    const half=Math.sqrt(60**2-(Math.abs(j)*10-5)**2);
    solids.add(bay.x+x,bay.z-island+z+j*10,Math.abs(j)<4 ? 26:8,10,hub+half,Math.max(0,hub-half));
  }
  const far=frame(axle,light,false),distant=cabins(axle,false);
  let detail:ReturnType<typeof frame>|undefined,individual:ReturnType<typeof cabins>|undefined;
  return (px:number,pz:number,time:number)=>{
    const distance=Math.hypot(px-x,pz-z);
    root.visible=distance<7850;
    if(!root.visible)return;
    const a=rimAngle(time),close=distance<420;
    if(close){
      detail??=frame(axle,light,true);
      individual??=cabins(axle,true);
    }
    far(a,close);distant(a,close);
    detail?.(a,close);individual?.(a,close);
  };
}
