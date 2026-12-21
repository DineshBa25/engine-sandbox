import * as T from "three";
import {model} from "../../harbor/model";
import {ink,brass,oak,walnut,teal,white,type House} from "../houseKit";
import {ring,soft,turn,type Builder} from "../interiors/decor";
import {tub} from "./plan";

const {x,z}=tub;
function barrel(h:House,b:Builder) {
  const colours=["#905337","#aa6941","#854832","#b67347","#ab6135"];
  turn(b,walnut,[x,0,z],[[1.73,.07],[1.79,.16],[1.79,.935]],64);
  for(let i=0;i<64;i++) {
    const a=i*Math.PI/32;
    b.add(new T.BoxGeometry(.171,.81,.069).rotateY(a),colours[i%5],
      [x+1.798*Math.sin(a),.546,z+1.798*Math.cos(a)]);
  }
  for(const y of [.263,.789]) {
    turn(b,ink,[x,y,z],[[1.816,-.042],[1.85,-.035],[1.85,.035],[1.816,.042]],64);
    for(let j=0;j<16;j++) {
      const a=j*Math.PI/8;
      b.add(new T.IcosahedronGeometry(.019),brass,[x+1.852*Math.sin(a),y,z+1.852*Math.cos(a)]);
    }
  }
  turn(b,white,[x,0,z],[[1.829,.899],[1.899,.938],[1.899,1.015],[1.861,1.052],[1.627,1.052],
    [1.585,1.019],[1.585,.899]],72);
  turn(b,"#2b787c",[x,0,z],[[1.582,.908],[1.582,.992]],72);
  for(let j=0;j<96;j++){
    const a=j*Math.PI/48;
    b.add(new T.BoxGeometry(.097,.047,.01).rotateY(a),["#85c4bd","#396266","#4d9e9e","#6eb1ac"][j%4],
      [x+1.576*Math.sin(a),.96,z+1.576*Math.cos(a)]);
  }
  turn(b,brass,[x,0,z],[[1.77,1.054],[1.785,1.054]],72);
  for(const a of [-Math.PI/2,-.445,.445,Math.PI-.445,Math.PI+.445]){
    const u=x+1.655*Math.sin(a),v=z+1.655*Math.cos(a);
    soft(b,ink,[u,1.074,v],.635,.188,.295,.088,0,a);
    soft(h.cloth,"#245753",[u,1.132,v],.68,.161,.279,.075,0,a);
  }
  h.solid(x,z,3.61,3.61,1.14);
  h.lighting.light(x,z,2.9);
}

function stair(h:House,b:Builder){
  for(let i=0;i<3;i++) {
    const u=x+2.611-.319*i,y=.326+.241*i;
    soft(b,walnut,[u,(y+.061)*.5,z],.333,y-.065,1.33,.023);
    soft(b,oak,[u,y,z],.349,.055,1.401,.021);
    for(let j=0;j<5;j++)b.box("#66402c",[u-.103+.052*j,y+.029,z],.008,.004,1.236);
    h.glow.box("#ffd496",[u+.167,y-.051,z],.01,.012,1.213);
  }
  for(const s of [-1,1]) {
    const v=z+s*.62;
    b.span(brass,[x+1.98,.749,v],[x+1.98,1.548,v],.052);
    b.span(brass,[x+2.62,.302,v],[x+2.62,1.073,v],.052);
    b.span(walnut,[x+1.97,1.55,v],[x+2.653,1.06,v],.076);
  }
  h.solid(x+2.264,z,1.032,1.399,1.55);
  h.lighting.light(x+2.497,z,1.3);
}

function tray(h:House,b:Builder) {
  const u=x+.35,v=z+1.59;
  soft(b,walnut,[u,1.088,v],.81,.067,.423,.028);
  for(let i=0;i<12;i++)b.box(oak,[u-.356+i*.065,1.123,v],.058,.014,.399);
  for(const s of [-1,1])b.box(brass,[u+.396*s,1.148,v],.016,.043,.335);
  for(let j=0;j<2;j++) {
    const a=u-.247+j*.19;
    turn(b,teal,[a,1.129,v],[[.055,0],[.074,.034],[.071,.123],[.061,.123],[.06,.082]]);
    b.add(new T.CylinderGeometry(.064,.064,.01,16),"#894729",[a,1.226,v]);
    ring(b,brass,[a,1.252,v],.068,.005);
  }
  for(const [dx,dz,height] of [[.21,.009,.231],[.074,-.078,.114],[.18,-.114,.089]]) {
    turn(b,"#f2c18d",[u+dx,1.13,v+dz],[[.06,0],[.059,height],[.046,height],[.046,height-.031]]);
    h.glow.add(new T.SphereGeometry(.023,7,6).scale(.7,1.96,.7),"#ffc463",[u+dx,1.14+height,v+dz]);
  }
}

export function cedar(h:House) {
  const b=model();
  barrel(h,b);
  stair(h,b);
  tray(h,b);
  soft(b,ink,[x,1.061,z-1.718],.52,.045,.212,.021);
  for(const d of [-1,1]) {
    b.add(new T.CylinderGeometry(.058,.058,.021,16),brass,[x+.179*d,1.091,z-1.718]);
    b.box(ink,[x+.18*d,1.103,z-1.732],.009,.005,.062);
  }
  const panel=model();
  for(let j=0;j<4;j++)panel.box("#ffffff",[x-.069+j*.046,1.086,z-1.718],.025,.005,.022+j*.021);
  const lamp=new T.MeshBasicMaterial({color:0xffca82});
  h.movable(h.room,panel,"Cedar spa / pump status",lamp);
  h.decor(b,"Cedar spa / coopered barrel and tea service");
  return lamp;
}
