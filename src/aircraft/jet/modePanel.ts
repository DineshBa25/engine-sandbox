import type {DeckPrinting} from "./deckLighting";
import {turn,westbound} from "./homeCourse";
import {atBay} from "../gannet";
import {taxiLeg} from "./taxiGuide";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {canvasMap} from "../geometry";
import {feet} from "../flight";
import {circuitHeight} from "./guidance";
import type {Jet} from "./flight";
import {finish,steel,type V} from "./shape";

type Builder=ReturnType<typeof model>;
type Brush=CanvasRenderingContext2D;
const metal="#7c8794",dark="#1d242e",lamp="#96ff93";
const altitude=String(Math.round(circuitHeight*feet/100)*100).padStart(5,"0");

// The mode windows show the course, altitude and speed selected for
// the current leg. CMD and thrust mode lights require actual automatic
// control. The F/D switches can show route guidance without it.
export function modeState(s:Jet){
  const active=s.auto && !s.failed && !taxiLeg(s) && s.leg!=="Rollout" && s.leg!=="Arrived";
  const directed=!s.failed && s.fd.leg!==undefined && s.fd.on.some(Boolean) && s.landingTime<0;
  const leg=directed && !active ? s.fd.leg:s.leg;
  const armed=active || directed;
  const approach=armed && (leg==="Final" || leg==="Flare");
  const toga=armed && (leg==="Departure" || leg==="Go-around");
  const vnav=armed && !approach && !toga;
  const downwind=leg==="City" || leg==="Harbor turn";
  const east=atBay(s),enroute=leg==="Crossing" || leg==="Cruise" || leg==="Descent";
  const home=s.returning && (east || enroute);
  let heading="360",course="360";
  if(home){
    if(east && !enroute)course="270";
    if(s.z< -turn)heading=String(Math.round(360+westbound(s.z).course*180/Math.PI));
  }else if(east || enroute){
    heading=downwind ? "270":"090";course="090";
  }else if(downwind)heading="180";
  const speed=vnav ? "":String(Math.round(directed && !active ? s.fd.knots:s.referenceKnots));
  return {active,approach,toga,vnav,speed,heading,course,
    altitude:((s.gannet && !east) || home) && leg!=="Descent" ? "06000":altitude};
}

// The board coordinates are millimetres from its upper left corner.
function point(x:number,y:number,d:number):V{
  return [-15.823+d*.001,3.918+(.048-y*.001),.552-x*.001];
}
const keys=[
  [190,78,"N1"],[293,78,"SPEED"],[341,78,"LVL CHG"],[341,27,"VNAV"],
  [445,83,"HDG SEL"],[532,17,"LNAV"],[532,48,"VOR LOC"],[532,79,"APP"],
  [692,77,"ALT HLD"],[748,77,"V/S"],[881,32,"CMD A"],[939,32,"CMD B"],
  [881,60,"CWS A"],[939,60,"CWS B"]
] as const;

function hardware(b:Builder){
  for(const x of [53,242,445,622,1052]){
    const heading=x===445;
    const y=heading ? 57:68;
    const r=heading ? 10:17;
    const knob=(radius:number,depth:number,d:number,color:string)=>{
      b.addOwned(new T.CylinderGeometry(radius*.001,(radius+1)*.001,depth*.001,16)
        .rotateZ(-Math.PI/2),color,point(x,y,d));
    };
    knob(r+4,6,3,dark);
    knob(r,19,14,metal);
    knob(r-2,6,26,steel);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      b.addOwned(new T.BoxGeometry(.014,.002,.003).rotateX(a),dark,
        point(x-(r+.5)*Math.sin(a),y-(r+.5)*Math.cos(a),14));
    }
    b.box(dark,point(x,y-7,29.5),.002,.01,.003);
  }
  for(const [x,y] of keys)b.box(dark,point(x,y,4),.009,.024,.046);
  for(const x of [107,151,993]){
    b.box(dark,point(x,51,2),.005,.048,.013);
    b.addOwned(new T.CylinderGeometry(.009,.011,.009,12).rotateZ(-Math.PI/2),metal,point(x,51,7));
  }
  // Ribbed vertical speed wheel and guarded autopilot disconnect bar.
  b.box(dark,point(813,70,2),.005,.047,.041);
  b.addOwned(new T.CylinderGeometry(.019,.019,.028,16).rotateX(Math.PI/2),metal,point(813,70,2));
  for(let i=-3;i<=3;i++){
    const a=i*.38;
    b.box(dark,point(813,70+19*Math.sin(a),2+19*Math.cos(a)),.003,.002,.027);
  }
  for(const x of [862,958])b.box(dark,point(x,83,8),.017,.019,.01);
  b.box(steel,point(910,84,15),.01,.009,.099);
  for(const x of [8,1096])for(const y of [9,87]){
    b.addOwned(new T.CylinderGeometry(.004,.004,.003,8).rotateZ(-Math.PI/2),steel,point(x,y,2));
  }
}

function digits(c:Brush,x:number,y:number,value:string){
  // Seven-segment lamps avoid font differences in the numeric windows.
  c.fillStyle="#fff4db";
  for(let i=0;i<value.length;i++){
    const code=[63,6,91,79,102,109,125,7,127,111][Number(value[i])];
    const u=x+(i-(value.length-1)/2)*16;
    if(code&1)c.fillRect(u-4,y-10,8,2);
    if(code&2)c.fillRect(u+4,y-9,2,8);
    if(code&4)c.fillRect(u+4,y+1,2,8);
    if(code&8)c.fillRect(u-4,y+8,8,2);
    if(code&16)c.fillRect(u-6,y+1,2,8);
    if(code&32)c.fillRect(u-6,y-9,2,8);
    if(code&64)c.fillRect(u-4,y-1,8,2);
  }
}

export function drawModes(c:Brush,v:ReturnType<typeof modeState>){
  c.fillStyle="#414a55";c.fillRect(0,0,1104,96);
  const label=(x:number,y:number,name:string,size=10)=>{
    c.font="bold "+size+"px sans-serif";c.textAlign="center";
    c.fillStyle="#ede9d9";c.fillText(name,x,y);
  };
  c.fillStyle="#242b33";
  for(const x of [169,375,566,846,974])c.fillRect(x,3,1,90);
  const screen=(x:number,name:string,w:number,value:string)=>{
    label(x,10,name);
    c.fillStyle="#232b31";c.fillRect(x-w/2-2,12,w+4,30);
    c.fillStyle="#090d10";c.fillRect(x-w/2,14,w,26);
    digits(c,x,27,value);
  };
  for(const x of [53,1052])screen(x,"COURSE",61,v.course);
  screen(242,"IAS/MACH",86,v.speed);
  screen(445,"HEADING",70,v.heading);
  screen(622,"ALTITUDE",96,v.altitude);
  screen(774,"VERT SPEED",115,"");
  for(const x of [107,151,993]){
    label(x,12,x===151 ? "A/T ARM":"F/D",9);
    label(x,25,x===151 ? "ARM":"ON",8);
    label(x,87,"OFF",8);
  }
  label(910,12,"A/P ENGAGE");
  for(const [x,y,name] of keys){
    const lit=name==="CMD A" && v.active || name==="APP" && v.approach ||
      (name==="LNAV" || name==="VNAV") && v.vnav ||
      v.active && (name==="SPEED" && v.approach || name==="N1" && v.toga);
    c.fillStyle="#303944";c.fillRect(x-21,y-10,42,20);
    c.fillStyle=lit ? lamp:"#141b20";c.fillRect(x-13,y-8,26,4);
    label(x,y+7,name,9);
  }
}

export function modePanel(parent:T.Group,b:Builder,mat:T.Material,printed:DeckPrinting){
  hardware(b);
  // One map supplies the recessed face and all raised key caps.
  let ctx!:Brush;
  const map=canvasMap(1472,128,c=>{c.scale(4/3,4/3);ctx=c;});
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function face(x:number,y:number,w:number,h:number,d:number){
    const start=positions.length/3;
    for(const v of [y,y+h])for(const u of [x,x+w]){
      positions.push(...point(u,v,d));uv.push(u/1104,1-v/96);
    }
    indices.push(start,start+2,start+1,start+2,start+3,start+1);
  }
  face(0,0,1104,96,0);
  for(const [x,y] of keys)face(x-21,y-10,42,20,9);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  finish(parent,geometry,printed(new T.MeshBasicMaterial({map,toneMapped:false}),"mcp"),"Mode control panel");

  const lever=model();
  lever.box(steel,[.013,0,0],.027,.006,.009);
  lever.box("#ecdfba",[.029,0,0],.009,.009,.012);
  const switches=new T.InstancedMesh(lever.finish(),mat,3);
  switches.name="Flight directors and autothrottle";
  parent.add(switches);
  const matrix=new T.Matrix4();
  let previous="",last=-1;
  return (s:Jet)=>{
    const v=modeState(s);
    const bits=Number(s.fd.on[0])+2*Number(v.active)+4*Number(s.fd.on[1]);
    if(last!==bits){
      last=bits;
      for(const [index,x] of [107,151,993].entries()){
        matrix.makeRotationZ(bits & (1<<index) ? .68:-.68).setPosition(...point(x,51,10));
        switches.setMatrixAt(index,matrix);
      }
      switches.instanceMatrix.needsUpdate=true;
    }
    const key=[v.active,v.approach,v.toga,v.vnav,v.heading,v.speed,v.course,v.altitude].join("/");
    if(key===previous)return;
    previous=key;
    drawModes(ctx,v);
    map.needsUpdate=true;
  };
}
