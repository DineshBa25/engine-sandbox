import * as T from "three";
import type {City} from "../../scenery";
import type {Builder} from "../interiors/decor";
import {groundAt} from "../route";

export const plots=[
  {name:"Juniper Lodge",side:-1,z:1639,d:55,levels:2,stone:"#ccab83",wood:"#75402b",roof:"#653532"},
  {name:"Maison Lune",side:-1,z:1720,d:63,levels:3,stone:"#eddfc9",wood:"#ac683b",roof:"#425056"},
  {name:"Rowan Manor",side:-1,z:1801,d:49,levels:2,stone:"#a69f8f",wood:"#384d45",roof:"#304047"},
  {name:"Maple Court",side:1,z:1794,d:55,levels:2,stone:"#dec9a6",wood:"#733724",roof:"#82432f"},
  {name:"Villa Bellavista",side:1,z:2007,d:56,levels:2,stone:"#f0deaa",wood:"#547269",roof:"#b05533"},
  {name:"Gable House",side:-1,z:2024,d:51,levels:3,stone:"#aa5b45",wood:"#744333",roof:"#514038"},
];
type Position=[number,number,number];

// In every garden, u runs from the highway centre towards the pool.
// v is always along the highway. Mirror both props and their footprints.
export function gardenKit(city:City,b:Builder,bulbs:Builder,i:number){
  const lot=plots[i],{side,z,d}=lot;
  const height=groundAt(-1000+d*side,z);
  function at(u:number,y:number,v:number):Position{
    return [-1000+side*u,height+y,z+v];
  }
  function block(c:string,u:number,y:number,v:number,l:number,t:number,w:number){
    b.box(c,at(u,y,v),l,t,w);
  }
  function light(u:number,y:number,v:number,l:number,t:number,w:number,c="#ffdc94"){
    bulbs.box(c,at(u,y,v),l,t,w);
  }
  function solid(u:number,v:number,l:number,w:number,high:number){
    city.solids.add(-1000+side*u,z+v,l,w,height+high);
  }
  function arc(c:string,u:number,y:number,v:number,r:number,t:number,n=16){
    b.add(new T.CylinderGeometry(r,r,t,n),c,at(u,y,v));
  }
  function crown(c:string,u:number,y:number,v:number,r:number,h:number){
    b.add(new T.IcosahedronGeometry(1).scale(r,h,r),c,at(u,y,v));
  }
  function hedge(u:number,v:number,l:number,w:number,t:number){
    block(i===3 ? "#365039":"#314f34",u,t*.5,v,l,t,w);
    block(i===3 ? "#608342":"#527038",u,t,v,l-.055,.118,w-.055);
    solid(u,v,l,w,t);
  }
  function tree(u:number,v:number,a:number,red=false){
    const colors=red ? ["#913335","#c5542e","#e38727"]:["#2f5438","#567737","#86954b"];
    const p=at(u,0,v);
    b.add(new T.CylinderGeometry(.123*a,.184*a,2.71*a,7),duramen,at(u,1.33*a,v));
    for(let j=0;j<5;j++){
      const t=(u+v)*4.07+j*2.4,r=(1-j*.18)*1.29*a;
      const x=u+Math.cos(t)*r,z=v+Math.sin(t)*r,y=(2.465+j*.316)*a;
      b.span(duramen,[p[0],p[1]+1.28*a,p[2]],at(x,y,z),.152*a);
      crown(colors[Math.floor(j/2)],x,y,z,(1.29-j*.068)*a,(.824+.046*j)*a);
    }
    solid(u,v,.34*a,.34*a,3.1*a);
  }
  function cypress(u:number,v:number,s:number){
    block(duramen,u,.635,v,.223,1.27,.223);
    for(let j=0;j<3;j++)crown(["#1e4430","#2e5834","#497039"][j],u,(1.48+j*.99)*s,v,(.774-j*.109)*s,(1.13+j*.134)*s);
    solid(u,v,.66,.66,s*4.8);
  }
  function paving(u:number,v:number,l:number,w:number,top:number){
    city.pavingTops.add(-1000+side*u,z+v,l,w,height+top);
  }
  return {...lot,b,i,front:d-12,at,block,light,solid,arc,crown,hedge,tree,cypress,paving};
}
export type Kit=ReturnType<typeof gardenKit>;
export const dark="#223138",duramen="#603b2b",cream="#fff0d6",tile="#d9c0a1",slate="#48505b",gold="#ce9b52";
