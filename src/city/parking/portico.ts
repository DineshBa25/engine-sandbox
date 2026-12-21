import * as T from "three";
import {soft,planter,type Builder} from "../highlands/interiors/decor";
import {ceiling} from "./arrival/ceilings";
import {charcoal,gold,ivory} from "./kit";

export const arcadeBays=[.56,6.14,11.72,17.3,22.88,28.46],carts=[5.971,20.08];
type V=[number,number,number];
type Style={wood:string;detail:string;wall:string};

function trolley(b:Builder,x:number,z:number) {
  soft(b,gold,[x,.348,z],.752,.133,1.393,.059);
  soft(b,"#812d28",[x,.433,z],.732,.071,1.367,.034);
  for(const d of [-1,1]) {
    for(const a of [-1,1]){
      const t=z+d*.517;
      b.box(gold,[x+a*.263,.283,t],.072,.142,.11);
      b.add(new T.CylinderGeometry(.096,.096,.07,12).rotateZ(Math.PI/2),charcoal,[x+a*.263,.241,t]);
    }
    b.box(gold,[x,1.046,z+d*.61],.056,1.301,.056);
    b.span(gold,[x,1.683,z+d*.61],[x,1.963,z+d*.4],.055);
  }
  b.box(gold,[x,1.963,z],.061,.061,.81);
  b.add(new T.SphereGeometry(.075,10,7),gold,[x,2.045,z]);
  for(let i=0;i<3;i++){
    const v=z+.418*(i-1),h=[.59,.713,.438][i];
    soft(b,["#3f5951","#b26e3e","#293d50"][i],[x,.46+h/2,v],.552,h,.34,.067);
    soft(b,charcoal,[x,.493+h,v],.21,.108,.067,.027);
    for(const a of [-1,1])b.box(gold,[x+.277,.465+h/2,v+.088*a],.015,h-.02,.029);
  }
}

// Filled spandrels span each arch, not just an outline floating below the ceiling.
function arch(b:Builder,lit:Builder,frame:(dx:number,y:number)=>V,r:number,height:number,stone:string,band:string) {
  const point=(i:number):V=>frame(-r*Math.cos(i*Math.PI/18),height+.997*Math.sin(i*Math.PI/18));
  for(let i=0;i<18;i++){
    const a=point(i),c=point(i+1);
    const high:V=[a[0],5.19,a[2]],next:V=[c[0],5.19,c[2]];
    b.faces(stone,[a,c,high,c,next,high]);
    b.span(band,a,c,.14);
    lit.span("#ffdfa5",[a[0],a[1]-.081,a[2]],[c[0],c[1]-.081,c[2]],.04);
  }
}

function pier(b:Builder,lit:Builder,x:number,z:number,{wood,wall}:Style) {
  b.box(wood,[x,2.611,z],.727,5.149,.747);
  b.box(wall,[x,.39,z],.979,.56,.981);
  for(const y of [.211,.66,3.282,3.522])b.box(gold,[x,y,z],.965,.081,.961);
  for(let s=0;s<4;s++){
    const dx=Math.round(Math.cos(s*Math.PI/2)),dz=Math.round(Math.sin(s*Math.PI/2));
    const at=(d:number):V=>[x+dx*d,2,z+dz*d];
    b.box(gold,at(.368),dx ? .052:.44,1.796,dz ? .052:.44);
    lit.box(ivory,at(.401),dx ? .037:.325,1.612,dz ? .037:.325);
    for(const y of [1.436,2.564])b.box(wood,[x,y,z],.864,.036,.864);
  }
}

export function portico(b:Builder,lit:Builder,style:Style,index:number) {
  const {wood,detail,wall}=style;
  const glow=[ivory,"#81e2d5","#ffc18e","#b5dcff"][index];
  for(const z of arcadeBays){
    arch(b,lit,(x,y)=>[14.885+x,y,z],4.302,3.781,wood,gold);
    for(const x of [10.57,19.2]){
      pier(b,lit,x,z,style);
      if(z>1)arch(b,lit,(d,y)=>[x,y,z-2.79+d],2.788,3.46,wall,detail);
    }
    if(z<1)continue;
    const d=z-2.79;
    b.box(wood,[19.46,2.528,d],.136,4.927,4.81);
    b.box(detail,[19.371,2.195,d],.064,3.072,4.635);
    b.box(charcoal,[19.33,2.195,d],.06,2.956,4.527);
    b.box(gold,[19.291,2.195,d],.057,2.853,4.415);
    for(const h of [.588,3.803])lit.box(glow,[19.333,h,d],.166,.064,4.85);
    ceiling(b,lit,d,index);
  }
  for(const x of [10.57,19.2]) {
    planter(b,x,-2.64,.572,.127);
    b.box(wood,[x,4.131,-1.642],.364,.239,3.138);
    for(let j=0;j<9;j++) {
      const left=x<15;
      b.box(gold,[x+(left ? 1:-1)*(.24+j*.345),4.011,-1.48],.089,.079,3.114);
    }
  }
  for(const z of carts)trolley(b,9.276,z);
}
