import * as T from "three";
import {model} from "../../harbor/model";
import {canvasMap} from "../../../aircraft/geometry";
import {brass,oak,walnut,type House} from "../houseKit";
import {planter} from "../interiors/decor";
import {platform,pier,stair} from "../landing/plan";
import {at,boarding,bearing,cable,run,track,deckOffset,platformClearance} from "./line";
import {belvedere} from "./belvedere";
import {dark,cream,wine,steel,gold,glow} from "./cabin";

export function boardwalk(h:House){
  const {x,z,walk,half}=platform;
  const y=pier.level;
  const start=stair.z+pier.half,end=z-half;
  const b=model(),lit=model();
  const rail=(s:number)=>{
    const a=x+s*(walk-.081);
    b.box(walnut,[a,y-.119,(start+end)/2],.13,.39,end-start);
    b.box(oak,[a,y+1.044,(start+end)/2],.097,.107,end-start);
    lit.box(glow,[a,y+.967,(start+end)/2],.053,.057,end-start);
    for(let i=0;i<=8;i++){
      const v=start+i*(end-start)/8;
      b.box(dark,[a,y-4.5,v],.137,11.14,.136);
      b.box(brass,[a,y+1.124,v],.182,.149,.182);
    }
    for(const d of [.238,.51,.775])b.box(brass,[a,y+d,(start+end)/2],.036,.038,end-start);
    h.solid(a,(start+end)/2,.142,end-start,y+1.22,y-3.5);
  };
  rail(1);rail(-1);
  for(let i=0;i<63;i++){
    b.box(i%3 ? oak:"#b88356",[x,y-.037,start+(i+.5)*(end-start)/63],walk*2,.135,(end-start)/63-.009);
  }
  for(let i=0;i<64;i++)
    b.box(i%4 ? "#a76a41":"#b9764a",[x+(i-31.5)*half/32,y-.099,z],half/32-.008,.261,2*half);
  b.box(walnut,[x,y-.37,z],2*half,.372,2*half);
  for(const s of [-1,1]){
    const post=x+s*1.997;
    b.box(dark,[post,y+1.724,end+.12],.255,3.448,.256);
    b.box(gold,[post,y+.422,end+.12],.39,.84,.39);
    b.box(wine,[post,y+1.686,end+.12],.332,1.497,.332);
    lit.box(glow,[post,y+1.774,end-.052],.092,1.235,.022);
    planter(b,post+s*.918,end+.652,.423,y+.061);
    for(let i=-2;i<=2;i++){
      b.box(walnut,[x+3.373*i,y-5.101,z+s*6.77],.422,10.195,.396);
      b.box(steel,[x+s*6.96,y-5.101,z+3.41*i],.394,10.101,.397);
    }
    h.solid(x+s*4.73,end+.23,5.758,1.21,y+2,y-.63);
  }
  const name=new T.Mesh(new T.PlaneGeometry(4.134,.845),new T.MeshBasicMaterial({map:canvasMap(1024,208,c=>{
    c.fillStyle="#143743";c.fillRect(0,0,1024,208);
    c.strokeStyle=cream;c.lineWidth=4;c.strokeRect(11,11,1002,186);
    c.fillStyle=cream;c.font="bold 81px Georgia,serif";c.textAlign="center";
    c.fillText("ALDER  EXPRESS",512,104,942);
    c.font="38px sans-serif";c.fillText("MOUNTAIN GONDOLA     /     171 m",512,164);
  })}));
  name.position.set(x,y+2.914,end-.084);
  name.rotation.y=Math.PI;
  h.root.add(name);
  b.box(walnut,[x,y+2.912,end+.131],4.478,.956,.401);
  h.solid(x,z+.889,15,11.226,y+4.5,y-.6);
  b.box(dark,[x,y+.72,z-4.713],3.8,.144,.135);
  for(const j of [-1,1]){
    b.box(dark,[x+j*1.42,y+.511,z-4.72],.174,1.026,.261);
    lit.box(glow,[x+j*1.42,y+1.058,z-4.72],.169,.09,.255);
  }
  h.movable(h.root,b,"Gondola / cedar jetty");
  h.movable(h.root,lit,"Gondola / rail lights",new T.MeshBasicMaterial({vertexColors:true}));
}

export function terminus(parent:T.Group,top:boolean,basic:T.Material,lights:T.Material){
  const s=top ? run:0;
  const y=top ? cable(s)-platformClearance:boarding.height;
  const d=top ? -1:1;
  const b=model(),lit=model();
  // A narrow post spacing would cut across the cabin doors.
  for(const a of [-1,1]){
    for(let step=0;step<3;step++){
      const rise=deckOffset*(step+1)/3;
      b.box(oak,[s,y+rise*.5,a*(4.205+.258*(2-step))],2.147,rise,.257);
      b.box(gold,[s,y+rise,a*(4.298+.258*(2-step))],2.161,.023,.045);
    }
    for(const u of [-4.52,4.52]){
      const v=a*4.83;
      b.box(walnut,[s+u,y+2.56,v],.326,5.344,.341);
      b.box(steel,[s+u,y+.936,v],.537,1.873,.547);
      b.box(gold,[s+u,y+1.884,v],.55,.112,.551);
      b.span(oak,[s+u,y+3.977,v],[s+u,y+5.283,a*3.27],.233);
      lit.box(glow,[s+u,y+2.584,a*5.006],.068,1.171,.022);
    }
    b.box(dark,[s,y+5.056,a*4.84],11.2,.461,.457);
    b.box(wine,[s,y+5.344,a*5.126],11.35,.428,.477);
    lit.box(glow,[s,y+5.217,a*5.381],11.351,.084,.08);
    b.box(dark,[s,y+5.271,a*track],10.76,.275,.23);
    for(let k=-4;k<=4;k++){
      b.add(new T.CylinderGeometry(.318,.318,.268,12).rotateX(Math.PI/2),steel,[s+k,y+4.976,a*track]);
      b.add(new T.CylinderGeometry(.134,.134,.297,9).rotateX(Math.PI/2),gold,[s+k,y+4.976,a*track]);
    }
    const x=s+a*5.766;
    b.box(dark,[x,y+5.383,0],.165,.326,11.227);
    b.box(steel,[x,y+6.214,0],.183,1.417,.146);
    for(const side of [-1,1]){
      b.span(wine,[x,y+5.55,0],[x,y+6.461,side*2.21],.139);
      b.span(wine,[x,y+5.55,side*4.271],[x,y+6.461,side*2.21],.139);
      b.box(gold,[x,y+5.469,side*4.899],.188,.481,.296);
    }
    for(const t of [-1,1])b.span(cream,[x,y+7.178,0],[x,y+5.53,t*5.61],.19);
    b.box(gold,[s-4.91*d,y+2.56,a*4.368],.246,4.923,.27);
    const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a*.284);
    b.add(new T.BoxGeometry(11.51,.243,5.932),dark,[s,y+6.314,2.807*a],rot);
    for(let i=-9;i<=9;i++)b.span(steel,[s+i*.613,y+7.307,0],[s+i*.613,y+5.662,a*5.655],.062);
    lit.box(glow,[s,y+4.795,a*4.789],10.045,.064,.071);
  }
  if(top)belvedere(parent,b,lit,y);
  parent.add(new T.Mesh(b.finish(),basic),new T.Mesh(lit.finish(),lights));
}

export function alignment(){
  const g=new T.Group(),start=at(0,0);
  g.position.set(start.x,0,start.z);
  g.rotation.y=-bearing;
  return g;
}
