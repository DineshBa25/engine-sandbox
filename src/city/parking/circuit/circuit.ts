import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {type Kit,ivory,gold} from "../kit";
import {soft,turn,type Builder} from "../../highlands/interiors/decor";
import {table} from "./plan";
import {zones,type Trial} from "./race";

const black="#10141c",red="#fc2c19",blue="#0785ff",amber="#ffab1c",tar="#414952";
type V=[number,number,number];
const course=new T.CatmullRomCurve3([
  [-.76,0],[-.76,.93],[-.51,1.45],[.063,1.555],[.663,1.323],[.678,.944],[.156,.438],
  [.198,-.151],[.631,-.569],[.732,-1.08],[.428,-1.509],[-.29,-1.49],[-.732,-.933],
].map(([dx,dz])=>new T.Vector3(table.x+dx,table.y+.014,dz)),true);

function road(p:number,offset:number,h=0):V{
  const f=p%1,v=course.getPointAt(f),t=course.getTangentAt(f);
  return [v.x+t.z*offset,v.y+h,v.z-t.x*offset];
}

function pavement({b,lit}:Kit){
  const count=235;
  function stripe(build:Builder,c:string,i:number,left:number,right:number,y:number){
    const a=road(i/count,left,y),b=road(i/count,right,y);
    const d=road((i+1)/count,left,y),e=road((i+1)/count,right,y);
    build.faces(c,[a,b,d,b,d,e]);
  }
  for(let i=0;i<count;i++){
    const cue=zones.some(zone=>i/count>=zone.start && i/count<zone.end);
    stripe(b,tar,i,-.149,.149,0);
    if(i%4===0)stripe(b,ivory,i,-.004,.004,.002);
    for(const s of [-1,1]){
      stripe(b,i%4<2 ? ivory:red,i,.148*s,.177*s,0);
      stripe(cue ? lit:b,cue ? amber:ivory,i,.143*s,(cue ? .113:.134)*s,.002);
      stripe(b,black,i,.078*s,.074*s,.001);
      if(cue && i%4===0)lit.span(amber,road(i/count,.202*s),road(i/count,.202*s,.046),.011);
    }
  }
  for(let i=0;i<12;i++){
    for(let j=0;j<3;j++)b.box((i+j)%2 ? ivory:black,[table.x-.8975+.025*i,table.y+.017,-.024+.024*j],.025,.003,.024);
  }
}

function pits({b,lit}:Kit){
  const x=table.x-.386,y=table.y;
  b.box(tar,[x-.121,y+.003,-.027],.391,.006,1.34);
  for(const d of [-1,1])b.span(tar,[x-.218,y+.004,d*.65],[x-.362,y+.004,d*.866],.101);
  b.box("#cfdece",[x,y+.081,-.037],.183,.162,1.22);
  b.box("#214158",[x,y+.182,-.037],.201,.061,1.224);
  b.box(ivory,[x,y+.225,-.037],.259,.024,1.27);
  for(let i=0;i<6;i++){
    const z=i*.194-.529;
    b.box(black,[x-.094,y+.078,z],.01,.123,.149);
    lit.box(i%2 ? red:blue,[x-.102,y+.145,z],.008,.014,.144);
    b.box(ivory,[x-.22,y+.009,z],.113,.003,.008);
    b.box(gold,[x-.165,y+.028,z-.035],.042,.051,.047);
    for(let j=-1;j<=1;j++)b.box(black,[x-.103,y+.182,z+j*.061],.013,.061,.007);
    for(let j=0;j<2;j++){
      const u=x-.229+j*.072;
      b.box(i%2 ? red:blue,[u,y+.037,z+.046],.029,.064,.029);
      b.add(new T.IcosahedronGeometry(.017),ivory,[u,y+.083,z+.046]);
    }
  }
  for(let i=-4;i<=4;i++){
    const u=x+.107,v=.13*i,side=i<0 ? red:blue;
    b.box(black,[u,y+.286,v],.006,.15,.007);
    b.faces(side,[[u,y+.36,v],[u,y+.316,v],[u+.08,y+.344,v+.015]]);
  }
  const rand=seeded(801);
  for(let j=0;j<4;j++){
    const u=table.x-1.071+.041*j,h=y+.195-j*.041;
    b.box("#999388",[u,(y+h)/2,0],.048,h-y,1.423);
    for(let i=-16;i<=16;i++){
      const z=.041*i;
      const c=[ivory,"#16344c",red,gold,blue,"#304431"][Math.floor(rand()*6)];
      b.box(c,[u,h+.026,z],.024,.046,.029);
      b.add(new T.OctahedronGeometry(.015),i%3 ? "#c68c63":ivory,[u,h+.059,z]);
    }
  }
}

function mountain(b:Builder){
  const rand=seeded(124),x=table.x,y=table.y;
  const samples=course.getSpacedPoints(130);
  const clearance=(u:number,z:number)=>Math.min(...samples.map(p=>Math.hypot(p.x-u,p.z-z)))-.195;
  b.add(new T.CylinderGeometry(.242,.242,.009,28).scale(1,1,1.386),"#1592bb",[x+.146,y+.006,-.944]);
  b.box(ivory,[x+.126,y+.038,-.962],.105,.064,.044);
  b.box(gold,[x+.127,y+.093,-.962],.006,.072,.006);
  b.faces(ivory,[[x+.127,y+.131,-.962],[x+.131,y+.082,-.962],[x+.176,y+.083,-.962]]);
  for(let j=0;j<8;j++){
    const u=x+.786+.106*Math.sin(j*1.87),z=.157*j-.247;
    const r=Math.min(.179+.059*rand(),clearance(u,z),x+1.043-u);
    if(r<.055)continue;
    const h=r*(1.11+.68*rand()+.8*Math.sin(j*.458));
    b.add(new T.ConeGeometry(r,h,7),"#67797b",[u,y+h/2,z]);
    b.add(new T.ConeGeometry(r*.362,h*.36,7),ivory,[u,y+h*.834,z]);
  }
  for(let i=0;i<342;i++){
    const u=x+(rand()-.5)*2.053,z=(rand()-.5)*3.586;
    if(clearance(u,z)<.052)continue;
    if(u<x && Math.abs(z)<.84 || Math.hypot(u-x-.146,z+.944)<.371)continue;
    const h=.064+rand()*.161;
    b.add(new T.ConeGeometry(h*.268,h,6),["#205845","#2a7152","#83a054"][i%3],[u,y+.018+h/2,z]);
    b.box("#492917",[u,y+.025,z],.011,.05,.011);
  }
}

function racer(paint:string){
  const b=model();
  b.box(black,[0,.018,0],.063,.012,.187);
  soft(b,paint,[0,.038,.016],.039,.033,.164,.01);
  soft(b,paint,[0,.034,-.021],.078,.021,.079,.008);
  b.box(ivory,[0,.056,.053],.013,.005,.073);
  b.box(ivory,[0,.022,.093],.097,.01,.021);
  b.box(black,[0,.048,-.084],.049,.044,.01);
  b.box(paint,[0,.069,-.084],.096,.008,.027);
  b.add(new T.SphereGeometry(.021,10,7),gold,[0,.054,-.003]);
  b.add(new T.SphereGeometry(.0215,10,7).scale(1,.455,1),black,[0,.056,-.001]);
  for(const z of [-.063,.056])for(const d of [-1,1]){
    b.add(new T.CylinderGeometry(.022,.022,.021,12).rotateZ(Math.PI/2),black,[.039*d,.023,z]);
    b.add(new T.CylinderGeometry(.013,.013,.022,10).rotateZ(Math.PI/2),gold,[.04*d,.023,z]);
  }
  return b.finish();
}

export function miniature(k:Kit,trial:Trial){
  const {b,lit,root}=k,{x,y,halfDepth,halfWidth}=table;
  for(const d of [-1,1]){
    turn(b,black,[x,0,d*1.23],[[.446,.022],[.406,.095],[.327,.178],[.327,.711],[.383,.841]]);
    for(const h of [.152,.529,.682])turn(b,gold,[x,h,d*1.23],[[.352,0],[.357,.022],[.352,.047]]);
  }
  soft(b,black,[x,.799,0],halfDepth*2,.248,halfWidth*2,.053);
  soft(lit,"#ffd769",[x,.828,0],halfDepth*2+.009,.031,halfWidth*2+.009,.013);
  soft(b,"#557d41",[x,y-.025,0],halfDepth*2-.106,.05,halfWidth*2-.099,.024);
  for(const d of [-1,1]){
    b.box(gold,[x+d*(halfDepth-.028),y,0],.056,.044,halfWidth*2);
    b.box(gold,[x,y,d*(halfWidth-.028)],halfDepth*2,.044,.055);
  }
  pavement(k);pits(k);mountain(b);
  const cars=[red,blue].map((color,i)=>{
    const mesh=new T.Mesh(racer(color),new T.MeshBasicMaterial({vertexColors:true}));
    mesh.name="Club / "+(i ? "Blue":"Red");
    root.add(mesh);
    return mesh;
  });
  const lamps=Array.from({length:5},(_,i)=>k.lamp([x-.388,y+.255,i*.076-.027],[.041,.032,.044],red));
  return ()=>{
    const {red,blue,running,won}=trial.race;
    for(const [i,u] of [red,blue].entries()){
      const c=cars[i];
      c.position.set(...road(u,i===0 ? -.076:.076,.003));
      const t=course.getTangentAt(u%1);
      c.rotation.y=Math.atan2(t.x,t.z);
    }
    const cue=running && trial.corner()!==-1;
    for(const lamp of lamps)lamp(cue ? amber:running || won ? "#69ef92":"#ff3135");
  };
}
