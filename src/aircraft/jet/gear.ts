import * as T from "three";
import {model} from "../../city/harbor/model";
import {alloy,finish,place,steel,shadow,tire,silver,paint} from "./shape";
import type {Jet} from "./flight";

function wheel(nose:boolean,lite:boolean){
  const b=model();
  b.add(new T.LatheGeometry([[.481,-.291],[.641,-.326],[.878,-.315],[.983,-.22],
    [1,-.141],[1,.141],[.983,.22],[.878,.315],[.641,.326],[.481,.291]]
    .map(([r,y])=>new T.Vector2(r,y)),lite ? 16:34).rotateX(Math.PI/2),tire,[0,0,0]);
  b.add(new T.CylinderGeometry(.485,.485,.599,22).rotateX(Math.PI/2),shadow,[0,0,0]);
  for(const d of [-1,1]){
    b.add(new T.TorusGeometry(.454,.042,5,26),steel,[0,0,.304*d]);
    b.add(new T.CylinderGeometry(.346,.371,.057,22).rotateX(Math.PI/2),silver,[0,0,.309*d]);
    b.add(new T.CylinderGeometry(.139,.149,.088,20).rotateX(Math.PI/2),steel,[0,0,.335*d]);
    if(lite)continue;
    for(const r of [.532,.764,.852])b.add(new T.TorusGeometry(r,.014,4,28),"#262e39",[0,0,.318*d]);
    for(let j=0;j<10;j++){
      const a=j*Math.PI*.2;
      b.add(new T.CylinderGeometry(.064,.064,.033,8).rotateX(Math.PI/2),shadow,[.252*Math.cos(a),.252*Math.sin(a),.343*d]);
    }
    b.box(paint,[.583,.147,.331*d],.138,.057,.013);
  }
  const r=nose ? .343:.57;
  return b.finish().scale(r,r,r);
}

export function landingGear(parent:T.Group,lite=false){
  const material=alloy(.547,.241);
  const main=wheel(false,lite),front=wheel(true,lite);
  const legs=[-1,0,1].map(side=>{
    const nose=side===0,r=nose ? .343:.57;
    const h=nose ? 1.777:2.211;
    const pivot=place(parent,[nose ? -13.93:1.67,h,side*2.855],nose ? "Nose gear":"Main bogie");
    const strut=place(pivot,[0,r-h,0]);
    const b=model(),l=h-r;
    const rod=(y:number,radius:number,len:number,colour:string)=>{
      b.add(new T.CylinderGeometry(radius,radius,len,14),colour,[0,y,0]);
    };
    rod(l*.461,.07,l*.952,"#e1edf9");
    rod(l*.781,nose ? .093:.134,l*.58,steel);
    for(const y of [.18,.519,.61,.893])rod(l*y,nose ? .111:.144,.058,silver);
    b.add(new T.CylinderGeometry(r*.214,r*.218,r*1.107,14).rotateX(Math.PI/2),steel,[0,0,0]);
    b.span(shadow,[-.087,l*.086,0],[-.299,l*.384,0],.047);
    b.span(steel,[-.299,l*.384,0],[-.099,l*.597,0],.046);
    if(!nose){
      b.span(steel,[0,l*.247,0],[.011,l,-side*.967],.109);
      b.span(silver,[0,l*.26,0],[-.848,l*.994,-.174*side],.09);
      b.box("#a4b2bb",[0,l*.691,side*.359],.769,.99,.061);
      b.box(shadow,[0,l*.689,side*.312],.509,.749,.019);
    }else for(const d of [-1,1]){
      b.box(paint,[.199,l*.821,d*.297],.915,.43,.039);
      b.span(steel,[.018,l*.442,d*.075],[.916,l,d*.141],.069);
      b.add(new T.CylinderGeometry(.073,.069,.099,14).rotateZ(Math.PI/2),silver,[-.115,l*.488,d*.097]);
    }
    finish(strut,b.finish(),material);
    const tires=[-1,1].map(d=>{
      const obj=finish(strut,nose ? front:main,material,"Tire");
      obj.position.z=d*r*.43;
      return obj;
    });
    return (s:Jet)=>{
      pivot.visible=s.gear>.046;
      pivot.position.y=h+s.compression;
      const folded=(1-s.gear)*Math.PI*.5;
      pivot.rotation.set(folded*side,0,nose ? -folded:0);
      pivot.position.y+=.491*(1-s.gear);
      strut.rotation.y=nose ? -s.steer:0;
      for(const t of tires)t.rotation.z=s.groundRoll/r;
    };
  });
  return (s:Jet)=>legs.forEach(update=>update(s));
}
