import * as T from "three";
import {model} from "../../harbor/model";
import {upper as y} from "../floors";
import {brass,ink,linen,white,walnut,teal,oak,type House} from "../houseKit";
import {flowers,turn,ring,soft,volumes,type Builder} from "./decor";
import {readingLamp,sofa} from "./furnishings";
import {reef} from "./reef";

function drinks(h:House,b:Builder) {
  const malachite="#19453c";
  b.box(walnut,[6.3,y+1.81,4.873],7,3.62,.283);
  h.solid(6.3,4.772,7,.617,y+3.62,y);
  b.box(malachite,[6.3,y+.428,4.594],7.013,.856,.813);
  for(let i=0;i<=5;i++) {
    b.box(oak,[2.835+i*1.384,y+2.184,4.578],.061,2.683,.416);
    if(i<5) {
      b.box(ink,[3.527+i*1.384,y+2.184,4.718],1.313,2.648,.055);
      for(let k=0;k<2;k++)
        b.box(brass,[3.432+.19*k+i*1.384,y+.448,4.154],.029,.265,.062);
    }
  }
  for(let j=0;j<4;j++) {
    const level=y+.856+j*.693;
    b.box(brass,[6.3,level,4.383],7,.071,.558);
    h.glow.box("#ffae52",[6.3,level+.058,4.621],6.87,.049,.05);
    for(let i=0;i<25;i++) {
      const x=3.038+.246*(i%5)+Math.floor(i/5)*1.384,a=level+.036;
      const t=.201+.038*((i+3*j)%4),r=.064+.009*((i+j)%4);
      const c=["#355a55","#944b21","#475938","#593129","#82652c"][(i+j)%5];
      turn(b,c,[x,a,4.344],[[r*.87,0],[r,.029],[r,t],[.033,t+.073],[.029,t+.17],[0,t+.17]],8);
      b.box(i%4===0 ? "#d9ac6b":linen,[x,a+.137,4.344-r],r*1.38,.092,.016);
      b.box(ink,[x,a+.14,4.333-r],r*.851,.01,.016);
      b.box(brass,[x,a+t+.166,4.344],.063,.057,.073);
    }
  }
  b.box(walnut,[6.45,y+.542,2.56],6.3,1.07,1.08);
  h.solid(6.45,2.56,6.63,1.241,y+1.175,y);
  soft(b,"#262f33",[6.45,y+1.126,2.56],6.62,.092,1.23,.045);
  b.box(brass,[6.45,y+1.066,2.56],6.58,.022,1.222);
  for(let i=0;i<34;i++) b.box(oak,[3.45+i*.182,y+.542,2.003],.104,1.057,.086);
  b.span(brass,[3.472,y+.219,1.838],[9.438,y+.219,1.838],.057);
  for(let i=0;i<5;i++) {
    const x=4.04+i*1.21;
    const chair=[x,y,1.368] as [number,number,number];
    turn(b,brass,chair,[[.317,0],[.316,.041],[.084,.107],[.039,.161],[.039,.668],[.232,.729]]);
    ring(b,brass,[x,y+.277,1.368],.27,.018);
    b.box(brass,[x,y+.277,1.368],.536,.032,.031);
    turn(b,teal,chair,[[.251,.696],[.291,.731],[.308,.819],[.271,.866],[0,.866]]);
    for(const s of [-1,1])b.box(brass,[x+s*.207,y+.912,1.151],.028,.451,.026);
    soft(h.cloth,teal,[x,y+1.037,1.107],.548,.273,.111,.052,-.082);
    h.solid(x,1.368,.579,.617,y+1.161,y);
    h.lamp(x,2.5,y+2.66,y+3.78);
    if(i===2)continue;
    const a=y+1.172;
    turn(b,brass,[x,a,2.339],[[.139,0],[.139,.011],[0,.011]]);
    turn(b,white,[x,a,2.339],[[.062,.015],[.016,.037],[.01,.135],[.087,.218],[.083,.224],[0,.224]]);
    b.add(new T.CylinderGeometry(.078,.039,.054,12),"#db7442",[x,a+.204,2.339]);
    b.add(new T.CylinderGeometry(.048,.048,.011,10).rotateX(1.57),"#bbcb37",[x+.06,a+.237,2.339]);
  }
  flowers(b,3.441,y+1.174,2.771,.156,white);
  for(const s of [-1,1]) {
    const x=6.45+s*.171;
    b.box(brass,[x,y+1.552,2.687],.068,.202,.078);
    b.span(brass,[x,y+1.63,2.687],[x,y+1.808,2.779],.03);
    b.box(ink,[x,y+1.769,2.754],.063,.186,.065);
  }
  b.box(brass,[6.45,y+1.632,2.687],.544,.081,.08);
  b.box(brass,[6.45,y+1.408,2.687],.089,.432,.089);
  b.box(ink,[6.45,y+1.18,2.49],.572,.029,.29);
  for(let j=0;j<9;j++)b.box(linen,[6.224+j*.056,y+1.197,2.49],.023,.009,.246);
}

function screens(h:House,b:Builder) {
  for(let i=0;i<33;i++){
    const x=15.097+i*.168;
    b.box(i%4 ? walnut:oak,[x,y+1.914,4.924],.147,3.674,.143);
  }
  for(let i=0;i<3;i++){
    const x=16.14+1.61*i;
    b.box(ink,[x,y+2.344,4.787],1.521,1.993,.108);
    b.box("#e7d9bc",[x,y+2.344,4.727],1.417,1.891,.023);
    const palette=[teal,"#ac4a2b","#c69547"];
    b.add(new T.CircleGeometry(.407,32),palette[i],[x,y+2.624,4.699]);
    b.add(new T.TorusGeometry(.517,.014,5,32),brass,[x,y+2.624,4.667]);
    for(let j=0;j<6;j++) {
      b.add(new T.TorusGeometry(.498-.064*j,.027,5,27,Math.PI),palette[(i+1)%3],[x,y+1.591,4.688]);
    }
    h.glow.box("#ffdf9b",[x,y+3.444,4.659],1.474,.022,.066);
  }
}

export function salon(h:House) {
  const b=model();
  drinks(h,b);
  h.decor(b,"Sky lounge / cocktail counter");
  screens(h,b);
  const aquarium=reef(h,b);
  for(const s of [-1,1]) {
    const z=2.67*s;
    b.box(s>0 ? "#9d6342":"#2f434e",[17.8,y+.023,z],5.745,.046,3.893);
    for(let i=0;i<3;i++) {
      const t=.86+.079*i;
      b.box(linen,[17.8,y+.05,s*t],5.61,.012,.021);
      for(const d of [-1,1]) b.box(linen,[17.8+d*(2.793-.079*i),y+.049,z],.022,.012,3.637-.158*i);
    }
    sofa(h,b,17.8,y+.053,3.717*s,4,-s,s>0 ? teal:"#ca8756",s>0 ? "#98a58b":"#8f5431",
      ["#944930",white,s>0 ? "#c49e6e":teal]);
    readingLamp(h,b,14.936,s*4.1,y);
    h.pot(21.31,s*2.74,.381,y);
    h.pot(27.85,s*9.59,.48,y);
    for(const [x,v] of [[17.8,s*1.971],[25.27,s*7.882]]) {
      const t=x>20 ? y:y+.052;
      for(const d of [-1,1]) {
        turn(b,walnut,[x+.831*d,t,v],[[.278,0],[.21,.046],[.171,.336],[.254,.406]]);
        ring(b,brass,[x+.831*d,t+.115,v],.208,.018);
      }
      soft(b,x>20 ? oak:white,[x,t+.429,v],2.51,.099,1.017,.049);
      h.solid(x,v,2.51,1.017,t+.479,y);
      volumes(b,x+.667*s,t+.484,v);
      flowers(b,x-.766*s,t+.484,v,.128,s>0 ? ink:teal);
      if(x<20)h.decor(b,s>0 ? "Sky lounge / south":"Sky lounge / north");
    }
    h.decor(b,"Sky lounge / terrace table");
  }
  for(let i=0;i<3;i++) {
    const r=1.36-i*.301;
    h.glow.add(new T.TorusGeometry(r,.036,5,48).rotateX(Math.PI/2+.15*i),"#ffda88",[17,y+3.375-.412*i,0]);
    for(const s of [-1,1]) b.span(brass,[17+r*s,y+3.375-.412*i,0],[17+r*s,y+3.8,0],.014);
  }
  h.lighting.light(17,0,4.3,y);
  h.decor(b,"Sky lounge / salon");
  return aquarium;
}
