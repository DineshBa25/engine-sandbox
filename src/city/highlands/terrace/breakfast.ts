import * as T from "three";
import {model} from "../../harbor/model";
import {steamPlume} from "../../steam";
import {upper as y} from "../floors";
import {type House,ink,brass,walnut,oak,teal,white,linen} from "../houseKit";
import {turn,soft,ring,leaf,type Builder} from "../interiors/decor";
import {chair,table,bowl} from "./plan";

function lounge(h:House,b:Builder){
  const {x,z}=chair;
  h.solid(x,z,1.03,1.12,y+1.123,y);
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      b.span(walnut,[x+s*.436,y+.022,z+d*.47],[x+s*.319,y+.762,z+d*.471],.071);
      b.box(brass,[x+s*.433,y+.041,z+d*.467],.092,.079,.09);
    }
    soft(b,oak,[x,y+.781,z+.47*s],1.011,.08,.155,.039);
    for(let j=0;j<15;j++)b.box("#ca9864",[x-.338+.047*j,y+.565,z+s*.47],.031,.368,.038);
  }
  b.box(walnut,[x,y+.343,z],.982,.148,1.016);
  soft(h.cloth,linen,[x,y+.52,z],1,.247,.915,.109);
  soft(b,oak,[x-.481,y+.802,z],.114,.941,1.034,.048,0,0,.141);
  soft(h.cloth,teal,[x-.378,y+.924,z],.204,.827,.899,.098,0,0,.142);
  soft(h.cloth,"#c56531",[x-.211,y+.76,z],.187,.26,.682,.084,0,0,.294);
  for(const s of [-1,1])soft(h.cloth,white,[x-.21,y+.76,z+s*.251],.188,.261,.035,.017,0,0,.294);
}

function breakfast(b:Builder){
  const {x,z}=table;
  const height=y+.857;
  turn(b,ink,[x,y,z],[[.398,0],[.388,.071],[.261,.1],[.103,.172],[.103,.72],[.418,.793]]);
  ring(b,brass,[x,y+.136,z],.195,.023);
  turn(b,oak,[x,y,z],[[.599,.784],[.607,.845],[.595,.857],[0,.857]],36);
  ring(b,brass,[x,y+.807,z],.606,.012);
  const u=x-.119;
  turn(b,teal,[u,height,z],[[0,.004],[.212,.004],[.256,.026],[.258,.042],[.246,.042],[.204,.019],[0,.018]],32);
  ring(b,white,[u,height+.043,z],.251,.005);
  for(let i=0;i<4;i++){
    const a=height+.045+i*.041;
    turn(b,"#bd6527",[u,a,z],[[.151,-.021],[.169,-.012],[.174,.011],[.159,.023],[0,.023]],27);
    ring(b,"#edb761",[u,a,z],.169,.008);
  }
  for(let i=0;i<24;i++){
    const a=i*2.399,r=.178+.049*Math.sin(i);
    b.add(new T.SphereGeometry(.022,8,5),i%3 ? "#303057":"#ad2524",
      [u+r*Math.cos(a),height+.048,z+r*Math.sin(a)]);
  }
  turn(b,"#d1873d",[u,height+.192,z],[[.123,0],[.112,.005],[0,.005]]);
  soft(b,"#ffdc73",[u,height+.213,z],.071,.038,.073,.011,0,.45);
  for(let i=0;i<4;i++)leaf(b,[u+.062,height+.202,z-.032],i*1.48,.052,.034,.017,teal);
  const a=x-.033,v=z-.384;
  turn(b,linen,[a,height,v],[[0,.008],[.114,.006],[.138,.023],[.108,.031],[0,.022]]);
  turn(b,white,[a,height,v],[[.053,.022],[.089,.113],[.088,.147],[.082,.147],[.081,.123],[0,.122]]);
  b.add(new T.TorusGeometry(.04,.011,6,12).rotateY(Math.PI/2),white,[a,height+.097,v-.088]);
  turn(b,"#6a3421",[a,height+.13,v],[[.082,0],[0,.002]]);
  for(let j=0;j<3;j++)ring(b,"#ecc78c",[a,height+.133,v],.026+.014*j,.005);
  turn(b,"#dc7b13",[x+.309,height,z+.215],[[.06,.008],[.066,.206],[0,.206]]);
  ring(b,white,[x+.309,height+.208,z+.215],.064,.004);
  b.add(new T.TorusGeometry(.049,.009,5,13),"#f29421",[x+.374,height+.21,z+.215]);
  b.add(new T.CircleGeometry(.044,12),"#ffe69a",[x+.374,height+.21,z+.214]);
  soft(b,teal,[x-.116,height+.011,z+.332],.319,.022,.131,.01);
  for(const t of [-1,1])b.box(brass,[x-.141,height+.031,z+.336+.029*t],.238,.018,.016);
  for(let i=-1;i<=1;i++)b.box(brass,[x-.01,height+.031,z+.307+.011*i],.063,.011,.006);
  b.box(white,[x-.016,height+.031,z+.365],.071,.011,.019);
  return {x:a,z:v,y:height+.139};
}

function feeder(h:House,b:Builder){
  const {x,z}=bowl;
  turn(b,ink,[x,y,z],[[.322,0],[.321,.063],[.125,.148],[.057,.195],[.057,.819],[.186,.91],[.253,.976]]);
  turn(b,teal,[x,y,z],[[.231,.944],[.408,1.025],[.423,1.092],[.375,1.092],[.341,1.051],[0,1.051]],28);
  ring(b,brass,[x,y+1.086,z],.412,.012);
  ring(b,brass,[x,y+.858,z],.112,.018);
  for(let i=0;i<16;i++){
    const a=Math.PI*i/8;
    leaf(b,[x,y+.238,z],a,.177,.39,.046,i%2 ? brass:teal);
  }
  h.solid(x,z,.722,.722,y+1.093,y);
}

export function breakfastDeck(h:House){
  const b=model();
  lounge(h,b);
  feeder(h,b);
  const cup=breakfast(b);
  h.solid(table.x,table.z,1.131,1.132,y+.852,y);
  h.decor(b,"Lake terrace / breakfast and songbird feeder");
  const steam=steamPlume(.59);
  steam.material.uniforms.heat.value=.898;
  steam.position.set(cup.x,cup.y,cup.z);
  steam.visible=false;
  h.room.add(steam);
  return (t:number,near:boolean)=>{
    steam.visible=near;
    if(near)steam.material.uniforms.seconds.value=.69*t;
  };
}
