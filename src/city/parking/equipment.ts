import * as T from "three";
import {soft,turn} from "../highlands/interiors/decor";
import {apron,run,near,turn as bend} from "./sites";
import {charcoal,ivory,sand,type Kit} from "./kit";
import {zone} from "./murals";
import {annex} from "./sites";

const red="#bc362b",nickel="#7e909c",green="#67ffbd";
export function chargePost({b,lit,sign}:Kit,u:number){
  const v=near+.893;
  b.box(charcoal,[u,.072,v],.791,.144,.53);
  soft(b,sand,[u,1.108,v],.643,2.006,.416,.08);
  b.box(charcoal,[u,1.493,v+.204],.533,.922,.079);
  b.box("#335255",[u,1.553,v+.248],.454,.437,.064);
  sign(u,1.657,v+.282,.438,.147,0,"READY");
  for(let i=0;i<5;i++)lit.box(green,[u+(i-2)*.078,1.479,v+.281],.057,.081,.039);
  lit.box(green,[u,1.873,v+.239],.467,.043,.042);
  lit.box(green,[u,2.019,v+.172],.487,.062,.083);
  for(const d of [-1,1]) {
    const x=u+d*.963;
    turn(b,charcoal,[x,0,v],[[.138,0],[.142,.055],[.087,.09],[.087,.804],[.057,.843],[0,.843]],10);
    for(const y of [.281,.507,.696])b.add(new T.CylinderGeometry(.089,.089,.089,10),"#ecbd5b",[x,y,v]);
  }
  const curve=new T.CatmullRomCurve3([[.24,.931,.09],[.421,.764,.247],[.482,.296,.308],[.742,.465,.297],
    [.624,1.238,.246],[.395,1.497,.235],[.259,1.382,.22]].map(([x,y,z])=>new T.Vector3(x,y,z)));
  b.add(new T.TubeGeometry(curve,24,.026,6),charcoal,[u,0,v]);
  b.span(nickel,[u+.293,1.418,v+.254],[u+.43,1.21,v+.368],.109);
  b.box("#2b7d70",[u,.011,near+6.042],1.469,.014,1.437);
  const pts=[[-.031,.584],[.323,.584],[-.053,.086],[.284,.086],[-.331,-.617],[-.091,-.09],[-.41,-.09]];
  // Pavement flash, facing the aisle.
  b.faces(ivory,[0,1,2,0,2,6,6,2,5,2,3,5,5,3,4].map(i=>[u+pts[i][0],.021,near+6.042-pts[i][1]]));
}

function cabinet({b,lit,sign}:Kit,x:number,s:number,v:number){
  b.box(red,[x,1.53,v],.272,1.933,1.35);
  b.box(charcoal,[x+.144*s,1.418,v],.054,1.409,1.182);
  const a=x+s*.206;
  for(let j=0;j<5;j++)b.add(new T.TorusGeometry(.088+j*.041,.024,4,18).rotateY(Math.PI/2),
    "#c36543",[a,1.772,v+.272]);
  b.add(new T.CylinderGeometry(.149,.149,.701,12),red,[a,1.275,v-.241]);
  b.add(new T.SphereGeometry(.145,10,7),red,[a,1.609,v-.241]);
  b.box(nickel,[a,1.808,v-.256],.078,.168,.063);
  b.box(red,[a,1.917,v-.322],.095,.042,.212);
  b.add(new T.CylinderGeometry(.15,.15,.239,12),ivory,[a,1.382,v-.241]);
  b.span(nickel,[a,1.363,v+.43],[a,.925,v+.297],.063);
  sign(a,2.287,v,1.18,.259,s*Math.PI/2,"FIRE   /   HOSE","",red);
  lit.box(ivory,[a,2.53,v],.072,.065,1.334);
}

export function services(k:Kit) {
  const {b,lit,sign,g,level}=k;
  const [name,color]=zone(level);
  for(const s of [-1,1]){
    if(s<0 && annex(g,level))continue;
    const x=s<0 ? run+apron-.412:-apron+.412;
    const v=bend/2;
    cabinet(k,x,s,v+3.653);
    b.box(charcoal,[x,1.887,v],.216,3.059,5.546);
    b.box(color,[x+s*.122,1.85,v],.086,2.84,5.263);
    sign(x+s*.171,2.342,v,5.029,1.387,s*Math.PI/2,"","",color,level);
    sign(x+s*.171,1.019,v,5.029,.948,s*Math.PI/2,name,g.name.toUpperCase(),color);
    lit.box(ivory,[x+s*.186,3.357,v],.138,.042,5.211);
    const mid=v-3.608;
    b.box(charcoal,[x,1.602,mid],.198,2.62,1.282);
    for(let i=0;i<16;i++)b.box(nickel,[x+s*.111,.517+i*.141,mid],.111,.053,1.218);
    const z=x+s*.061;
    for(const j of [-1,1]){
      const a=mid+j*.72;
      b.box("#a7b0a6",[z,1.951,a],.101,3.891,.106);
      for(const h of [.747,2.801])b.box(charcoal,[z,h,a],.123,.107,.129);
    }
  }
  // Break up the blank back of the payment machine; the card slot
  // and keypad face the crossing, the tariff faces the lift.
  sign(11.94,1.536,30.274,.938,.381,0,"PARKING","$2   /   30 MIN");
}
