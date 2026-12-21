import * as T from "three";
import {model} from "../../harbor/model";
import {brass,ink,linen,oak,slate,teal,walnut,white,type House} from "../houseKit";
import {flowers,ring,rug,soft,turn,volumes,type Builder} from "./decor";
import {wardrobe} from "./wardrobe";
import {bathing} from "./bath";
import {shades} from "./shades";

function bedding(b:Builder,h:House) {
  const z=-11;
  rug(h,16.67,z,4.76,5.77,.079,"#385457","#92693f");
  soft(b,walnut,[16.18,.284,z],3.58,.379,3.55,.099);
  soft(h.cloth,white,[16.18,.611,z],3.52,.396,3.462,.144);
  h.solid(16.18,z,3.58,3.55,.997);
  b.box(ink,[14.25,1.921,z],.185,3.828,6.186);
  h.solid(14.25,z,.185,6.186,3.84);
  for(let j=-27;j<=27;j++) b.box(j%2 ? oak:walnut,[14.389,1.926,z+j*.111],.086,3.791,.078);
  for(let i=-4;i<=4;i++) soft(h.cloth,"#36615e",[14.524,1.219,z+i*.437],.284,1.893,.434,.101);
  h.glow.box("#ffda92",[14.421,2.174,z],.047,.047,3.889);
  for(let i=-3;i<=3;i++) {
    const v=z+i*.385,dy=.26*Math.cos(i*1.047);
    b.add(new T.TorusGeometry(.284,.016,6,26).rotateY(Math.PI/2),brass,[14.47,2.906+dy,v]);
    b.add(new T.CircleGeometry(.193,24).rotateY(Math.PI/2),i%2 ? "#bd7047":"#d0a968",[14.48,2.906+dy,v]);
  }
  for(const s of [-1,1]) {
    soft(h.cloth,linen,[14.935,1.175,z+s*.847],.427,.931,1.624,.21,0,0,.243);
    soft(h.cloth,white,[15.237,1.079,z+s*.79],.374,.763,1.521,.184,0,0,.346);
    soft(h.cloth,"#b25d3b",[15.527,1.113,z+s*1.084],.281,.586,.636,.129,.109*s,0,.21);
    soft(h.cloth,teal,[15.56,1.096,z+s*.654],.313,.546,.541,.149,-.194*s,0,.17);
  }
  soft(h.cloth,linen,[15.762,1.06,z],.353,.379,1.095,.16,0,0,.244);
  // The quilt rolls over the two sides and the foot. Its edge and the
  // woven throw follow the same drape instead of intersecting the mattress.
  for(const throwLayer of [false,true]) {
    const sheet=new T.PlaneGeometry(1,1,56,76);
    const attr=sheet.getAttribute("position");
    for(let i=0;i<attr.count;i++) {
      const a=attr.getX(i)+.5,v=attr.getY(i)*4.51;
      const u=throwLayer ? 1.262+a*.739:a*2.675;
      const fold=(t:number)=>Math.max(0,t);
      const dx=fold(u-2.056),dz=fold(Math.abs(v)-1.67);
      const seam=.013*Math.cos(v*17.3)+.011*Math.sin(u*15+v*2.6)+.011*Math.sin(31*v+6*u);
      const h=.902+seam-.88*Math.hypot(dx,dz)+.054*Math.sin(u*1.12);
      attr.setXYZ(i,15.811+u-dx*.718,h+(throwLayer ? .055+.011*Math.sin(71*u):0),
        z+v-Math.sign(v)*(.748*dz-(throwLayer ? .031:0)));
    }
    sheet.computeVertexNormals();
    h.cloth.add(sheet,throwLayer ? "#aa5940":"#d0c4ae",[0,0,0]);
  }
  soft(h.cloth,teal,[15.889,.936,z],.482,.15,3.793,.074);
  for(let i=0;i<6;i++) b.box(brass,[15.77+i*.04,1.014,z],.014,.006,3.607);
  for(const s of [-1,1]) {
    const v=z+s*2.475;
    soft(b,walnut,[14.985,.431,v],.874,.632,.908,.06);
    soft(b,linen,[14.985,.767,v],.923,.074,.944,.034);
    h.solid(14.985,v,.923,.944,.8);
    for(const y of [.316,.586]) {
      b.box(oak,[15.428,y,v],.048,.237,.817);
      b.box(brass,[15.477,y,v],.051,.041,.181);
    }
    const u=14.82;
    b.box(brass,[u,2.899,v],.018,1.999,.018);
    h.glow.add(new T.SphereGeometry(.223,16,12).scale(1,1.39,1),"#fff0c5",[u,1.774,v]);
    for(let j=-1;j<=1;j++) ring(b,brass,[u,1.774+j*.119,v],j ? .21:.225,.012);
    h.lighting.light(u,v,2.36);
    if(s>0)flowers(b,15.075,.807,v,.111,"#6b8f86");
    else {
      volumes(b,15.062,.813,v);
      b.add(new T.CylinderGeometry(.127,.127,.051,18).rotateZ(-Math.PI/2),brass,[15.066,1.126,v]);
      b.add(new T.CircleGeometry(.106,22).rotateY(Math.PI/2),white,[15.093,1.126,v]);
      b.span(ink,[15.099,1.126,v],[15.099,1.191,v+.033],.008);
      b.span(ink,[15.099,1.126,v],[15.099,1.083,v+.021],.008);
    }
  }
}

function bath(b:Builder,h:House) {
  const x=22.279,z=-7.252;
  const bowl=new T.LatheGeometry([[0,0],[.41,0],[.542,.171],[.637,.66],[.642,.714],[.579,.714],
    [.491,.223],[.406,.114],[0,.114]].map(([r,y])=>new T.Vector2(r,y)),48);
  b.add(bowl.scale(1,1,1.859),white,[x,.073,z]);
  h.solid(x,z,1.277,2.388,.788);
  turn(b,brass,[x,.064,z-1.356],[[.112,0],[.113,.034],[.037,.072],[.037,1.028],[0,1.029]]);
  b.box(brass,[x,1.089,z-1.156],.063,.064,.494);
  b.box(brass,[x,1.029,z-.914],.067,.123,.067);
  soft(b,oak,[x,.816,z+.359],1.454,.047,.293,.019);
  for(let j=0;j<3;j++) {
    const u=x-.475+j*.146;
    b.add(new T.CylinderGeometry(.061,.061,.134,14),j===1 ? teal:white,[u,.91,z+.359]);
    h.glow.add(new T.SphereGeometry(.019,6,5).scale(1,2.6,1),"#ffdf8e",[u,1.02,z+.359]);
  }
  b.box(walnut,[17.616,.652,-5.621],4.161,.661,.832);
  b.box(white,[17.616,1.002,-5.621],4.195,.069,.871);
  h.solid(17.616,-5.621,4.195,.875,1.032);
  for(const s of [-1,1]) {
    const u=17.616+s*.937;
    for(const d of [-1,1]) {
      b.box(oak,[u+.462*d,.653,-6.073],.904,.608,.084);
      b.box(brass,[u+.462*d,.832,-6.126],.433,.026,.058);
    }
    turn(b,white,[u,1.038,-5.753],[[.16,0],[.266,.131],[.276,.181],[.245,.181],[.151,.04],[0,.039]],24);
    b.box(brass,[u,1.205,-5.422],.046,.35,.043);
    b.box(brass,[u,1.373,-5.551],.046,.044,.264);
    b.add(new T.CircleGeometry(.764,44).rotateY(Math.PI),"#839ea1",[u,2.203,-5.334]);
    h.glow.add(new T.TorusGeometry(.771,.024,6,44),"#ffe5ac",[u,2.203,-5.353]);
    h.lighting.light(u,-5.664,2.212);
    for(let i=0;i<3;i++)soft(h.cloth,i===1 ? linen:white,[u,.135+i*.076,-5.744],.772,.07,.473,.034);
  }
  flowers(b,17.616,1.04,-5.728,.112,teal);
  for(let i=0;i<6;i++) {
    const u=20.152+i*.113;
    b.box(oak,[u,1.974,-5.998],.048,3.811,1.56);
  }
  h.solid(20.429,-5.998,.631,1.56,3.89);
  h.pot(23.038,-9.681,.362);
}

export function suite(h:House) {
  const b=model();
  bedding(b,h);
  h.decor(b,"Suite / linens");
  const slide=wardrobe(h);
  const soak=bathing(h);
  bath(b,h);
  for(const x of [16,18,20,22]) for(const z of [-13.64,-8.618]) {
    b.add(new T.CylinderGeometry(.114,.114,.057,16),brass,[x,3.866,z]);
    h.glow.add(new T.CylinderGeometry(.09,.09,.016,16),"#fff3cd",[x,3.83,z]);
    h.lighting.light(x,z,1.66);
  }
  h.pot(22.919,-13.771,.479);
  h.decor(b,"Suite / vanity");
  soft(b,slate,[20.703,.23,-13.492],2.928,.286,1.087,.129);
  soft(h.cloth,"#c27c55",[20.703,.451,-13.492],3.051,.245,1.196,.12);
  soft(h.cloth,"#9d5e3d",[20.719,.804,-13.992],3.052,.799,.241,.115,-.131);
  for(const s of [-1,1]) soft(h.cloth,linen,[20.703+s*1.068,.86,-13.611],.591,.591,.218,.107,-.24,0,.21*s);
  h.solid(20.703,-13.552,3.045,1.208,1.205);
  h.decor(b,"Suite / chaise");
  const privacy=shades(h);
  return (time:number)=>{
    slide(time);
    soak(time);
    privacy(time);
  };
}
