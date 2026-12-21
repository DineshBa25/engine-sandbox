import * as T from "three";
import type {Kit} from "../kit";
import {ivory,gold} from "../kit";
import {dome} from "../sites";
import {ring,soft,turn} from "../../highlands/interiors/decor";
import {centre,radius,recliners} from "./plan";

const dark="#071228",velvet="#223b59",aqua="#70eee0",bronze="#965331";
const front=-Math.PI/2;

export function starPortal({b,lit,sign}:Kit){
  const {entry:x,centre:z,door}=dome;
  b.box(dark,[x,3.882,z],1.135,1.433,8.223);
  b.box(gold,[x-.551,3.878,z],.167,1.295,7.891);
  b.box(velvet,[x-.607,3.878,z],.121,1.242,7.76);
  sign(x-.695,3.881,z,4.866,1.095,front,"A U R O R A","PLANETARIUM    /    B12",aqua);
  for(const d of [-1,1]){
    const v=z+d*3.152;
    b.box(dark,[x-.221,1.605,v],.614,3.224,2.023);
    for(let i=0;i<13;i++)b.box(velvet,[x-.529,1.604,v+(i-6)*.148],.071,3.206,.099);
    b.box(dark,[x-.554,1.826,v],.05,2.181,1.731);
    for(const s of [-1,1])b.box(gold,[x-.611,1.551,v+s*.916],.109,3.102,.042);
    const accent=d>0 ? "#fa9f47":aqua;
    for(const [u,h,r] of [[x-.653,2.069,.694],[x-.718,3.894,.381]]){
      b.add(new T.TorusGeometry(r,.018,5,32).rotateY(front),gold,[u,h,v]);
      lit.add(new T.IcosahedronGeometry(r*.071),ivory,[u,h+r*.866,v-r*.5]);
      b.add(new T.SphereGeometry(r*.47,18,10),accent,[u,h,v]);
      lit.add(new T.TorusGeometry(r*.676,.022,6,36).rotateX(1.14).rotateZ(.34*d).rotateY(front),ivory,[u,h,v]);
    }
    sign(x-.655,1.072,v,1.724,.469,front,d>0 ? "ORRERY":"SKY SHOWS",d>0 ? "MECHANICAL":"TAKE A SEAT",accent);
    for(const i of [0,1])lit.box(aqua,[x-.592,1.573,z+d*(door-.018+.126*i)],.043,3.146,.034);
  }
  for(let j=0;j<4;j++)lit.box(j%2 ? aqua:ivory,[x-.442+j*.366,3.132,z],.045,.044,4.243);
}

export function auditorium(k:Kit){
  const {b,lit,sign}=k;
  const aperture=.31,start=Math.PI+aperture,end=3*Math.PI-aperture;
  const segments=64;
  const step=(end-start)/segments;
  const at=(angle:number,r:number,y:number):[number,number,number]=>[centre+r*Math.cos(angle),y,r*Math.sin(angle)];
  b.box("#182635",[7.5,-.088,0],15,.192,2*dome.half);
  for(let i=0;i<segments;i++){
    const a=start+(i+.5)*step,w=2*radius*Math.tan(step/2);
    const strip=(r:number,y:number,l:number,h:number,width:number,color:string,light=false)=>
      (light ? lit:b).add(new T.BoxGeometry(l,h,width).rotateY(-a),color,at(a,r,y));
    strip(radius+.076,1.26,.229,2.56,w+.05,dark);
    strip(radius-.062,1.107,.086,1.606,w-.047,i%2 ? velvet:"#142a43");
    strip(radius-.135,.179,.252,.351,w+.03,bronze);
    strip(radius-.136,.368,.231,.036,w+.018,gold);
    strip(radius-.115,1.036,.16,1.392,.021,gold);
    strip(radius-.133,2.081,.195,.085,w+.03,gold);
    strip(radius-.133,2.224,.134,.133,w+.03,dark);
    strip(radius-.213,2.306,.076,.053,w+.03,aqua,true);
    strip(radius-.134,2.437,.113,.191,w+.03,velvet);
    if(i%4===1) {
      strip(radius-.18,1.178,.226,1.654,.203,bronze);
      strip(radius-.297,1.429,.071,.744,.116,ivory,true);
    }
    if(i%4===2)for(let j=-1;j<=1;j++) {
      const angle=a+j*.019,height=j ? .028:.093;
      lit.add(new T.BoxGeometry(.025,height,.023).rotateY(-angle),gold,at(angle,radius-.194,1.865));
    }
  }
  // A radial coffer over the entrance closes the section cut from the wall.
  b.box(dark,[.379,2.567,0],1.041,.513,4.763);
  b.box(dark,[.074,2.995,0],.204,.572,4.411);
  b.box(velvet,[.886,2.434,0],.057,.281,4.295);
  lit.box(aqua,[.923,2.306,0],.024,.053,4.335);
  sign(.948,2.471,0,2.054,.274,-front,"B12   /   LIFT   +   PAY","",aqua);
  for(const s of [-1,1]){
    b.box(dark,[.483,1.319,s*2.153],.994,2.657,.292);
    b.box(gold,[.987,1.159,s*2.151],.069,2.316,.131);
    for(let j=0;j<13;j++){
      const u=.583+.691*j;
      lit.box(aqua,[u,.018,s*.766],.213,.016,.032);
    }
    b.box(bronze,[5.11,.017,s*.928],8.674,.018,.046);
  }
  for(const [i,{x,z}] of recliners.entries()){
    soft(b,dark,[x,.259,z],1.644,.486,1.21,.137);
    soft(b,bronze,[x-.09,.312,z],1.588,.083,1.242,.04);
    soft(b,"#396486",[x,.534,z],1.245,.306,1.115,.132);
    soft(b,velvet,[x+.724,.425,z],.493,.222,1.083,.096,0,0,-.363);
    soft(b,velvet,[x-.687,1.013,z],.324,1.42,1.123,.141,0,0,.422);
    for(let j=0;j<5;j++)soft(b,"#376486",[x-.548,1.069,z+(j-2)*.175],.166,.844,.17,.072,0,0,.422);
    soft(b,"#34777a",[x-.753,1.551,z],.233,.417,.924,.105,0,0,.422);
    for(const d of [-1,1]){
      const v=z+d*.561;
      soft(b,dark,[x,.554,v],1.287,.596,.218,.101);
      soft(b,"#9d4934",[x,.852,v],1.19,.093,.231,.045);
      lit.box(aqua,[x,.421,v+d*.11],.703,.021,.008);
      ring(b,gold,[x+.377,.901,v],.082,.009);
      b.add(new T.CircleGeometry(.074,18).rotateX(-Math.PI/2),dark,[x+.377,.903,v]);
    }
    const side=Math.sign(z);
    sign(x,.661,z-side*.677,.621,.152,side===1 ? Math.PI:0,"0"+(i+1),"",aqua);
  }
  for(const r of [2.614,3.917,5.928])turn(b,bronze,[centre,0,0],[[r,.011],[r+.038,.011]],96);
}
