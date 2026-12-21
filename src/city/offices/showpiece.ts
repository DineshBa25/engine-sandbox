import * as T from "three";
import type {Interior} from "../hotels/kit";
import {ring,turn,soft,type Builder} from "../highlands/interiors/decor";
import {gold,charcoal,ivory} from "../parking/kit";
import {model} from "../harbor/model";
import {subjects,studios} from "./plan";

function skyline(b:Builder){
  for(let i=-3;i<4;i++)for(let j=-3;j<4;j++){
    if(Math.hypot(i,j)>3.42)continue;
    const x=.384*i,z=.384*j;
    b.box("#424450",[x,.082,z],.34,.034,.34);
    const height=i===0&&j===0 ? 1.956:.116+(1+Math.sin(353.77*i+j*12.86))*(.882-.136*Math.hypot(i,j));
    const wall=i%2 ? "#386278":"#759598";
    b.box(wall,[x,.09+height/2,z],.26,height,.26);
    b.box(ivory,[x,.102+height,z],.284,.024,.286);
    for(let k=1;k<height*8;k++){
      b.box(k%4===0 ? gold:ivory,[x,.099+k*.125,z],.265,.017,.265);
    }
    if(height>1)b.box(charcoal,[x,height+.194,z],.02,.146,.02);
  }
}

function vessel(b:Builder){
  for(const x of [-.741,.652])b.box(gold,[x,.225,0],.071,.37,.378);
  const hull=new T.SphereGeometry(1,25,14,0,Math.PI*2,Math.PI/2,Math.PI/2);
  b.add(hull.scale(1.437,.427,.387),"#a53e21",[0,.641,0]);
  b.add(new T.CylinderGeometry(1,1,.19,29).scale(1.458,1,.397),charcoal,[0,.696,0]);
  b.add(new T.CylinderGeometry(1,1,.047,29).scale(1.464,1,.399),ivory,[0,.799,0]);
  for(const s of [-1,1])for(let j=-6;j<=6;j++){
    const x=j*.181,z=s*Math.sqrt(1-(x/1.434)**2)*.398;
    b.add(new T.SphereGeometry(.031,7,6),gold,[x,.703,z]);
    b.box(gold,[x,.901,z],.014,.163,.014);
  }
  b.add(new T.TorusGeometry(1,.014,4,36).rotateX(Math.PI/2).scale(1.429,1,.38),gold,[0,.986,0]);
  b.box(ivory,[.424,.939,0],.901,.294,.524);
  b.box("#153645",[.472,1.167,0],.697,.155,.536);
  b.box(ivory,[.455,1.272,0],.752,.072,.611);
  b.box(charcoal,[.502,1.584,0],.036,.593,.037);
  b.box(ivory,[.502,1.71,0],.047,.062,.529);
  for(let i=0;i<3;i++){
    b.box("#b55432",[.232+i*.218,1.176,0],.031,.153,.547);
    b.box(gold,[-.932+i*.316,.938,0],.267,.217,.506);
  }
  b.span(gold,[-.152,.819,0],[-.152,1.544,0],.048);
  b.span(gold,[-.909,1.225,0],[-.152,1.544,0],.044);
  b.span(charcoal,[-.909,1.225,0],[-.909,1.089,0],.014);
}

function pots(b:Builder){
  for(let i=0;i<10;i++){
    const a=i*2.399,r=i===0 ? 0:.764+.327*(i%2);
    const x=r*Math.sin(a),z=r*Math.cos(a);
    const h=i===0 ? 1.978:.487+Math.abs(Math.sin(a*.652))*.812;
    const w=i===0 ? .421:.283;
    const color=["#458c84","#b44325","#eea44f",ivory,"#843251"][i%5];
    turn(b,color,[x,.062,z],[[w*.71,0],[w,h*.279],[w*.95,h*.492],[w*.42,h*.688],[w*.33,h*.887],[w*.51,h],[w*.434,h],[w*.26,h*.846],[0,h*.833]],26);
    ring(b,gold,[x,.062+h,z],w*.521,.017);
    for(let j=0;j<4;j++)ring(b,gold,[x,.062+(.354+j*.035)*h,z],w*(.987-j*.008),.014);
  }
}

function aircraft(b:Builder){
  turn(b,gold,[0,0,0],[[.41,.061],[.307,.159],[.044,.221],[.044,.912]]);
  b.add(new T.SphereGeometry(1,18,11).scale(1.355,.192,.192),ivory,[0,1.044,0]);
  b.add(new T.SphereGeometry(1,18,10).scale(.446,.189,.154),charcoal,[.44,1.117,0]);
  for(const s of [-1,1]){
    b.add(new T.BoxGeometry(.395,.048,1.513).rotateY(s*-.288),ivory,[.136,1.037,.784*s]);
    b.add(new T.BoxGeometry(.225,.056,.497).rotateY(s*-.411),ivory,[-1.041,1.11,.273*s]);
    b.add(new T.CylinderGeometry(.112,.086,.446,15).rotateZ(-Math.PI/2),"#286692",[.221,.866,.716*s]);
    b.add(new T.CylinderGeometry(.077,.077,.026,15).rotateZ(-Math.PI/2),charcoal,[.442,.866,.716*s]);
    b.add(new T.BoxGeometry(.364,.037,.224).rotateY(-.288*s).rotateX(-s*.977),"#286692",[-.093,1.133,1.552*s]);
  }
  soft(b,"#286692",[-1.126,1.317,0],.294,.532,.078,.038,0,0,.368);
  b.box(gold,[-1.178,1.462,0],.291,.056,.089);
}

export function showpiece(k:Interior,style:number){
  const {b,room,colors:{wood,dark},lit,sign}=k;
  const z=14.5;
  k.solid(0,z,3.395,3.395);
  turn(b,dark,[0,.08,z],[[1.757,0],[1.757,.122],[1.422,.164],[1.407,.822],[1.697,.893],[1.69,.964],[0,.964]],48);
  ring(lit,ivory,[0,.226,z],1.437,.032);
  ring(b,gold,[0,1.037,z],1.693,.034);
  for(let j=0;j<40;j++){
    const a=j*Math.PI/20;
    b.add(new T.BoxGeometry(.114,.585,.06).rotateY(a),wood,[1.409*Math.sin(a),.581,z+1.409*Math.cos(a)]);
  }
  for(const s of [-1,1]){
    b.box(dark,[0,.594,z+s*1.449],1.977,.504,.102);
    sign(0,.594,z+s*1.509,1.879,.466,s<0 ? Math.PI:0,subjects[style],studios[style].toUpperCase());
  }
  const shape=model();
  turn(shape,"#788f90",[0,0,0],[[1.646,0],[1.647,.061],[0,.061]],48);
  [skyline,vessel,pots,aircraft][style](shape);
  const art=new T.Mesh(shape.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.389,side:T.DoubleSide}));
  art.name="Prototype / "+subjects[style];
  art.position.set(0,1.047,z);
  room.add(art);
  return (angle:number)=>{art.rotation.y=angle;};
}
