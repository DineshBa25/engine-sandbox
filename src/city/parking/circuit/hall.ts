import * as T from "three";
import {type Kit,ivory,gold} from "../kit";
import {circuit} from "../sites";
import {planter,ring,soft,turn,type Builder} from "../../highlands/interiors/decor";
import {seat,table} from "./plan";

const carbon="#141922",red="#bd241e",cream="#ffe9ba",walnut="#672d1a",honey="#ffca67",blue="#1469c2";
const front=-Math.PI/2;

export function paddock({b,lit,sign}:Kit){
  const {entry:x,centre:z,door}=circuit;
  b.box(carbon,[x-.107,3.636,z],.829,1.119,6.55);
  sign(x-.537,3.601,z,4.034,.953,front,"HILLCLIMB  CLUB","MINIATURE GRAND PRIX",red);
  for(const d of [-1,1]){
    b.box(carbon,[x-.181,1.547,z+d*(door+.534)],.541,3.154,1.176);
    lit.box(honey,[x-.481,1.551,z+d*door],.081,3.131,.057);
    for(let j=0;j<4;j++)for(let h=0;h<13;h++)
      b.box((h+j)%2 ? ivory:carbon,[x-.456,h*.218+.219,z+d*(door+.172+.218*j)],.051,.216,.216);
    for(const h of [3.19,4.028])lit.box("#ff583a",[x-.529,h,z+2.531*d],.044,.032,.919);
  }
  b.box(carbon,[x-.421,2.143,z+6.895],.268,1.226,4.842);
  sign(x-.572,2.143,z+6.895,4.714,1.134,front,"COLLECTION  /  08","HILLCLIMB     <     /     >     CELLAR",gold);
}

function trophy(b:Builder,x:number,y:number,z:number,s:number,c:string){
  b.box(carbon,[x,y+.099*s,z],.451*s,.188*s,.451*s);
  b.box(c,[x,y+.134*s,z],.461*s,.042*s,.46*s);
  turn(b,c,[x,y,z],[[.166,.192],[.173,.239],[.053,.275],[.038,.45],[.199,.516],[.257,.745],
    [.237,.952],[.263,1.01],[.245,1.023],[.211,.991],[.202,.816],[0,.712]].map(([r,h])=>[r*s,h*s]));
  ring(b,c,[x,y+.77*s,z],.262*s,.012*s);
  for(const d of [-1,1])
    b.add(new T.TorusGeometry(.126*s,.022*s,7,22).scale(1,1.31,1).rotateY(front),c,[x,y+.821*s,z+d*.281*s]);
}

function wheel(b:Builder,x:number,y:number,z:number,s:number){
  const p:[number,number,number]=[x,y+s,z];
  b.add(new T.CylinderGeometry(s,s,s*.63,36).rotateZ(front),"#27292b",p);
  b.add(new T.TorusGeometry(s*.823,s*.03,7,34).rotateY(front),"#dfc128",[x-s*.318,y+s,z]);
  for(const f of [-1,1]){
    b.add(new T.TorusGeometry(s*.584,s*.063,7,34).rotateY(front),gold,[x-s*.341*f,y+s,z]);
  }
  for(let i=0;i<10;i++){
    const a=Math.PI*i/5;
    b.span(gold,[x-s*.352,y+s,z],[x-s*.394,y+s+.544*s*Math.sin(a),z+.544*s*Math.cos(a)],.032);
  }
  b.add(new T.CylinderGeometry(.071,.071,.093,12).rotateZ(front),red,[x-s*.379,y+s,z]);
}

function cabinet(k:Kit,z:number,i:number){
  const {b,lit,sign}=k,x=12.021;
  b.box(carbon,[x+.274,2.023,z],.756,3.676,2.453);
  for(const d of [-1,1]){
    b.box(walnut,[x-.1,2.046,z+1.147*d],.809,3.714,.222);
    lit.box(honey,[x-.521,2.046,z+1.147*d],.021,3.533,.031);
  }
  const cups=["#fec06b","#c6dbe9","#ce8551"];
  for(let level=0;level<3;level++){
    const y=.863+level*.892;
    b.box(walnut,[x-.109,y-.055,z],.793,.112,2.267);
    b.box(gold,[x-.507,y-.052,z],.018,.049,2.195);
    lit.box(honey,[x-.318,y+.797,z],.098,.018,2.129);
    if(level===1 && i%2===1){
      for(const d of [-1,1])wheel(b,x-.168,y,z+.489*d,.386);
      continue;
    }
    if(level===2 && i%2===0){
      trophy(b,x-.109,y,z,.738,cups[i%3]);
      for(const d of [-1,1]){
        const u=x-.198,v=z+.718*d;
        b.box(gold,[u,y+.352,v],.063,.675,.434);
        b.box(walnut,[u-.038,y+.352,v],.022,.624,.38);
        b.add(new T.CylinderGeometry(.144,.144,.038,32).rotateZ(front),cups[i%3],[u-.062,y+.467,v]);
        sign(u-.09,y+.226,v,.319,.107,front,"ALDER GP","",gold);
      }
      continue;
    }
    for(let j=-1;j<=1;j++){
      const u=x-.161,v=z+.682*j;
      if(!level){
        soft(b,[blue,ivory,red,"#13804d","#cf7a14"][j+1+i%3],[u,y+.241,v],.49,.449,.474,.181);
        soft(b,carbon,[u-.111,y+.275,v],.319,.163,.493,.08);
        soft(b,gold,[u-.118,y+.213,v],.321,.019,.478,.007);
        b.box(ivory,[u,y+.459,v],.204,.02,.057);
      }else trophy(b,u,y,v,j===0 ? .723:.59,cups[(level+j+i)%3]);
    }
  }
  sign(x-.521,.496,z,1.708,.406,front,["MONTE","SPIDER","ALDER CUP","RIDGE","COAST"][i],
    ["1967","1974","1998","2011","2026"][i],gold);
}

function stripe(b:Builder,x:number,y:number,z:number,angle:number,color:string){
  b.add(new T.BoxGeometry(.135,2.058,.089).rotateZ(angle),color,[x,y,z]);
}

function trackWall(k:Kit,d:number){
  const {b,lit,sign}=k,z=d*5.308,x=6.21;
  b.box(walnut,[6.4,2.005,d*5.534],12.802,4.198,.134);
  for(let i=0;i<62;i++)b.box(i%3 ? "#8c452a":"#975232",[.16+.2*i,2,z+d*.061],.174,4.04,.156);
  b.box(carbon,[x,2.052,z],6.828,2.62,.168);
  for(const h of [.821,3.297])lit.box(cream,[x,h,z-.094*d],6.719,.033,.042);
  for(const a of [-1,1]){
    const u=x+2.739*a;
    for(let j=-1;j<=1;j++)stripe(b,u+.184*j,2.074,z-.109*d,-.321*d,j===-1 ? red:j===0 ? gold:ivory);
    planter(b,x+4.398*a,4.274*d,.402,0);
  }
  const title=d===1 ? "HILLCLIMB  /  08":"GLASSHOUSE";
  sign(x,2.434,z-.112*d,4.273,1.042,d>0 ? Math.PI:0,title,"THE  ALDER  GRAND  PRIX",red);
  sign(x,1.39,z-.112*d,3.333,.771,d>0 ? Math.PI:0,d>0 ? "RED  VS  BLUE":"TWO  LAPS",
    d>0 ? "BRAKE IN THE AMBER ZONE":"BEAT THE CLOCK",gold);
  soft(b,carbon,[x,.249,d*4.896],5.992,.411,.871,.065);
  for(let i=-3;i<=3;i++){
    soft(b,"#883124",[x+i*.82,.497,d*4.849],.818,.163,.783,.069);
    soft(b,"#77221c",[x+i*.82,.777,d*5.143],.818,.527,.144,.061);
  }
}

export function trophyHall(k:Kit) {
  const {b,lit,sign}=k;
  b.box("#202631",[6.4,-.095,0],12.849,.197,11.126);
  b.box(carbon,[6.4,4.191,0],12.804,.251,11.124);
  b.box(walnut,[12.705,2,0],.188,4.151,11.12);
  b.box(carbon,[.241,3.631,0],.412,1.054,10.967);
  sign(.456,3.592,0,3.133,.762,Math.PI/2,"MOTOR GALLERY","EXIT   /   LIFT",gold);
  for(const d of [-1,1]){
    b.box(carbon,[.251,1.609,d*3.647],.402,3.298,3.57);
    for(let i=0;i<12;i++)b.box(walnut,[.503,1.604,d*(2.039+.296*i)],.109,3.245,.231);
    trackWall(k,d);
    for(const z of [1.811,2.307,3.82,4.697]){
      b.box(gold,[6.34,4.006,z*d],12.676,.073,.103);
      lit.box(cream,[6.34,3.949,z*d],12.676,.05,.072);
    }
    for(let j=0;j<16;j++){
      const x=.689+j*.737;
      b.box(walnut,[x,3.996,d*3.431],.402,.146,2.287);
      b.box(gold,[x,.015,d*3.383],.499,.018,.077);
    }
    for(const z of [2.413,2.507,3.631])b.box(gold,[6.338,.011,d*z],12.546,.014,.032);
  }
  for(let i=0;i<5;i++)cabinet(k,(i-2)*2.291,i);
  const x=table.x;
  b.box("#662424",[x-.332,.014,0],5.569,.023,4.682);
  for(const d of [-1,1]){
    for(const w of [2.1,2.191])b.box(gold,[x-.333,.029,d*w],5.127,.008,.022);
    b.box(gold,[x-.333+d*2.547,.029,0],.021,.008,4.382);
  }
  for(let j=0;j<32;j++)for(let i=0;i<2;i++)
    b.box((i+j)%2 ? carbon:ivory,[x+2.027+i*.13,.032,(j-15.5)*.13],.129,.011,.129);
  turn(b,carbon,[seat,.023,0],[[.441,0],[.439,.105],[.101,.141],[.091,.361],[.326,.382]]);
  soft(b,carbon,[seat,.504,0],.931,.236,.838,.098);
  soft(b,red,[seat-.348,.896,0],.218,.828,.836,.099,0,0,.127);
  soft(b,carbon,[seat-.392,1.334,0],.184,.287,.539,.081,0,0,.118);
  for(const d of [-1,1]){
    soft(b,red,[seat-.041,.686,d*.381],.721,.241,.154,.074);
    soft(b,ivory,[seat-.238,1.024,d*.174],.041,.389,.092,.016,0,0,.126);
  }
  for(const d of [-1,1]){
    for(const u of [3.037,9.227]){
      b.box(carbon,[u,3.908,d*1.271],.39,.308,1.897);
      lit.box(cream,[u,3.738,d*1.271],.347,.035,1.767);
    }
  }
}
