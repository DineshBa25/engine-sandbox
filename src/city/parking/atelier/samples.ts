import * as T from "three";
import {soft} from "../../highlands/interiors/decor";
import type {Kit} from "../kit";
import {black,ink,milk,steel,copper,ice,bronze} from "./architecture";
import {swatches} from "./plan";

// Five different wheel faces machined from radial, offset pairs of spokes.
export function wheels({b,sign}:Kit,x:number,n:number,z=6.379){
  const color=[milk,bronze,steel,"#d8c598","#a1b4cb"][n];
  const y=1.937;
  const circle=(c:string,r:number,t:number,d:number)=>b.add(new T.TorusGeometry(r,t,8,44),c,[x,y,z-d]);
  b.add(new T.CylinderGeometry(.507,.507,.127,40).rotateX(Math.PI/2),black,[x,y,z+.062]);
  circle(steel,.461,.027,.097);
  circle(color,.49,.025,.127);
  circle(color,.44,.017,.137);
  b.add(new T.CylinderGeometry(.097,.097,.131,16).rotateX(Math.PI/2),color,[x,y,z-.117]);
  circle(black,.067,.019,.181);
  const count=[5,7,8,6,10][n];
  const p=(a:number,r:number,d:number):[number,number,number]=>[x+r*Math.cos(a),y+r*Math.sin(a),z-d];
  for(let j=0;j<count;j++){
    const a=j*2*Math.PI/count;
    b.span(color,p(a,.074,.145),p(a+.031*n,.245,.101),.061);
    for(const s of [-1,1])b.span(color,p(a+.031*n,.218,.109),p(a+.116*s+.056*n,.456,.116),n<2 ? .043:.029);
  }
  sign(x,1.129,z+.095,1.43,.362,Math.PI,["FORGE","HELIX","SPORT","VECTOR","TURBINE"][n],"DESIGN    /    0"+(n+1),ice);
}
export function sample(){
  // A moulded paint sample shows a crown, shoulders and shallow flanks
  // under the same strip lights. Use the same form upstairs and on B4.
  const shape=new T.SphereGeometry(1,28,22);
  const p=shape.getAttribute("position");
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const arch=Math.exp(-5*x*x-4*(y-.18)**2);
    const shoulder=Math.exp(-38*(Math.abs(x)-.71)**2);
    const width=.348-.031*y-.034*Math.cos(y*5);
    p.setXYZ(i,width*x,.556*y*(1.36-.36*y*y),z*(.149+.137*arch+.054*shoulder));
  }
  shape.computeVertexNormals();
  return shape.rotateX(-.194);
}
export function displays(k:Kit){
  const {b,sign,lit,lamp}=k;
  for(const s of [-1,1]){
    b.box(ink,[7.65,2.12,s*6.599],10.787,4.21,.249);
    b.box(black,[7.65,.416,s*6.358],10.863,.832,.699);
    b.box(steel,[7.65,.843,s*6.295],10.904,.067,.69);
    lit.box(copper,[7.65,.739,s*5.996],10.769,.036,.027);
    for(let i=0;i<10;i++){
      const x=2.83+i*1.07;
      b.box(bronze,[x,.411,s*6.002],.996,.021,.015);
      b.box(bronze,[x-.517,.411,s*6.002],.019,.572,.015);
    }
    for(let i=0;i<6;i++){
      const x=2.3+2.14*i;
      b.box(black,[x,2.129,s*6.449],.135,4.22,.37);
      lit.box(milk,[x,2.054,s*6.256],.053,3.876,.026);
    }
    for(const y of [.938,2.961,4.022])lit.box(ice,[7.65,y,s*6.447],10.7,.023,.053);
    b.box(black,[7.65,3.493,6.202*s],4.224,.795,.122);
    sign(7.65,3.493,6.132*s,4.171,.736,s<0 ? 0:Math.PI,
      s<0 ? "C O L O U R":"A L L O Y",s<0 ? "THE FINISH LIBRARY    /    SERIES 01":"WHEEL STUDIES    /    SERIES 02",copper);
  }
  for(let j=0;j<5;j++)wheels(k,11.93-2.14*j,j);
  const selection=swatches.map(([name,paint],j)=>{
    const x=2.901+2.14*Math.floor(j/2)+.944*(j%2);
    const y=2.157,z=-6.383;
    soft(b,black,[x,y,z],.794,1.286,.074,.034);
    b.add(sample(),paint,[x,y,z+.117]);
    b.span(steel,[x,.879,-6.23],[x,1.108,-6.309],.025);
    sign(x,1.268,-6.278,.899,.293,0,name.toUpperCase(),"C  /  "+String(j+1).padStart(2,"0"),paint);
    return lamp([x,1.031,-6.31],[.732,.037,.025],steel);
  });
  return (hex:string)=>selection.forEach((set,i)=>set(swatches[i][1]===hex ? copper:steel));
}
