import * as T from "three";
import {soft,ring,turn,planter,flowers} from "../../highlands/interiors/decor";
import type {Kit} from "../kit";
import {barSeats,booths,jukebox} from "./plan";
import {brass,ebony,petrol,rose,sun,velvet} from "./architecture";

function players({b,lit,sign,board}:Kit){
  const {x,z}=jukebox;
  soft(b,ebony,[x,.681,z],1.239,1.3,.731,.103);
  b.add(new T.CylinderGeometry(.612,.612,.709,36).rotateX(Math.PI/2),petrol,[x,1.188,z]);
  for(const [i,c] of [brass,sun,rose,brass].entries()){
    const r=.584-i*.045;
    const m=i===0 || i===3 ? b:lit;
    m.add(new T.TorusGeometry(r,.024,6,24,Math.PI),c,[x,1.21,z+.372]);
    for(const d of [-1,1])m.box(c,[x+d*r,.684,z+.373],.048,1.053,.048);
  }
  for(const d of [-1,1])for(let i=-3;i<4;i++)
    b.span(brass,[x-.391,.549+.086*i-d*.149,z+.377],[x+.391,.549+.086*i+d*.149,z+.377],.018);
  b.add(new T.CylinderGeometry(.312,.312,.025,32).rotateX(Math.PI/2),ebony,[x,1.237,z+.376]);
  for(let i=0;i<4;i++)
    b.add(new T.TorusGeometry(.12+i*.046,.006,4,32),brass,[x,1.266,z+.394]);
  lit.add(new T.CylinderGeometry(.079,.079,.018,18).rotateX(Math.PI/2),sun,[x,1.267,z+.399]);
  b.box(brass,[x,.922,z+.381],.866,.324,.054);
  sign(x,1.142,z-.389,1.066,.498,Math.PI,"JUKEBOX","MAKE A REQUEST",brass);
  return board(x,.919,z+.411,.812,.273,0,[
    {title:"SELECT",line:"A / B     HI - FI",tone:rose},
    {title:"01    NIGHT FERRY",line:"IN PLAY    /    SWING",tone:sun},
    {title:"02    LAKE WALTZ",line:"IN PLAY    /    3:4",tone:sun},
  ]);
}

function supper(k:Kit){
  const {b,lit}=k;
  for(const x of booths){
    soft(b,petrol,[x,.106,-4.064],2.672,.212,3.126,.087);
    for(const d of [-1,1]){
      soft(b,petrol,[x+d*.981,.306,-3.862],.619,.343,2.728,.061);
      soft(b,velvet,[x+d*.981,.558,-3.862],.612,.225,2.728,.109);
      soft(b,velvet,[x+d*1.239,.976,-3.861],.274,.965,2.74,.091);
      for(let j=0;j<11;j++)
        soft(b,"#a22e49",[x+d*1.156,1.041,-5.096+j*.247],.212,.805,.241,.087);
      b.box(brass,[x+d*1.239,1.477,-3.899],.236,.044,2.613);
    }
    for(const z of [-2.72,-4.485]){
      const a=x;
      turn(b,brass,[a,0,z],[[0,.206],[.226,.206],[.078,.248],[.048,.307],[.048,.774],[.171,.812],[.521,.844],[.521,.902],[0,.902]],24);
      turn(b,"#eed3b2",[a,.904,z],[[0,0],[.519,0],[.519,.053],[0,.053]],36);
      turn(b,brass,[a,.958,z],[[0,.003],[.102,.003],[.095,.019],[.018,.059],[.015,.239],[.086,.288]]);
      turn(lit,sun,[a,1.227,z],[[.165,0],[.162,.035],[.094,.175],[0,.175]]);
      for(const s of [0,.026])ring(b,brass,[a,1.23+s,z],.165,.009);
      for(const d of [-1,1]){
        const w=z+.302*d;
        turn(b,"#f4e9d9",[a,.96,w],[[0,.016],[.137,.016],[.143,.029],[0,.029]]);
        ring(b,brass,[a,.992,w],.125,.005);
        b.box(velvet,[a,.999,w],.137,.018,.086);
        turn(b,"#d1bdb1",[a+.287,.96,w],[[.052,0],[.007,.018],[.007,.081],[.043,.115],[.048,.192],[0,.192]],10);
        b.add(new T.CylinderGeometry(.042,.042,.012,10),velvet,[a+.287,1.154,w]);
      }
    }
  }
  planter(b,1.54,-4.96,.483,.02);
  for(const a of [1.478,4.827,8.306,11.657])for(const s of [-1,1]){
    const z=2.017*s;
    b.box(brass,[a,3.773,z],.025,.891,.025);
    for(let i=0;i<3;i++){
      const r=.415-i*.098,y=3.234-i*.143;
      turn(lit,sun,[a,y,z],[[0,0],[r,0],[r,.161],[0,.161]],24);
      ring(b,brass,[a,y,z],r,.022);
      for(let j=0;j<16;j++){
        const angle=j*Math.PI/8;
        b.box(brass,[a+r*Math.cos(angle),y+.075,z+r*Math.sin(angle)],.018,.159,.018);
      }
    }
  }
}

function counter(k:Kit){
  const {b,lit,sign}=k;
  soft(b,petrol,[5.875,.56,4.493],10.286,1.132,.764,.097);
  soft(b,"#64302a",[5.875,1.163,4.484],10.39,.115,.924,.05);
  for(const y of [.133,.937,1.138])b.box(brass,[5.869,y,4.031],10.197,.049,.082);
  for(let i=0;i<86;i++)b.box(brass,[.896+i*.117,.528,4.09],.025,.739,.03);
  b.box("#381e21",[5.875,1.906,6.074],10.387,3.762,.192);
  for(let j=0;j<5;j++){
    const x=1.798+j*2.029;
    for(const d of [-1,1])b.box(brass,[x+d*.98,2.297,5.825],.077,2.86,.317);
    for(let i=0;i<4;i++){
      const y=1.012+i*.66;
      b.box(ebony,[x,y,5.811],1.981,.109,.481);
      lit.box(sun,[x,y-.041,5.566],1.893,.026,.029);
      if(j===2 && i===2){
        sign(x,y+.325,5.696,1.756,.498,Math.PI,"THE HIGHBALL","REGENT     /     1933",brass);continue;
      }
      for(let n=0;n<8;n++){
        const d=x-.797+.223*n,m=(n*17+i*3+2*j)%7;
        if(m===3)continue;
        const h=.202+.032*m;
        const c=["#1a644f","#9b4931","#bea572","#4f4258","#b67438","#475047","#782f3d"][m];
        turn(b,c,[d,y+.05,5.79],[[.068,0],[.071,h*.68],[.026,h*.823],[.026,h],[0,h]],8);
        b.box("#efe3bf",[d,y+.055+h*.33,5.724],.083,.113,.01);
        b.box(brass,[d,y+.054+h,5.79],.058,.053,.057);
      }
    }
  }
  for(const x of barSeats){
    turn(b,brass,[x,.014,3.31],[[.23,0],[.233,.033],[.044,.101],[.032,.71],[.265,.74],[.28,.775],[0,.775]]);
    ring(b,brass,[x,.289,3.31],.178,.021);
    b.add(new T.CylinderGeometry(.279,.279,.119,20),velvet,[x,.811,3.31]);
    for(const s of [-1,1]){
      const d=x+.081*s;
      turn(b,"#b9cecc",[d,1.222,4.325],[[.054,0],[.055,.018],[.062,.162],[0,.162]],9);
      ring(b,brass,[d,1.381,4.325],.062,.005);
    }
  }
  for(const x of [1.14,5.914,10.458])flowers(b,x,1.225,4.521,.178,petrol);
}
export function furniture(k:Kit){
  supper(k);counter(k);
  return players(k);
}
