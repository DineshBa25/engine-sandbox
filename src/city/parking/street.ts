import * as T from "three";
import {aurora,rialto,tidewater,ember,exchange,quay,regent,studio,type Garage} from "./sites";
import {charcoal,ivory,gold,cedar,type Kit} from "./kit";

function identity(g:Garage){
  if(g===aurora || g===quay)return {motif:"ribbons",metal:"#89cbc3",light:"#96ffeb",ground:"#112e39"};
  if(g===rialto || g===regent || g===exchange)return {motif:"theatre",metal:"#e7ac57",light:"#ffe08f",ground:"#321823"};
  if(g===tidewater || g===studio)return {motif:"harbor",metal:"#c0d8e6",light:"#c9eeff",ground:"#10243e"};
  return {motif:"terracotta",metal:gold,light:"#ffe1ab",ground:g===ember ? "#562c26":"#363425"};
}

// Street approaches run in both directions along v. Put the illuminated P
// perpendicular to the gate, well above the pedestrian path.
function blade({b,lit,sign,g}:Kit){
  const v=5.72,u=-5.35;
  b.box(charcoal,[-3.83,3.882,v],3.642,.11,.123);
  b.box(charcoal,[-3.83,5.146,v],3.642,.11,.123);
  b.box(g.accent,[u,3.836,v],2.71,2.803,.288);
  b.box(charcoal,[u,3.826,v],2.51,2.624,.341);
  b.box(charcoal,[-2.17,4.594,v],.42,1.52,.364);
  for(const s of [-1,1]){
    const a=s<0 ? Math.PI:0;
    sign(u,4.112,v+s*.177,1.868,1.745,a,"P","",g.accent);
    sign(u,2.962,v+s*.177,2.339,.521,a,"B1   -   B"+g.levels,"",g.accent);
    lit.box("#86ffd1",[u,2.638,v+s*.178],2.334,.048,.036);
  }
}

function driveway({b}:Kit){
  b.box("#4a5156",[-5,.001,0],10,.025,8);
  for(const d of [-1,1]){
    b.box(ivory,[-5,.021,d*3.68],10,.012,.092);
    b.box("#ffbf61",[-5,.021,d*.107],10,.012,.057);
    const v=d*1.735;
    // Enter on the right; leave on the opposite side of the divider.
    b.box(ivory,[-7,.024,v],1.156,.012,.12);
    for(const s of [-1,1])
      b.add(new T.BoxGeometry(.732,.009,.111).rotateY(s*d*.733),ivory,[-7+.352*d,.031,v+.216*s]);
    b.box("#363c40",[-9.801,.022,d*2.1],.295,.012,3.097);
    for(let j=0;j<25;j++)b.box("#939b9f",[-9.801,.031,d*(.62+.124*j)],.254,.013,.034);
  }
}

export function cityPortal(k:Kit) {
  const {b,lit,g}=k;
  const {metal,light,ground,motif}=identity(g);
  driveway(k);
  blade(k);
  b.box(ground,[-3.006,4.957,0],2.011,.925,10.123);
  b.box(metal,[-3.037,5.391,0],2.167,.059,10.322);
  for(const s of [-1,1]){
    const v=s*4.598;
    b.box(ground,[-3.536,2.186,v],.37,4.272,1.168);
    b.box(metal,[-3.719,.454,v],.095,.856,1.184);
    b.box(ground,[-3.753,.364,v],.127,.628,1.199);
    for(const d of [-1,1])lit.box(light,[-3.743,2.331,v+.508*d],.037,2.852,.034);
    if(motif==="ribbons"){
      for(let i=-4;i<=4;i++){
        const d=i*.101;
        const a=(j:number):[number,number,number]=>[-3.801,1.023+.229*j,v+.72*d+.108*Math.sin(.51*j+1.247*d)];
        for(let j=0;j<13;j++) (i%3 ? b:lit).span(i%3 ? metal:light,a(j),a(j+1),.036);
      }
    }else if(motif==="theatre"){
      for(let j=-2;j<=2;j++){
        const height=3.277-.306*Math.abs(j);
        b.box(j%2 ? g.accent:metal,[-3.796,.89+height/2,v+j*.18],.146,height,.113);
        for(let i=0;i<8;i++)
          lit.add(new T.IcosahedronGeometry(.049),light,[-3.88,1.045+i*.319,v+j*.18]);
      }
    }else if(motif==="harbor"){
      for(let i=0;i<3;i++){
        const y=1.46+i*.974;
        b.add(new T.TorusGeometry(.361,.043,6,24).rotateY(Math.PI/2),metal,[-3.772,y,v]);
        lit.add(new T.CircleGeometry(.315,20).rotateY(-Math.PI/2),light,[-3.761,y,v]);
        for(const d of [-1,1])b.box(ground,[-3.797,y+.076*d,v],.047,.055,.711);
      }
    }else{
      for(let i=-3;i<=3;i++)b.box(i%2 ? cedar:metal,[-3.797,2.424,v+.117*i],.134,3.037,.079);
      for(const y of [1.35,3.28]){
        b.box(ground,[-3.884,y,v],.103,.728,.499);
        lit.box(light,[-3.951,y,v],.049,.633,.283);
      }
    }
    for(let i=0;i<12;i++){
      const a=s*(.214+i*.418);
      if(motif==="ribbons"){
        const f=(n:number)=>.129*Math.cos(.87*n);
        for(const d of [-1,1])lit.span(light,[-4.107,4.956+f(i)+d*.092,a-.214*s],
           [-4.107,4.956+f(i+1)+d*.092,a+.214*s],.041);
      }else if(motif==="theatre"){
        for(let j=0;j<3;j++)lit.add(new T.IcosahedronGeometry(.066),light,[-4.052,4.674+j*.231,a]);
      }else if(motif==="harbor"){
        b.add(new T.BoxGeometry(.12,.603,.207).rotateX(-.58),metal,[-4.063,4.942,a]);
        lit.box(light,[-4.031,5.277,a],.032,.04,.4);
      }else{
        const height=.197+.256*(.5+.5*Math.cos(i*1.188));
        b.box(cedar,[-4.053,4.586+height*.5,a],.094,height,.209);
        lit.box(light,[-4.053,4.712+height,a],.074,.077,.209);
      }
    }
  }
}
