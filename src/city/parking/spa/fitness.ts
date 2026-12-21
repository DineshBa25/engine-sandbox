import * as T from "three";
import {soft,turn} from "../../highlands/interiors/decor";
import {gold,charcoal,ivory,cedar,type Kit} from "../kit";
import {model} from "../../harbor/model";
import {lightPanel,stations} from "./plan";

const mint="#7adfd2",gunmetal="#364347",metal="#96a0a0",rubber="#22262b";

function treadmill({b,lit,sign}:Kit,z:number,i:number){
  const x=10.368;
  soft(b,charcoal,[x,.113,z],2.375,.191,1.112,.079);
  soft(b,metal,[x+.914,.266,z],.461,.307,1.109,.112);
  b.box(rubber,[x-.199,.243,z],1.93,.113,.821);
  for(const s of [-1,1]){
    const v=z+s*.483;
    b.box(gunmetal,[x-.029,.248,v],2.286,.104,.167);
    b.box(metal,[x-.133,.313,v],1.993,.021,.072);
    b.span(gunmetal,[x+.89,.262,v],[x+.557,1.507,v],.104);
    b.span(metal,[x+.883,.278,v+s*.051],[x+.553,1.421,v+s*.051],.036);
    soft(b,rubber,[x+.298,1.226,v],.719,.089,.079,.037);
    b.box(mint,[x-.046,1.221,v],.026,.093,.086);
  }
  soft(b,rubber,[x+.581,1.476,z],.166,.626,1.081,.074);
  sign(x+.491,1.543,z,.839,.323,-Math.PI/2,"0"+(i+1)+"   /   RUN","ALDER    FITNESS",mint);
  for(let j=-3;j<=3;j++)lit.box(j ? mint:"#fc6e3a",[x+.491,1.284,z+j*.093],.021,.047,.054);
  b.box(gunmetal,[x+.741,1.61,z],.212,.133,.252);
}

function dumbbells({b,lit,sign}:Kit){
  for(const z of [-9,-4.48,.044,4.56,9.081]){
    b.box(cedar,[12.704,1.541,z],.319,3.089,4.392);
    b.box(gunmetal,[12.512,1.523,z],.096,2.821,4.207);
    lit.box(mint,[12.416,2.806,z],.053,.028,4.064);
    for(const d of [-1,1]){
      b.box(gunmetal,[12.334,.604,z+1.571*d],.826,1.208,.089);
      for(const y of [.427,1.083])b.box(metal,[12.303,y,z],.682,.084,3.121);
    }
    for(let i=-2;i<=2;i++)for(const y of [.57,1.19]){
      const radius=(y<1 ? .148:.118)-.008*i,v=z+.589*i;
      b.add(new T.CylinderGeometry(.026,.026,.594,8).rotateZ(Math.PI/2),metal,[12.311,y,v]);
      for(const s of [-1,1]){
        b.add(new T.CylinderGeometry(radius,radius,.162,8).rotateZ(Math.PI/2),rubber,[12.311+s*.207,y,v]);
        b.add(new T.CylinderGeometry(radius*.492,radius*.492,.021,8).rotateZ(Math.PI/2),s<0 ? mint:gold,[12.311+s*.282,y,v]);
      }
    }
    sign(12.432,2.23,z,2.649,.649,-Math.PI/2,"08   /   GLASSHOUSE","STRENGTH   +   CONDITIONING");
  }
}

export function fitness(k:Kit){
  const {b,lit,sign,root}=k;
  b.box(charcoal,[12.931,2.103,0],.173,4.206,24);
  b.box("#455654",[10.291,.023,0],5.02,.046,23.956);
  for(let i=-11;i<=11;i++)b.box("#303a3c",[10.297,.049,i],5.07,.007,.018);
  for(let i=0;i<16;i++){
    const z=-11.254+i*1.5;
    b.box(gunmetal,[10.333,3.618,z],5.022,.107,.302);
    lit.box(ivory,[10.317,3.554,z],4.103,.033,.125);
  }
  for(const s of [-1,1]){
    b.box(charcoal,[10.391,.657,s*11.355],4.942,1.303,1.059);
    b.box(cedar,[10.391,1.326,s*11.355],4.976,.108,1.082);
    for(let i=-2;i<=2;i++){
      b.box(gunmetal,[10.432+i*.941,.661,10.819*s],.911,1.21,.08);
      b.box(gold,[10.389+i*.941,1.052,10.769*s],.246,.032,.078);
      turn(b,mint,[10.388+i*.31,1.382,11.243*s],[[.084,0],[.081,.262],[.056,.299],[.056,.371],[0,.371]]);
    }
    sign(10.33,2.389,s*11.815,3.356,.851,s>0 ? Math.PI:0,"THE   CIRCUIT","B2    /    ALDER HEIGHTS");
  }
  dumbbells(k);
  const slats=model();
  const {z}=lightPanel;
  b.box(gunmetal,[7.803,1.303,z],.165,.959,.834);
  sign(7.893,1.569,z,.769,.237,Math.PI/2,"BELTS");
  lit.box(mint,[7.914,1.213,z],.049,.127,.317);
  for(const [i,v] of stations.entries()){
    treadmill(k,v,i);
    for(let j=0;j<19;j++)slats.box(j===4 ? mint:"#485453",[9.277+.093*j,.304,v],.021,.008,.749);
  }
  for(const s of [-1,1]){
    const v=7.7+s*.722;
    soft(b,gunmetal,[10.462,.11,v],1.077,.126,.178,.055);
    b.box(metal,[10.462,.316,v],.108,.452,.123);
  }
  soft(b,rubber,[10.462,.544,7.7],.571,.171,2.204,.078);
  for(let j=-2;j<=2;j++)b.box(mint,[10.468,.643,7.402+j*.04],.569,.011,.016);
  const tracks=new T.Mesh(slats.finish(),new T.MeshStandardMaterial({vertexColors:true}));
  tracks.name="Fitness / belt markings";
  root.add(tracks);
  return tracks;
}
