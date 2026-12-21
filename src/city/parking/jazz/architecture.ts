import * as T from "three";
import type {Builder} from "../../highlands/interiors/decor";
import {club} from "../sites";
import type {Kit} from "../kit";
import {stage} from "./plan";

export const ebony="#191421",petrol="#123338",brass="#dca656",sun="#ffce82",velvet="#862043",rose="#ff7269";
export const front=-Math.PI/2;
type V=[number,number,number];
export function arc(b:Builder,c:string,x:number,y:number,z:number,r:number,t:number){
  b.add(new T.TorusGeometry(r,t,5,36,Math.PI).rotateY(front),c,[x,y,z]);
}
export function jazzFront({b,lit,sign}:Kit){
  const {entry:x,centre:z,door}=club;
  b.box(ebony,[x,3.68,z],.77,1.494,4.32);
  sign(x-.605,3.633,z,3.837,.896,front,"BLUE  NOTE  ROOM","REGENT GRAND    /    JAZZ TRIO    /    B5",rose);
  for(const s of [-1,1]){
    const v=z+s*2.892;
    b.box(petrol,[x-.39,2.161,v],.287,4.322,2.24);
    for(let j=0;j<10;j++){
      const h=2.597+.795*Math.cos((j-4.5)*.581);
      b.box(brass,[x-.553,2.13,v+s*.177*(j-4.5)],.036,h,.041);
    }
    sign(x-.585,2.29,v,1.862,.565,front,s>0 ? "Lake Waltz":"Night Ferry","TONIGHT   /   ON REQUEST",brass);
    lit.box(sun,[x-.57,2.04,z+s*(door-.04)],.041,4.07,.058);
    b.box(brass,[x-.468,3.63+s*.496,z],.19,.084,4.406);
    for(let j=-10;j<=10;j++)lit.add(new T.IcosahedronGeometry(.041),sun,[x-.571,3.63+s*.496,z+j*.204]);
  }
  b.box(ebony,[x-.01,3.008,z],1.082,.156,3.68);
  lit.box(rose,[x-.558,3.01,z],.047,.045,3.496);
}
export function salon(k:Kit){
  const {b,lit,sign}=k;
  const {half,door}=club;
  b.box("#351b25",[7.5,-.094,0],15,.189,half*2);
  b.box(ebony,[7.5,4.328,0],15,.27,half*2);
  b.box(velvet,[14.871,2.1,0],.25,4.2,half*2);
  sign(.421,3.536,0,2.84,.747,-front,"E X I T","REGENT GRAND    /    B5",brass);
  for(const s of [-1,1]){
    b.box(petrol,[.244,2.109,(half+door)*s*.5],.161,4.218,half-door);
    b.box(brass,[.306,1.545,door*s],.245,3.09,.128);
    b.box(petrol,[7.5,2.121,s*(half-.098)],15,4.242,.196);
    for(const h of [.151,1.322,1.45,3.864])b.box(brass,[7.45,h,s*6.396],14.61,.041,.067);
    for(let i=0;i<7;i++){
      const x=1.442+i*2.054;
      for(const d of [-1,1]){
        b.span(brass,[x,3.63,s*6.415],[x+d*.713,2.54,s*6.415],.027);
        b.span(brass,[x,1.662,s*6.415],[x+d*.713,2.54,s*6.415],.027);
      }
      b.box(ebony,[x+.955,2.087,s*6.404],.17,4.174,.162);
      lit.box(sun,[x+.955,2.836,s*6.268],.081,2.03,.119);
    }
    for(const z of [1.495,1.59,5.646])b.box(brass,[stage*.5,.007,s*z],stage,.012,.033);
    for(let i=0;i<5;i++){
      const x=1.432+i*2.168;
      b.box(petrol,[x,4.144,s*3.191],2.041,.156,6.119);
      for(const h of [2.738,2.866]){
        for(const d of [-1,1]){
          b.box(brass,[x,4.035,s*3.191+d*h],1.863,.063,.027);
          b.box(brass,[x+d*h*.293,4.035,s*3.191],.029,.063,h*2);
        }
      }
      lit.box(sun,[x,4.012,s*3.191],.026,.047,5.113);
    }
  }
  // A brass sunrise rises out of the floor and folds over the bandstand.
  b.box(ebony,[(stage+15)/2,.156,0],15-stage,.312,12.823);
  for(const y of [.089,.26])lit.box(sun,[stage-.013,y,0],.033,.021,12.78);
  for(let i=-37;i<=37;i++){
    const x=14.568+.046*Math.cos(i*.37);
    b.add(new T.CylinderGeometry(.129,.182,4.168,8),i%3 ? velvet:"#791737",[x,2.259,.174*i]);
  }
  for(let j=0;j<5;j++){
    const r=1.957+.488*j;
    arc(b,brass,14.239,.24,0,r,.052);
    arc(lit,j%2 ? sun:rose,14.218,.24,0,r-.098,.018);
    for(const s of [-1,1]){
      b.box(brass,[14.227,1.871,s*(r+2.339)],.142,2.023+j*.352,.129);
      lit.box(sun,[14.142,1.871,s*(r+2.339)],.034,2.001+j*.352,.051);
    }
  }
  for(let j=-12;j<=12;j++){
    const ray=(r:number):V=>[14.167,.461+Math.cos(.116*j)*r,Math.sin(.116*j)*r];
    b.span(brass,ray(.56),ray(j%2 ? 1.51:1.691),.033);
  }
  for(const z of [-3.14,-1.64,0,1.65,3.14]){
    b.box(ebony,[10.606,3.992,z],.052,.434,.047);
    b.add(new T.CylinderGeometry(.163,.196,.339,16).rotateZ(.576),ebony,[10.654,3.892,z]);
    lit.add(new T.CylinderGeometry(.159,.159,.015,16).rotateZ(.576),sun,[10.748,3.743,z]);
  }
}
