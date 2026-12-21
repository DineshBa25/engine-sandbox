import * as T from "three";
import {ring,soft,turn,type Builder} from "../../highlands/interiors/decor";
import {charcoal,gold,ivory} from "../kit";

const copper="#c5744c",enamel="#325656",silver="#c4bfb7";
export function espresso(b:Builder,lit:Builder,x:number,z:number,tone:string) {
  const y=1.277;
  soft(b,charcoal,[x,y+.063,z],.558,.124,.98,.044);
  soft(b,silver,[x-.177,y+.327,z],.166,.569,.967,.045);
  for(let i=-4;i<=4;i++)b.box(silver,[x+.075,y+.135,z+i*.091],.388,.016,.022);
  soft(b,tone,[x,y+.514,z],.538,.264,1.021,.062);
  b.box(gold,[x+.269,y+.458,z],.018,.048,.988);
  for(const d of [-.439,.439]){
    b.box(copper,[x+.17,y+.246,z+d],.051,.283,.043);
    b.span(silver,[x+.17,y+.115,z+d],[x+.286,y+.046,z+d],.033);
    b.add(new T.CylinderGeometry(.042,.053,.116,10).rotateZ(1.57),charcoal,[x+.281,y+.518,z+d]);
  }
  for(const d of [-.203,.203]){
    turn(b,silver,[x+.086,y+.311,z+d],[[.026,0],[.09,.022],[.093,.079]],12);
    b.span(charcoal,[x+.136,y+.347,z+d],[x+.35,y+.352,z+d+.05],.043);
    for(let i=-1;i<=1;i++)lit.box(i ? ivory:"#83e2b4",[x+.271,y+.526,z+d+i*.079],.012,.041,.045);
    cup(b,x+.092,y+.154,z+d);
  }
  for(let j=-2;j<=2;j++)turn(b,ivory,[x+.025,y+.645,z+j*.17],
    [[.071,0],[.051,.084],[.041,.092],[0,.092]],12);
  b.box(gold,[x+.211,y+.701,z],.013,.117,1.006);
  const v=z-.789;
  soft(b,enamel,[x,y+.19,v],.313,.381,.288,.039);
  turn(b,charcoal,[x,y+.38,v],[[.135,0],[.135,.05],[.082,.089],[.143,.132],[.136,.284],[0,.284]],16);
  ring(b,copper,[x,y+.476,v],.122,.015);
  b.box(silver,[x+.15,y+.253,v],.114,.055,.191);
}

export function cup(b:Builder,x:number,y:number,z:number) {
  turn(b,ivory,[x,y,z],[[.066,0],[.082,.091],[.078,.098],[.071,.094],[.071,.076]],14);
  b.add(new T.CylinderGeometry(.073,.068,.011,16),"#864725",[x,y+.079,z]);
  b.add(new T.TorusGeometry(.038,.009,5,11).rotateY(1.571),ivory,[x,y+.053,z+.09]);
  ring(b,"#efc694",[x,y+.086,z],.04,.005);
}

function pastry(b:Builder,x:number,y:number,z:number,i:number) {
  const cake=["#683321","#d79440","#c3535e","#e1ac52","#885238"][i%5];
  turn(b,cake,[x,y,z],[[.072,0],[.085,.041],[.086,.061],[0,.061]],10);
  ring(b,i%3 ? ivory:"#e28954",[x,y+.062,z],.052,.017);
  for(let j=0;j<3;j++)b.add(new T.IcosahedronGeometry(.022),i%3 ? "#8d2537":"#402320",
    [x+.021*Math.cos(2*j),y+.084,z+.021*Math.sin(2*j)]);
}

export function patisserie(b:Builder,lit:Builder,x:number,z:number) {
  for(const d of [-.596,.596]){
    for(const s of [-1,1])b.box(gold,[x+s*.234,1.647,z+d],.029,.74,.027);
    b.box(gold,[x,1.995,z+d],.501,.04,.036);
  }
  b.box(enamel,[x-.244,1.639,z],.02,.719,1.192);
  for(let i=0;i<=3;i++){
    const y=1.303+i*.232;
    b.box(charcoal,[x,y,z],.508,.029,1.231);
    b.box(gold,[x+.248,y,z],.023,.036,1.222);
    if(i>0)lit.box("#ffce95",[x+.201,y-.02,z],.022,.012,1.166);
    if(i===3)break;
    for(let j=-2;j<=2;j++) {
      const v=z+j*.223;
      b.add(new T.CylinderGeometry(.098,.083,.017,12),ivory,[x+.092,y+.026,v]);
      pastry(b,x+.092,y+.033,v,j+2+3*i);
    }
  }
}

export function pantry(b:Builder,lit:Builder,x:number,z:number,wood:string) {
  for(const s of [-1,1]){
    const d=z+1.644*s;
    b.box(wood,[x,1.976,d],.396,3.619,1.588);
    b.box("#302a26",[x+.201,2.227,d],.021,2.211,1.492);
    for(const a of [-1,1])b.box(gold,[x+.247,2.16,d+a*.776],.088,2.879,.036);
    for(let i=0;i<5;i++){
      const y=1.275+.503*i;
      b.box(wood,[x+.342,y,d],.307,.066,1.52);
      b.box(gold,[x+.499,y,d],.018,.039,1.527);
      lit.box(ivory,[x+.463,y-.04,d],.02,.02,1.491);
      if(i===4)break;
      for(let j=-2;j<=2;j++){
        const v=d+j*.279;
        const color=[enamel,ivory,"#97442e","#929974",charcoal][(2+j+i*2)%5];
        if(i%2){
          const h=.191+.071*Math.sin(j*4);
          turn(b,color,[x+.371,y+.038,v],[[.076,0],[.077,h],[.029,h+.038],[.029,h+.12],[0,h+.12]],9);
          b.box(gold,[x+.448,y+.128,v],.017,.091,.089);
        }else{
          b.add(new T.CylinderGeometry(.101,.104,.253,10),color,[x+.361,y+.164,v]);
          b.add(new T.CylinderGeometry(.105,.106,.028,10),gold,[x+.361,y+.296,v]);
          b.box(i ? ivory:copper,[x+.46,y+.16,v],.017,.062,.104);
        }
      }
    }
  }
}
