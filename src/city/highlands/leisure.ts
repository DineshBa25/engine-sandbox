import * as T from "three";
import {whirlpool} from "./watercourt/whirlpool";
import {waterMaterial} from "./lake";
import {cabana,chaise} from "./cabana";
import {ink,slate,white,walnut,oak,linen,type House} from "./houseKit";
import {hearth} from "./interiors/hearth";
import {pool,ladder} from "./swim";
import type {Point} from "../plan";
import {lodge} from "./route";

function hearthDecor({inside:b}:House) {
  // A relief of the ridge, mounted in a deep walnut frame over the sofa.
  b.box(walnut,[18.8,2.36,-4.928],6.36,2.176,.135);
  b.box("#edc589",[18.8,2.36,-4.845],6.18,2.023,.035);
  b.add(new T.CircleGeometry(.42,36),"#c6562c",[20.26,2.76,-4.813]);
  for(let i=0;i<3;i++) {
    const ridge=(x:number)=>2.38-i*.276+.201*Math.sin(3.44*x+i)+.124*Math.sin(7*x+i*5);
    const z=-4.8+i*.014;
    for(let j=0;j<36;j++) {
      const x=15.72+j*.171,w=x+.171;
      b.faces(["#b66440","#41686a","#203e44"][i],[
        [x,1.368,z],[w,1.368,z],[x,ridge(x),z],[w,1.368,z],[w,ridge(w),z],[x,ridge(x),z]]);
    }
  }
}

function parasol({inside:b,solid}:House,z:number) {
  const x=30.55;
  b.add(new T.CylinderGeometry(.063,.061,2.872,10),oak,[x,1.5,z]);
  b.add(new T.CylinderGeometry(.399,.417,.098,16),white,[x,.601,z]);
  b.add(new T.CylinderGeometry(.222,.305,.506,16),walnut,[x,.312,z]);
  b.add(new T.CylinderGeometry(.055,.068,.206,12),"#efa54b",[x+.24,.753,z]);
  solid(x,z,.762,.762,2.94);
  const edge=(i:number):[number,number,number]=>[x+1.73*Math.cos(i*Math.PI/6),2.34,z+1.73*Math.sin(i*Math.PI/6)];
  for(let j=0;j<12;j++) {
    const a=edge(j),c=edge(j+1),color=j%2 ? "#24736f":white;
    b.faces(color,[[x,2.92,z],a,c,a,[a[0],2.199,a[2]],c,c,[a[0],2.199,a[2]],[c[0],2.199,c[2]]]);
    b.span(walnut,[x,2.876,z],a,.034);
  }
}

export function* buildAmenities(h:House) {
  const {inside:b,action}=h;

  hearthDecor(h);
  const fireplace=hearth(h);
  yield;

  // Spa deck, infinity pool and a slatted pergola.
  const deck=h.outside;
  const terrace=cabana(h);
  yield;
  deck.box(oak,[30,.013,0],12,.108,30);
  for(let j=0;j<51;j++) b.box(walnut,[24.09+.233*j,.072,0],.012,.006,30);
  for(const x of [25,31]) for(const z of [6,14]) {
    deck.box(ink,[x,1.79,z],.179,3.58,.179);
    h.solid(x,z,.18,.18,3.58);
  }
  for(let j=0;j<19;j++) deck.box(walnut,[28,3.56,5.6+.488*j],7.497,.26,.14);
  deck.box(linen,[39,.285,0],9,.53,29);
  h.solid(39,0,9,29,.59);
  const water=new T.Mesh(new T.PlaneGeometry(pool.length,pool.width).rotateX(-Math.PI/2),waterMaterial(h));
  water.name="Infinity edge / rippling water";
  water.position.set(pool.x,pool.surface,pool.z);
  h.root.add(water);
  deck.box("#277f8e",[43.478,.295,0],.076,.536,28.44);
  for(let j=0;j<24;j++) b.box("#eee4cc",[34.584,.57,-13.8+j*1.2],.413,.066,1.173);
  for(const s of [-1,1]) {
    deck.box(white,[39,.58,14.33*s],9.04,.092,.36);
    for(const z of [1.6,4.5,7.4,10.3,13.2]) b.box("#b9e2dc",[34.877,.568,z*s],.129,.02,.356);
  }
  for(const z of [ladder.z-.34,ladder.z+.34]) {
    b.add(new T.TorusGeometry(.389,.038,7,18,Math.PI),slate,[34.685,.89,z]);
    for(const x of [34.296,35.074]) {
      b.add(new T.CylinderGeometry(.039,.039,.816,12),slate,[x,.489,z]);
      if(x<34.5)b.add(new T.CylinderGeometry(.112,.142,.072,12),slate,[x,.095,z]);
    }
  }
  b.box(slate,[35.074,.641,ladder.z],.108,.062,.682);
  for(let i=-5;i<=5;i++)b.box(ink,[35.076,.675,ladder.z+i*.048],.096,.014,.023);
  for(let j=0;j<3;j++){
    deck.box(linen,[34.279-j*.294,.307-.072*j,ladder.z],.375,.52-.144*j,1.331);
    b.box(slate,[34.119-j*.294,.566-.144*j,ladder.z],.057,.023,1.329);
  }
  for(let i=0;i<5;i++) {
    const z=-12.8+i*2.37;
    chaise(h,z);
    if(i===0 || i===2) parasol(h,z+1.185);
    h.pot(33.24,z+.677,.326);
    yield;
  }
  const spa=whirlpool(h);
  action(33.35,0,1.813,"Infinity pool","Pool lights on","Pool lights off",on=>{
    water.material.uniforms.lit.value=on ? 1:0;
    return on ? "Underwater lighting on.":"Pool lighting off.";
  });
  const swimmer=water.material.uniforms.swimmer.value as T.Vector4;
  let last=0;
  function update(time:number,p:Point & {height?:number}){
    terrace.update(time);
    water.material.uniforms.time.value=time;
    const x=p.x-lodge.x-pool.x,z=p.z-lodge.z-pool.z;
    const dt=time-last;last=time;
    const inside=Math.abs(x)<pool.length/2 && Math.abs(z)<pool.width/2 &&
      Math.abs((p.height??h.root.position.y)-h.root.position.y)<.24;
    if(inside && dt>0 && dt<.25 && swimmer.x<10){
      const damp=T.MathUtils.damp;
      swimmer.z=damp(swimmer.z,T.MathUtils.clamp((x-swimmer.x)/dt,-3,3),6,dt);
      swimmer.w=damp(swimmer.w,T.MathUtils.clamp((z-swimmer.y)/dt,-3,3),6,dt);
    } else if(!inside || dt!==0) swimmer.z=swimmer.w=0;
    swimmer.x=inside ? x:100;
    swimmer.y=z;
    fireplace(time);
    spa.update(time);
  }
  return {update,seating:(p:Point & {height?:number})=>spa.seating(p)??terrace.seating(p),
    get bubbling(){return spa.active;},get sizzling(){return terrace.hot;}};
}
