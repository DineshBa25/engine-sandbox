import * as T from "three";
import {model} from "../../harbor/model";
import {ink,brass,oak,walnut,teal,linen,white,type House} from "../houseKit";
import {flowers,ring,soft,turn,type Builder} from "../interiors/decor";
import {lemon,tart,dinner} from "./food";
import {table,stools} from "./plan";

function wovenChair(h:House,b:Builder,x:number,z:number){
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      b.span(walnut,[x+s*.296,.072,z+d*.281],[x+s*.242,.589,z+d*.237],.051);
      b.box(brass,[x+s*.293,.121,z+d*.278],.052,.085,.055);
    }
    b.box(oak,[x,.283,z+.263*s],.552,.046,.042);
    b.span(walnut,[x-.259,.588,z+s*.251],[x-.364,1.123,z+s*.301],.043);
    soft(b,oak,[x-.046,.809,z+s*.327],.563,.057,.082,.018);
    b.box(brass,[x+.178,.687,z+s*.317],.031,.22,.032);
  }
  b.box(brass,[x+.263,.313,z],.048,.045,.527);
  soft(b,walnut,[x,.534,z],.673,.079,.674,.034);
  soft(h.cloth,teal,[x,.626,z],.662,.133,.639,.061);
  soft(h.cloth,"#387e78",[x-.261,.897,z],.163,.464,.601,.076,0,0,.197);
  // Tensioned cane from the curved head rail to the seat frame.
  const at=(t:number)=>x-.36-.058*Math.cos(t*1.59);
  for(let i=0;i<20;i++){
    const t=(i-9.5)/9.5;
    b.span(i%2 ? "#b47c4c":"#cd9e6a",[at(t)+.104,.569,z+.264*t],[at(t),1.124,z+.309*t],.016);
    if(i>0)b.span(walnut,[at(t-.105),1.123,z+.309*(t-.105)],[at(t),1.123,z+.309*t],.048);
  }
  for(let i=0;i<14;i++){
    const t=i/13;
    for(const s of [-1,1])
      b.span(oak,[x-.336-.105*t,.59+.511*t,z],[x-.267-.105*t,.59+.511*t,z+s*(.26+.041*t)],.018);
  }
  h.solid(x-.039,z,.787,.705,1.16);
}

function setting(h:House,b:Builder,x:number,y:number,z:number){
  soft(h.cloth,teal,[x,y+.008,z],.623,.016,.916,.008);
  for(const a of [-1,1]){
    b.box(linen,[x,y+.017,z+a*.432],.568,.004,.015);
    b.box(brass,[x-.024,y+.027,z+a*.266],.219,.017,.023);
    if(a===-1)for(let j=-1;j<=1;j++)b.box(brass,[x+.117,y+.026,z+a*.266+j*.011],.084,.011,.007);
    else soft(b,"#c7cfcd",[x+.119,y+.027,z+a*.266],.131,.012,.039,.006);
  }
  turn(b,ink,[x,y+.019,z],[[0,0],[.146,0],[.223,.024],[.219,.031],[0,.031]],32);
  ring(b,brass,[x,y+.05,z],.217,.004);
  turn(b,white,[x,y+.05,z],[[.148,0],[.196,.017],[.189,.026],[.149,.01],[0,.01]],36);
  ring(b,teal,[x,y+.071,z],.177,.004);
  soft(h.cloth,"#c25a3c",[x-.046,y+.044,z-.35],.299,.042,.091,.019);
  b.add(new T.TorusGeometry(.053,.009,5,16).scale(1,.57,1).rotateY(Math.PI/2),brass,[x-.024,y+.041,z-.35]);
  const a=x+.184,v=z+.326;
  turn(h.glass,"#a4f7ed",[a,y+.02,v],[[.058,0],[.061,.009],[.079,.241]],20);
  turn(b,"#ea992f",[a,y+.03,v],[[.052,0],[.068,.154],[0,.155]],18);
  ring(b,white,[a,y+.262,v],.078,.003);
  for(let i=0;i<3;i++)soft(b,"#ffdd8c",[a+.039*Math.sin(2*i),y+.191,v+.034*Math.cos(2*i)],.047,.049,.041,.009,.217*i,.266*i);
  b.span(teal,[a,y+.161,v],[a+.052,y+.351,v+.031],.012);
  lemon(b,a,y+.252,v-.071,1.48,.061);
}

export function counter(h:House){
  const {x,z,top:y}=table;
  const b=model();
  soft(b,walnut,[x,.479,z],.603,.798,3.817,.047);
  for(let i=-24;i<=24;i++)b.box(i%3 ? oak:walnut,[x-.311,.521,z+.076*i],.05,.703,.042);
  for(const d of [-1,1]){
    const v=z+1.847*d;
    b.box(brass,[x-.49,.254,v],.488,.026,.026);
    b.box(brass,[x-.321,.502,v],.041,.682,.047);
    soft(b,ink,[x+.238,y+.024,v],.231,.048,.227,.018);
    turn(b,brass,[x+.238,y+.041,v],[[.115,0],[.105,.03],[.041,.047],[.041,.219],[.125,.249],[0,.25]]);
    turn(h.glow,"#ffdc87",[x+.238,y+.29,v],[[.124,0],[.069,.16],[0,.163]],24);
    ring(b,brass,[x+.238,y+.449,v],.067,.008);
    h.lighting.light(x,v,1.56);
  }
  b.box(brass,[x-.719,.253,z],.039,.039,3.509);
  b.box(ink,[x,.148,z],.698,.137,3.9);
  b.box(brass,[x,.87,z],.857,.034,3.976);
  h.glow.box("#ffca72",[x-.373,.827,z],.018,.023,3.812);
  soft(b,"#f0d8af",[x,y-.044,z],.932,.088,4.053,.041);
  h.solid(x,z,.936,4.054,y);
  h.lighting.light(x,z,1.86);
  flowers(b,x+.252,y,z-.617,.093,"#295c6a");
  flowers(b,x+.252,y,z+.617,.093,"#b85533");
  for(const chair of stools){
    wovenChair(h,b,chair.x,chair.z);
    setting(h,b,x-.07,y,chair.z);
  }
  h.decor(b,"Supper terrace / rattan stools and lemonade");
  function course(id:string,dish:typeof dinner){
    const food=model();
    for(const chair of stools)dish(food,x-.07,y+.062,chair.z);
    const mesh=h.movable(h.room,food,"Supper terrace / "+id);
    mesh.visible=false;
    return mesh;
  }
  const main=course("skewers",dinner),sweet=course("lemon tart",tart);
  return (state:"empty"|"skewers"|"tart")=>{
    main.visible=state==="skewers";
    sweet.visible=state==="tart";
  };
}
