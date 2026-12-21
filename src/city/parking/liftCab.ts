import * as T from "three";
import {slidingDoors} from "./slidingDoors";
import {cab} from "./cabPlan";
import {charcoal,gold,ivory,type Kit} from "./kit";
import {floorName,liftLevels} from "./sites";
import {zone} from "./murals";

const shadow="#101a21",brass="#f1ce89",walnut="#754034";

function cabin({b,lit,level,sign,g}:Kit,u:number,v:number) {
  const [,sky,,middle,ink]=zone(level);
  const name=g.private ? "MOTOR GALLERY":g.name.toUpperCase();
  const back=v+1.5;
  b.box(walnut,[u,1.31,back+.075],2.34,2.62,.15);
  b.box(ink,[u,1.62,back-.01],1.858,1.74,.04);
  b.box(gold,[u,1.779,back-.042],1.797,.606,.037);
  b.box(shadow,[u,1.779,back-.066],1.772,.576,.028);
  sign(u,1.779,back-.084,1.728,.54,Math.PI,"","",sky,level);
  sign(u,1.287,back-.055,1.089,.263,Math.PI,name,"",sky);
  b.box(brass,[u,.94,back-.11],2.046,.051,.042);
  b.box(middle,[u,.47,back-.025],1.85,.55,.054);
  b.box("#deccb0",[u,.015,v+.795],2.29,.03,1.43);
  b.box(ink,[u,.032,v+.821],1.982,.009,1.065);
  b.box(brass,[u,.038,v+.821],1.848,.007,.916);
  b.box("#ede2cd",[u,.044,v+.821],1.81,.008,.88);
  for(const s of [-1,1]){
    b.box(walnut,[u+s*1.367,1.304,v+.887],.486,2.608,1.455);
    b.box(brass,[u+s*1.04,.94,v+.824],.048,.054,1.114);
    for(const t of [.314,.629,.961,1.275]){
      b.box("#4a2b27",[u+s*1.119,1.27,v+t],.015,2.5,.016);
      b.box(gold,[u+s*1.108,.935,v+t],.125,.026,.023);
    }
    b.box(gold,[u+s*.994,1.34,back-.068],.099,2.48,.116);
    lit.box(ivory,[u+s*.994,1.34,back-.132],.059,2.43,.013);
    b.box(gold,[u+s*.96,1.31,v+.185],.356,2.62,.073);
    lit.box("#ffe3a9",[u+s*.974,1.31,v+.225],.045,2.43,.012);
  }
  b.box(charcoal,[u,2.58,v+.778],2.36,.107,1.55);
  lit.box(ivory,[u,2.52,v+.865],1.883,.02,1.016);
  b.box(ink,[u,2.501,v+.865],1.731,.029,.888);
  for(let i=-4;i<=4;i++)b.box(gold,[u+i*.184,2.48,v+.865],.038,.014,.782);
  // Passenger console, with the current landing lit in the stack.
  const extra=Math.max(0,Math.floor(liftLevels(g)/2)-4)*.108;
  b.box(brass,[u-1.097,1.325-extra/2,v+.686],.074,.858+extra,.401);
  b.box(shadow,[u-1.058,1.325-extra/2,v+.686],.02,.812+extra,.36);
  sign(u-1.043,1.625,v+.686,.319,.121,Math.PI/2,floorName(g,level),"",sky);
  for(let n=0;n<=liftLevels(g);n++){
    const y=1.475-Math.floor(n/2)*.108,z=v+.686+(n%2===0 ? .073:-.073);
    b.add(new T.CylinderGeometry(.043,.043,.018,12).rotateZ(Math.PI/2),brass,[u-1.041,y,z]);
    const dot=new T.CylinderGeometry(.031,.031,.011,12).rotateZ(Math.PI/2);
    if(n===level)lit.add(dot,"#95ffcb",[u-1.028,y,z]);
    else b.add(dot,charcoal,[u-1.028,y,z]);
  }
}

export function liftCab(k:Kit) {
  const {b,lit,level,g}=k,{u,v}=cab(g);
  const floor=floorName(g,level);
  const label=g.private ? "G   FOYER    /    B2   SPA":g.above ? "STREET   /   PARK":"STREET   /   LOBBY";
  b.box(charcoal,[u,3.383,v+.98],3.22,1.634,2.04);
  b.box(shadow,[u,3.093,v-.064],2.874,.811,.072);
  b.box(brass,[u,2.627,v-.045],2.56,.066,.074);
  b.box(gold,[u,.021,v+.098],1.6,.039,.231);
  for(const s of [-1,1]){
    if(g.private)b.box(charcoal,[u+s*3.168,2.1,v+1],3.114,4.2,2);
    b.box(charcoal,[u+s*1.195,1.284,v-.024],.83,2.568,.087);
    b.box("#15232b",[u+s*1.568,1.288,v+.1],.084,2.576,.2);
    for(let i=0;i<5;i++)b.box("#4d4941",[u+s*(1.257+.063*i),1.284,v-.078],.034,2.568,.043);
    b.box(gold,[u+s*.822,1.304,v-.061],.084,2.608,.046);
    lit.box(ivory,[u+s*.903,1.303,v-.077],.021,2.599,.024);
    b.box(g.accent,[u+s*1.499,3.131,v-.063],.036,.807,.064);
  }
  b.box(gold,[u-1.086,1.27,v-.078],.191,.379,.083);
  b.box(shadow,[u-1.086,1.27,v-.125],.153,.335,.024);
  const lamp=k.lamp([u-1.086,1.27,v-.147],[.085,.108,.023],"#ffcb76");
  const display=k.board(u,3.091,v-.107,2.762,.685,Math.PI,[
    {title:floor+"    /    LIFT",line:label,tone:g.accent},
    {title:floor+"    /    WELCOME",line:label,tone:"#7bf6c1"},
  ]);
  cabin(k,u,v);
  return slidingDoors(k.root,u,v,open=>{
    display(open ? 1:0);
    lamp(open ? "#89ffb7":"#ffcb76");
  });
}
