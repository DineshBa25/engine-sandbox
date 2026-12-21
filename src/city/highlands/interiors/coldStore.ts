import * as T from "three";
import {model} from "../../harbor/model";
import {ink,linen,brass,teal,white,slate,type House} from "../houseKit";
import {leaf,soft,turn,type Builder} from "./decor";

const enamel="#e0e7dd",steel="#adb4b0",x=1.604;
const shelf=[1.148,1.534,1.911,2.319];
export const fridge={x,z:13.866,span:.602,length:.611};

function carafe(b:Builder,u:number,y:number,z:number,c:string,cap:string,scale=1){
  const r=.062*scale;
  turn(b,c,[u,y,z],[[0,0],[r,0],[r,3.16*r],[.43*r,r*3.56],[.39*r,4.881*r],[0,r*4.881]],12);
  b.add(new T.CylinderGeometry(r*1.02,r*1.02,1.114*r,12),linen,[u,y+1.893*r,z]);
  b.add(new T.CylinderGeometry(r*.434,r*.436,.437*r,10),cap,[u,y+4.792*r,z]);
  b.box(cap,[u,y+1.891*r,z-r],.049*scale,.046*scale,.009);
}
function greens(b:Builder,u:number,y:number,z:number,r:number) {
  for(let j=0;j<12;j++)leaf(b,[u,y,z],j*2.41,(1-j*.037)*r,r*(.497+j*.084),r*.381,["#739250","#315f30","#6e9d3a"][j%3]);
}
function stock(b:Builder) {
  for(const y of shelf){
    b.box(enamel,[x,y-.016,14.399],1.142,.031,.526);
    b.box(teal,[x,y-.017,14.126],1.146,.023,.018);
  }
  for(const d of [-1,1]) {
    const a=x+.276*d;
    soft(b,"#92b8b9",[a,1.22,14.389],.529,.137,.462,.039);
    b.box(enamel,[a,1.252,14.153],.499,.019,.017);
    for(let j=0;j<4;j++) {
      const u=a-.172+j%2*.257,v=14.273+.19*Math.floor(j/2);
      if(d<0)greens(b,u+.038,1.287,v,.142);
      else for(const i of [0,1])b.add(new T.IcosahedronGeometry(.076,1),i ? "#e39315":"#c53e25",[u+.092*i,1.297+.061*i,v]);
    }
  }
  for(let i=0;i<3;i++){
    const y=shelf[1]+i*.094;
    soft(b,["#6b8c5d","#c87541","#7c594b"][i],[x-.346,y+.036,14.428],.348,.079,.262,.026);
    soft(b,enamel,[x-.346,y+.081,14.428],.382,.017,.292,.007);
    b.box("#ffe1a8",[x-.346,y+.038,14.295],.156,.034,.009);
    carafe(b,x+.162+i*.147,shelf[1],14.283,["#d48824","#52823f","#a3323e"][i],teal,.935);
  }
  turn(b,"#8b4533",[x-.018,1.541,14.49],[[.079,0],[.081,.178],[0,.178]],10);
  greens(b,x-.018,1.738,14.49,.139);
  for(let i=0;i<5;i++){
    const u=x-.446+i*.141;
    carafe(b,u,shelf[2],14.492,["#f1edce","#f1edce","#e86432","#ed9529","#844f35"][i],i%2 ? "#bf3235":teal,1.047);
    b.add(new T.SphereGeometry(.043,10,6).scale(1,1.37,1),i%2 ? white:linen,[u,1.976,14.234]);
  }
  b.box("#a59479",[x-.166,1.938,14.235],.728,.053,.118);
  for(let j=0;j<3;j++){
    const y=shelf[2]+j*.107;
    turn(b,j%2 ? "#c4a187":teal,[x+.354,y,14.343],[[.091,0],[.111,.08],[.12,.09],[0,.09]],16);
    ringLid(b,x+.354,y+.09,14.343,.12);
  }
  for(let j=-3;j<=3;j++){
    const u=x+.146*j;
    carafe(b,u,shelf[3],14.321,["#334d46","#dc892d","#6c3248","#426b51"][(j+3)%4],brass,1.091);
  }
}
function ringLid(b:Builder,x:number,y:number,z:number,r:number){
  b.add(new T.CylinderGeometry(r,r,.014,14),white,[x,y+.007,z]);
}
export function refrigerator(h:House,b:Builder){
  b.box(slate,[x,.582,14.321],1.234,1.036,.879);
  b.box(slate,[x,3.11,14.321],1.234,.434,.879);
  b.box(enamel,[x,1.991,14.681],1.226,1.801,.085);
  for(let i=-5;i<=5;i++)b.box(ink,[x+.092*i,3.092,13.871],.029,.213,.022);
  for(const s of [-1,1]){
    b.box(enamel,[x+.592*s,1.987,14.298],.065,1.821,.765);
    b.box(enamel,[x,1.991+s*.868,14.298],1.189,.049,.762);
    soft(b,steel,[x,.384+(s+1)*.245,13.862],1.227,.472,.111,.034);
    b.box(ink,[x,.506+(s+1)*.245,13.773],.926,.045,.097);
    h.glow.box("#c0fcff",[x+.55*s,1.952,14.159],.027,1.566,.047);
  }
  const groceries=model();
  stock(groceries);
  const cold=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.67});
  const provisions=h.movable(h.room,groceries,"Kitchen / chilled pantry",cold);
  cold.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.54,.79,.91);");
  };
  provisions.visible=false;
  const doors=[-1,1].map(s=>{
    const d=model(),u=-s*fridge.span*.5;
    soft(d,steel,[u,1.988,0],.598,1.788,.113,.03);
    soft(d,enamel,[u,1.988,.065],.557,1.698,.021,.009);
    d.box(ink,[-s*.517,1.931,-.093],.042,1.242,.111);
    for(let j=0;j<3;j++){
      const y=1.219+j*.487;
      d.box(white,[u,y,.144],.542,.034,.156);
      d.box(teal,[u,y+.041,.212],.548,.064,.019);
      for(let i=-1;i<=1;i++)carafe(d,u+.143*i,y+.021,.14,
        ["#8a2a2b","#304838","#dfa632","#64773b"][(i+j+2+s)%4],j%2 ? brass:teal,.826);
    }
    if(s<0){
      d.box(ink,[.242,1.763,-.083],.276,.452,.075);
      d.box(teal,[.242,1.87,-.126],.18,.104,.021);
      for(const u of [.21,.274])d.box(enamel,[u,1.86,-.14],.031,.035,.013);
    }
    const door=h.movable(h.room,d,s<0 ? "Fridge / left":"Fridge / right");
    door.position.set(x+s*fridge.span,0,fridge.z);
    return door;
  });
  return (angle:number)=>{
    provisions.visible=angle>0;
    doors[0].rotation.y=angle;
    doors[1].rotation.y=-angle;
  };
}
