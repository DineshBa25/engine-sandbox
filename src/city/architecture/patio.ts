import {Matrix4} from "three";
import type {City} from "../scenery";
import type {Entrance} from "./homeAccess";

export function patioDoor(city:City,e:Entrance,trim:string,color:string){
  const {x,z,side}=e;
  const matrix=new Matrix4();
  const move=(c:string,u:number,y:number,v:number,w:number,h:number,d:number)=>{
    const a=x+u,b=z+v*side;
    city.part("box",c,a,y,b,w,h,d,w<1.4,undefined,set=>e.draw.push(t=>{
      matrix.makeScale(w,h,d).setPosition(a+1.47*t,y,b);
      set(matrix);
    }));
  };
  city.box(trim,x,2.82,z,1.87,.174,.22,true);
  city.box("#343e44",x+.73,2.806,z+side*.137,3.17,.076,.065,true);
  move(color,0,1.679,.143,1.447,2.153,.088);
  for(const s of [-1,1]){
    city.box(trim,x+.79*s,1.695,z,.149,2.233,.198,true);
    for(let j=0;j<2;j++)move("#38546a",s*.311,1.381+.871*j,.143,.573,.808,.102);
    move("#e6bb75",-.522,1.441,.143+.089*s,.061,.441,.076);
  }
  for(let i=0;i<3;i++){
    const h=.617-i*.152;
    city.box(i===0 ? "#926240":"#b79877",x,h/2,z+side*(.421+i*.447),2.56+.31*i,h,.453,true);
  }
  for(const s of [-1,1]){
    city.box("#364444",x+s*1.12,2.209,z,.162,.423,.177,true);
    city.part("light","#ffe0a9",x+s*1.12,2.193,z+.105*side,.121,.277,.078,true);
  }
}
