import * as T from "three";
import {model} from "../harbor/model";
import {seeded,type Point} from "../plan";
import {ink,slate,white,oak,walnut,linen,type House} from "./houseKit";
import {fountain} from "./watercourt/fountain";
import {lodge} from "./route";
import {stair} from "./landing/plan";

const entrance=-19,opening=4.8;
function gates(h:House) {
  const {outside:b,inside:m,glow,solid}=h;
  const wings=[-1,1].map(s=>{
    const panel=model();
    for(let i=0;i<26;i++)
      panel.box(i%5 ? walnut:oak,[0,1.32,s*(i+.5)*opening/26],.108,2.37,.144);
    for(const a of [.19,1.25,2.52]) panel.box(ink,[0,a,s*opening/2],.17,.11,opening);
    for(const v of [.056,opening-.056]) panel.box(ink,[0,1.34,s*v],.169,2.43,.11);
    const wing=h.movable(h.root,panel,"Sliding entry / "+s);
    wing.position.x=entrance;
    for(const d of [5.24,15.7,26.1]) {
      b.box(linen,[entrance-.54,1.58,d*s],.83,3.16,.86);
      b.box(ink,[entrance-.54,3.176,d*s],.94,.1,.96);
      b.box(slate,[entrance-1.01,1.62,d*s],.17,.84,.336);
      glow.box("#ffcd82",[entrance-1.12,1.62,d*s],.06,.58,.184);
      solid(entrance-.54,d*s,.865,.88,3.25);
    }
    b.box(slate,[entrance-.5,1.09,s*15.6],.394,2.18,20.82);
    solid(entrance-.5,s*15.6,.41,20.82,2.19);
    for(let i=0;i<63;i++) m.box(oak,[entrance-.72,1.14,s*(5.6+i*.328)],.108,1.98,.168);
    // Side walls return towards the pool and finish at a low glass balustrade.
    b.box("#c3b795",[10.4,1.032,s*26],60,2.064,.41);
    b.box(white,[10.4,2.106,s*26],60,.112,.49);
    solid(10.4,s*26,60,.44,2.18);
    const panels=s>0 ? [[14.47,26.03]] :
      [[-26.03,stair.z-stair.half],[stair.z+stair.half,-14.47]];
    for(const [a,c] of panels) {
      const z=(a+c)/2;
      h.glass.box("#83bfbd",[40.3,.564,z],.06,1.13,c-a);
      b.box(ink,[40.3,1.128,z],.058,.053,c-a);
      solid(40.3,z,.07,c-a,1.18);
    }
    return {s,wing};
  });
  // Distance-driven travel works for both directions, even after a map jump.
  let gap=0;
  function update(p:Point) {
    const d=Math.hypot(p.x-lodge.x-entrance,p.z-lodge.z);
    gap=opening*(1-T.MathUtils.smoothstep(d,6.4,15.5));
    for(const {wing,s} of wings) wing.position.z=s*gap;
  }
  function blocked(x:number,z:number,altitude:number,r:number) {
    const v=Math.abs(z-lodge.z);
    return Math.abs(x-lodge.x-entrance)<.085+r && v<opening+gap+r && v+r>gap && altitude<h.root.position.y+2.56;
  }
  return {update,blocked};
}

export function garden(h:House) {
  const gate=gates(h);
  const {inside:b,outside:m,glow,solid}=h;
  const rand=seeded(1908);
  const blooms=model();
  function maple(x:number,z:number,scale:number,red=false) {
    const leaf=red ? ["#8f3333","#b7422b","#e37b39","#b85632"]:["#25553e","#447746","#6f953f","#a0af52"];
    m.add(new T.CylinderGeometry(.086,.196,2.86,8).scale(scale,scale,scale),walnut,[x,1.43*scale,z]);
    for(let i=0;i<9;i++) {
      const a=2.399*i,r=(.81+rand()*.86)*scale,dx=r*Math.sin(a),dz=r*Math.cos(a);
      const y=(2.63+i*.169)*scale;
      b.span(walnut,[x,1.29*scale,z],[x+dx,y,z+dz],.113*scale);
      m.add(new T.DodecahedronGeometry(1).scale(1.33*scale,.74*scale,1.47*scale),leaf[i%4],[x+dx,y,z+dz]);
    }
    solid(x,z,.39*scale,.39*scale,4*scale);
  }
  function bed(x:number,z:number,l:number,w:number) {
    m.box("#b7a789",[x,.215,z],l,.43,w);
    m.box("#614336",[x,.439,z],l-.206,.054,w-.2);
    for(const d of [-1,1]){
      b.box(linen,[x,.444,z+d*(w-.096)/2],l+.024,.044,.12);
      b.box(linen,[x+d*(l-.096)/2,.444,z],.12,.044,w-.218);
      for(let j=1;j<10;j++)b.box("#96856d",[x+l*(j/10-.5),.209,z+d*w/2],.018,.417,.012);
    }
    solid(x,z,l,w,.62);
    for(let j=0;j<l*w*2;j++) {
      const px=x+(rand()-.5)*(l-.49),pz=z+(rand()-.5)*(w-.47),r=.22+rand()*.212;
      blooms.add(new T.IcosahedronGeometry(r).scale(1,.9,1),["#3c6944","#667d36","#91a452"][j%3],[px,.539,pz]);
      if(j%4!==1) {
        const tint=["#f17e58","#eff0c4","#c993cb","#ab88cf"][Math.floor((px+pz+55)/2)%4];
        const bloom=.748+r;
        blooms.box("#48734b",[px,bloom-.226,pz],.022,.449,.022);
        for(let k=0;k<5;k++) {
          const a=k*2*Math.PI/5;
          blooms.add(new T.IcosahedronGeometry(.077).scale(1,.74,1),tint,
            [px+.082*Math.sin(a),bloom,pz+.082*Math.cos(a)]);
        }
        blooms.add(new T.IcosahedronGeometry(.058),"#ffce68",[px,bloom+.038,pz]);
      }
    }
  }
  for(const s of [-1,1]) {
    m.box("#77914e",[11,.006,20.45*s],58.1,.057,10.94);
    m.box("#77914e",[-9,.006,10.26*s],18,.057,9.7);
    for(let i=0;i<39;i++) b.box("#ded3bc",[-15.5+i*1.422,.047,s*17.78],1.313,.051,1.884);
    for(let i=0;i<9;i++){
      if(s<0 && i>0 && i<8)continue;
      b.box("#e1cfab",[-9,.05,s*(6.21+i*1.253)],1.73,.056,1.129);
    }
    for(const x of [-14,1,17.25,34.26]) maple(x,s*22.94,.86+rand()*.47,x===17.25 || x===-14);
    for(const x of s<0 ? [-6.48,9,25.9]:[-6.48,9]) bed(x,s*20.16,9.25,1.37);
    h.decor(blooms,"Garden / flower border");
    for(let j=0;j<7;j++) {
      const x=-15.9+j*8.6,v=s*16.47;
      b.box(ink,[x,.379,v],.148,.73,.148);
      glow.box("#ffdfa5",[x,.728,v],.166,.152,.166);
    }
    for(const x of [-15.9,-12.79]) {
      m.box("#314e38",[x,1.329,s*11.419],2.12,2.65,9.62);
      solid(x,s*11.42,2.12,9.62,2.72);
      for(let i=0;i<5;i++) m.add(new T.ConeGeometry(.77,4.65,8),"#326047",[x,3.458,s*(7.36+i*2.021)]);
    }
    for(const x of [2,18]) {
      b.box(walnut,[x,.56,s*23.68],4,.173,.8);
      b.box(oak,[x,.932,s*24.07],4,.73,.106);
      for(const d of [-1,1]) b.box(ink,[x+1.64*d,.271,s*23.68],.192,.55,.698);
      solid(x,s*23.68,4,.8,1.31);
    }
    // Timber privacy screens and stone returns at the entrance.
    m.box("#aa9b84",[-.23,2.485,14.28*s],.96,4.97,2.14);
    solid(-.23,14.28*s,.96,2.14,4.97);
    for(let i=0;i<13;i++) b.box(linen,[-.74,.21+i*.374,14.28*s],.08,.352,2.24);
    for(let i=0;i<7;i++) m.box(oak,[-.613,1.991,s*(4.21+.307*i)],1.16,3.98,.11);
    solid(-.613,s*5.131,1.16,1.96,3.98);
    for(let i=0;i<6;i++) glow.box("#ffdb95",[-.343,3.73,s*(1.77+i*.332)],.05,.044,.305);
    maple(s<0 ? -3.407:-4.7,s*16.2,.959,true);
  }
  const jets=fountain(h);
  return {...gate,animate:jets.animate,get spraying(){return jets.active;}};
}
