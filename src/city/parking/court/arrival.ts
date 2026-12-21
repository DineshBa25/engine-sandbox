import * as T from "three";
import {apron,run} from "../sites";
import {ivory,gold,cedar,charcoal,type Kit} from "../kit";
import {clock} from "./clock";
import {plinth} from "../exhibits";
import {medallion} from "./inlay";

const dark="#112427",warm="#ffd69d",bronze="#976036",mint="#74e5cf";
const x=run+apron/2,v=plinth.v;
type Point=[number,number,number];

function chandelier({b,lit}:Kit){
  const point=(r:number,a:number,h:number):Point=>[x+Math.cos(a)*r,h,v+Math.sin(a)*r];
  b.add(new T.CylinderGeometry(4.576,4.533,.161,72),dark,[x,4.018,v]);
  for(const r of [4.316,3.125,1.84,.782]) {
    b.add(new T.TorusGeometry(r,.066,6,72).rotateX(Math.PI/2),gold,[x,3.855,v]);
    lit.add(new T.TorusGeometry(r,.046,6,72).rotateX(Math.PI/2),warm,[x,3.797,v]);
  }
  for(let i=0;i<60;i++) {
    const a=i*Math.PI/30;
    const y=3.747+.117*Math.sin(4*a);
    b.span(i%3 ? bronze:gold,point(.871,a,3.911),point(4.24,a,3.911),.053);
    for(const r of [1.841,3.126]){
      const h=y-(i%3 ? 0:.121);
      b.span(gold,point(r,a,3.912),point(r,a,h),.038);
      lit.add(new T.CylinderGeometry(.043,.022,.2,7),i%4 ? ivory:mint,point(r,a,h-.093));
    }
  }
  b.add(new T.CylinderGeometry(.602,.7,.124,36),gold,[x,3.781,v]);
  lit.add(new T.CylinderGeometry(.49,.461,.123,36),ivory,[x,3.667,v]);
}

function arrivalWall(k:Kit) {
  const {b,lit,sign}=k;
  const end=run+apron;
  // Replace the industrial stop board with a fluted stone wall and a
  // brass chronometer. The black and gold accents lead to the lift.
  b.box(dark,[end-.316,2,0],.19,3.98,9.41);
  for(let j=-24;j<=24;j++){
    const tone=Math.abs(j)%4===0 ? bronze:cedar;
    b.box(tone,[end-.491,2,.186*j],.169,3.94,.127);
  }
  for(const s of [-1,1]){
    lit.box(warm,[end-.586,1.992,s*4.382],.057,3.894,.05);
    b.box(charcoal,[end-.58,1.936,3.039*s],.127,1.097,1.99);
    sign(end-.651,1.94,3.039*s,1.907,.81,-Math.PI/2,s>0 ? "GALLERY":"STUDIO",s>0 ? "LIFT   /   RIGHT":"LEFT   /   WORKSHOP");
  }
  const tick=clock(k,end);
  for(const s of [-1,1]){
    lit.box(warm,[end-.612,.203,2.564*s],.044,.053,3.329);
    for(let j=0;j<5;j++){
      const u=run+1.61+j*2.89,z=s*3.224;
      b.box(gold,[u,.016,z],1.859,.027,.077);
      lit.box(ivory,[u,.023,z],.781,.029,.03);
    }
  }
  return tick;
}

export function court(k:Kit){
  medallion(k);
  chandelier(k);
  const tick=arrivalWall(k);
  const {b,lit}=k;
  for(const s of [-1,1]){
    for(const d of [-1,1]) {
      const u=x+d*4.715;
      b.box(dark,[u,3.978,v+s*8.927],.422,.221,14.816);
      b.box(gold,[u+d*.207,3.891,v+s*8.927],.05,.111,14.793);
      lit.box(warm,[u,3.858,v+s*8.927],.119,.051,14.813);
    }
    for(let j=0;j<9;j++){
      const z=v+s*(5.269+j*1.318);
      for(let i=0;i<3;i++)b.box(cedar,[x,3.996,z+i*.226],8.82,.202,.118);
    }
  }
  return tick;
}
