import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {model} from "../../city/harbor/model";
import {canvasMap,mesh} from "../geometry";
import {place,type V} from "../jet/shape";
import {instruments,readings} from "./instruments";
import type {Circuit} from "./circuit";

export const fascia="#566579",edge="#8794a2",rubber="#161d28",trim="#263244",ivory="#dadad2";
type Batch=ReturnType<typeof model>;
export function round(b:Batch,paint:string,at:V,size:V,r=.004){
  b.addOwned(new RoundedBoxGeometry(...size,1,r),paint,at);
}
export function knob(b:Batch,x:number,y:number,z:number,r:number){
  b.addOwned(new T.CylinderGeometry(r*1.18,r*1.18,.008,16).rotateX(Math.PI/2),rubber,[x,y,z]);
  b.addOwned(new T.CylinderGeometry(r*.83,r,.022,16).rotateX(Math.PI/2),ivory,[x,y,z+.014]);
  b.box(trim,[x,y+r*.45,z+.026],.002,r,.001);
}

function guidance(root:T.Group,b:Batch){
  const map=canvasMap(1472,160,()=>{});
  const c=map.image.getContext("2d")!;
  const legends=new T.MeshBasicMaterial({map,toneMapped:false});
  const strip=mesh(root,new T.PlaneGeometry(1.288,.14),legends,[0,-.294,-.678]);
  strip.name="Guidance and EFIS";
  round(b,rubber,[0,-.29,-.746],[1.33,.158,.133],.014);
  const labels=["QNH","MODE","RANGE","SPD","HDG","ALT","V/S","RANGE","MODE","QNH"];
  for(let i=0;i<labels.length;i++){
    const x=(i-4.5)*.1288;
    knob(b,x,-.327,-.677,.02);
    for(const sign of [-1,1]){
      b.box(rubber,[x+sign*.043,-.327,-.673],.026,.027,.012);
      b.box(edge,[x+sign*.043,-.327,-.666],.02,.021,.005);
      b.box(trim,[x+sign*.043,-.327,-.662],.016,.003,.004);
    }
  }
  let key="";
  return (s:Circuit,night:number)=>{
    legends.color.setScalar(1-.2*night);
    const {knots,feet,heading,fpm}=readings(s);
    const range=s.height>90 ? "8":s.height>0 || s.speed>31 ? "2":"0.5";
    const fields=["1013","NAV",range,String(knots).padStart(3,"0"),heading,
      String(feet).padStart(5,"0"),(fpm>0 ? "+":"")+fpm,range,"NAV","1013"];
    const next=fields.join(":");
    if(next===key)return;
    key=next;
    c.fillStyle="#3b4758";c.fillRect(0,0,1472,160);
    c.textAlign="center";c.textBaseline="middle";
    labels.forEach((label,i)=>{
      const x=(i+.5)*147.2;
      c.fillStyle="#1a2432";c.fillRect(x-73,0,2,160);
      c.fillStyle="#e0e6e3";c.font="bold 18px sans-serif";c.fillText(label,x,17);
      c.fillStyle="#10161c";c.fillRect(x-57,32,114,41);
      c.font="bold 32px monospace";c.fillStyle="#ffdf9a";c.fillText(fields[i],x,54);
      for(let k=-4;k<=4;k++){
        c.fillStyle="#b4bfd2";c.fillRect(x+Math.sin(k*.48)*32,117-Math.cos(k*.48)*32,2,4);
      }
    });
    map.needsUpdate=true;
  };
}

export function panel(parent:T.Object3D,paint:T.Material){
  const root=place(parent,[0,0,0],"Flight instruments");
  const b=model(),live=guidance(root,b),pages=instruments();
  round(b,"#354150",[0,-.216,-.755],[1.722,.033,.253],.016);
  round(b,rubber,[0,-.227,-.648],[1.73,.03,.034],.015);
  b.box(trim,[0,-.209,-.638],1.71,.006,.009);
  for(const side of [-1,1]){
    const x=side*.737;
    b.box(fascia,[x,-.291,-.775],.146,.132,.165);
    for(let k=0;k<2;k++)for(let j=0;j<2;j++){
      const at=x+(k-.5)*.062,y=-.27-j*.049;
      b.box(rubber,[at,y,-.686],.054,.041,.019);
      b.box(j ? trim:k ? "#ec9b44":"#a93b39",[at,y,-.675],.044,.027,.006);
    }
    b.box(fascia,[side*.49,-.199,-.768],.247,.006,.121);
    for(let i=0;i<8;i++)b.box(rubber,[side*.49,-.195,-.818+i*.014],.232,.004,.01);
    for(const x of [.081,.756])b.box(trim,[side*x,-.199,-.758],.004,.003,.198);
  }
  mesh(root,b.finish(),paint);

  // The 6 by 8 inch active areas are separate from their bezels. A common
  // tilted surface keeps each inset display and its adjacent keys coplanar.
  const face=place(root,[0,-.478,-.814]);
  face.rotation.x=-.19;
  round(b,fascia,[0,-.021,-.108],[1.699,.322,.157],.034);
  round(b,fascia,[0,-.233,-.086],[.897,.326,.11],.026);
  const screens:T.Mesh[]=[];
  function display(x:number,y:number,index:number,name:string){
    round(b,trim,[x,y,-.024],[.199,.237,.064],.011);
    b.box(rubber,[x,y,.007],.167,.218,.009);
    for(const sign of [-1,1]){
      for(const k of [-1,1])b.addOwned(new T.CylinderGeometry(.003,.003,.003,6).rotateX(Math.PI/2),
        edge,[x+sign*.09,y+k*.109,.009]);
      for(let j=0;j<7;j++)b.box(edge,[x+sign*.09,y+(j-3)*.027,.01],.009,.014,.005);
    }
    const screen=mesh(face,new T.PlaneGeometry(.1524,.2032),pages.screens[index].material,[x,y,.012]);
    screen.name=name;
    screens.push(screen);
  }
  display(0,0,2,"Four engines");
  display(0,-.247,4,"Wheels and flight controls");
  for(const side of [-1,1]){
    display(side*.524,0,0,"Primary flight");
    display(side*.297,0,1,"Navigation");
    if(side<0)display(side*.297,-.247,3,"Flight plan");
    else display(side*.297,-.247,5,"Fuel");
    for(const column of [.15,.715]){
      for(let j=0;j<4;j++){
        const y=.08-j*.051;
        b.box(rubber,[column*side,y,-.014],.076,.044,.034);
        for(const k of [-1,1]){
          const x=column*side+k*.018;
          b.box(trim,[x,y,.008],.031,.033,.014);
          b.box(j===0 ? "#79bdab":edge,[x,y+.006,.016],.019,.004,.003);
        }
      }
      knob(b,column*side,-.115,.002,.017);
    }
    for(let j=0;j<2;j++)knob(b,side*(.125+j*.048),-.327,-.026,.012);
    for(const k of [-1,1])for(let j=0;j<8;j++)b.box(rubber,[side*.524+k*.04,-.149-j*.004,-.027],.065,.002,.003);
  }
  b.box(rubber,[.152,-.219,-.021],.03,.118,.022);
  const handle=model();
  handle.box(edge,[0,0,.03],.013,.013,.073);
  handle.addOwned(new T.CylinderGeometry(.022,.022,.027,16).rotateZ(Math.PI/2),ivory,[0,0,.072]);
  const gear=mesh(face,handle.finish(),paint,[.152,-.219,-.01]);
  mesh(face,b.finish(),paint);
  const fuel=screens.find(screen=>screen.name==="Fuel")!;
  return {screens,fuel,update(s:Circuit,night:number){
    gear.position.y=-.177-.085*s.gear;
    pages.update(s,night);
    live(s,night);
  }};
}
