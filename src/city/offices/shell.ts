import * as T from "three";
import type {Interior} from "../hotels/kit";
import {gold,ivory,charcoal} from "../parking/kit";
import {planter,ring,turn} from "../highlands/interiors/decor";
import {luminaire} from "../parking/salonArt";
import {depth,studios,upFace} from "./plan";

function express({b,lit,sign,solid,colors:{wood,dark,oak}}:Interior,style:number){
  b.box(wood,[0,4.119,upFace+.735],7.773,2.179,1.598);
  b.box(dark,[0,2.607,upFace+2.977],7.733,5.189,3.189);
  solid(0,upFace+2.977,7.748,3.189);
  sign(0,3.677,upFace-.108,3.45,.781,Math.PI,"LOBBY LIFT",studios[style].toUpperCase());
  for(const s of [-1,1]){
    b.box(wood,[s*2.831,1.587,upFace+.667],2.099,3.068,1.479);
    solid(s*2.831,upFace+.667,2.099,1.479);
    for(let i=0;i<13;i++){
      const x=s*(1.867+i*.16);
      b.box(i%6===0 ? gold:oak,[x,2.624,upFace-.112],.091,5.082,.106);
    }
    lit.box(ivory,[s*1.67,2.519,upFace-.062],.037,4.887,.084);
    planter(b,s*2.951,upFace-.946,.496,.067);
    solid(s*2.951,upFace-.946,.951,.956);
    b.box(gold,[s*3.88,2.591,26.612],.095,5.063,4.535);
  }
}

export function shell(k:Interior,style:number){
  const {b,glass,lit,colors:{dark,wood,oak,stone}}=k;
  b.box(wood,[0,-.011,14.5],32,.14,depth);
  b.box(stone,[0,5.151,14.5],32,.096,depth);
  for(let j=0;j<=38;j++)b.box("#69482f",[0,.061,.325+j*.749],31.7,.005,.009);
  // The whole street-facing facade is glazed, down to a low marble sill.
  for(const s of [-1,1]){
    const v=depth/2+(depth/2-.1)*s;
    b.box(dark,[0,.24,v],32,.447,.19);
    b.box(oak,[0,.477,v],32,.063,.245);
    b.box(dark,[0,4.933,v],32,.364,.215);
    glass.box("#9fc4cc",[0,2.58,v],32,4.3,.027);
    for(let i=-7;i<=7;i++)b.box(dark,[i*2.261,2.629,v],.109,5.07,.139);
    b.box(dark,[0,3.949,v],32,.092,.127);
    b.box(dark,[s*15.911,2.616,14.5],.176,5.122,depth);
    for(let j=0;j<31;j++){
      const z=.563+j*.931;
      b.box(oak,[s*15.771,2.63,z],.18,4.941,.177);
      if(j%3===0)lit.box(ivory,[s*15.658,2.655,z],.065,4.421,.066);
    }
    for(let i=0;i<4;i++){
      const x=s*(5.153+i*2.82);
      lit.box(ivory,[x,5.074,14.5],.101,.032,27.465);
      b.box(oak,[x+.109,5.034,14.5],.103,.097,27.484);
    }
    for(const z of [4.993,10.066,18.917,24.236]){
      const x=s*4.776;
      turn(b,stone,[x,.066,z],[[.44,0],[.437,.331],[.328,.442],[.326,4.729],[.481,4.962],[.481,5.079]],24);
      for(const y of [.316,.47,4.762])ring(b,gold,[x,y,z],y===.316 ? .434:.342,.036);
      k.solid(x,z,.872,.872);
      b.box(wood,[x,4.964,z],1,.174,1);
      b.add(new T.CylinderGeometry(.483,.49,.051,24),charcoal,[x,.106,z]);
    }
    for(const z of [2.156,14.51,26.88]){
      const x=s*14.349;
      planter(b,x,z,.74,.072);
      k.solid(x,z,1.148,1.148);
    }
  }
  b.box("#ead6b3",[0,.067,14.5],7.377,.014,28.885);
  for(const d of [-1,1]){
    b.box(dark,[d*3.41,.077,14.5],.224,.012,28.88);
    b.box(gold,[d*3.241,.077,14.5],.041,.018,28.873);
  }
  luminaire(b,lit,style,0,14.5);
  for(const v of [5.9,21.1]){
    for(let i=-1;i<2;i++) {
      const y=4.346-i*.253;
      const geo=new T.TorusGeometry(.952+i*.198,.042,6,32).rotateX(Math.PI*.5+i*.21);
      lit.add(geo,ivory,[0,y,v]);
    }
    for(const d of [-1,1])b.box(gold,[d*.936,4.655,v],.025,.901,.025);
  }
  express(k,style);
}
