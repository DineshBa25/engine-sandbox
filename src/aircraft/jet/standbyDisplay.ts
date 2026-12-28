import * as T from "three";
import {model} from "../../city/harbor/model";
import {degrees} from "../flight";
import {canvasMap} from "../geometry";
import {clamp,rad} from "./engines";
import type {Jet} from "./flight";
import {amber,green,ink,label,line,rose,white,type Brush} from "./glass";
import {finish,ringX,shadow,steel,type V} from "./shape";
import {standbyData,type StandbyControl} from "./standby";

// Integrated standby flight display. Coordinates in the instrument
// face are also the active areas projected from a tap on the panel.
const width=.083,span=.1865,centre=.062,front=.034,pixel=width/320;
const at=(u:number,v:number,x=front):V=>[x,centre+(160-v)*pixel,span+(160-u)*pixel];
export function pickStandby(board:T.Group,ray:T.Ray):StandbyControl|"glass"|undefined{
  const local=ray.clone().applyMatrix4(board.matrixWorld.clone().invert());
  if(local.direction.x>=0 || local.origin.x<=front)return;
  const p=local.at((front-local.origin.x)/local.direction.x,new T.Vector3());
  const u=160+(span-p.z)/pixel,v=160+(centre-p.y)/pixel;
  if(u< -6 || u>326 || v< -6 || v>326)return;
  if(v<57)return u<160 ? "approach":"units";
  if(v>=253){
    if(u<177)return "reset";
    return u<220 ? "decrease":u>286 ? "increase":"standard";
  }
  if(u<60)return v<151 ? "brighter":"dimmer";
  return "glass";
}

function deviation(c:Brush,value:number|undefined,vertical=false){
  c.save();
  if(vertical)c.rotate(-Math.PI/2);
  for(let i=-2;i<=2;i++){
    c.beginPath();c.arc(i*22,62,2.6,0,2*Math.PI);
    c.strokeStyle=white;c.lineWidth=1.4;c.stroke();
  }
  if(value!==undefined){
    c.translate(clamp(value,-1,1)*44,62);
    c.beginPath();c.moveTo(0,-7);c.lineTo(5,0);c.lineTo(0,7);c.lineTo(-5,0);c.closePath();
    c.fillStyle=rose;c.fill();
  }
  c.restore();
}

function standbyHorizon(c:Brush,s:Jet,data:ReturnType<typeof standbyData>){
  if(data.aligning){
    label(c,"ATT "+data.aligning+"s",152,158,19,amber);
    return;
  }
  c.save();
  c.translate(152,151);
  c.beginPath();c.rect(-68,-82,136,159);c.clip();
  const pitch=s.pitch*degrees;
  c.save();
  c.rotate(-s.bank);
  c.translate(0,pitch*3.55);
  c.fillStyle="#1586cf";c.fillRect(-400,-700,800,700);
  c.fillStyle="#99532d";c.fillRect(-400,0,800,700);
  line(c,-180,0,180,0);
  for(let i=-60;i<=60;i+=2.5){
    if(!i || Math.abs(i-pitch)>14)continue;
    const y=-i*3.55,w=i%10===0 ? 22:i%5===0 ? 12:6;
    line(c,-w,y,w,y,white,1.6);
    if(w===22)for(const side of [-1,1])label(c,String(Math.abs(i)),33*side,y+4,12);
  }
  c.restore();
  for(const bank of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){
    c.save();c.rotate(bank*rad);
    line(c,0,-70,0,bank%30===0 ? -60:-65,white,bank%30===0 ? 2.6:1.4);
    c.restore();
  }
  c.save();c.rotate(-s.bank);
  c.beginPath();c.moveTo(0,-59);c.lineTo(6,-48);c.lineTo(-6,-48);c.closePath();
  c.fillStyle=white;c.fill();
  const slip=clamp(s.slip*degrees*1.9,-24,24);
  line(c,slip-6,-44,slip+6,-44,white,3.5);
  if(Math.abs(pitch)>30){
    const d=Math.sign(pitch);
    for(const side of [-1,1])line(c,32*side,14*d,0,41*d,"#ff332b",6);
  }
  c.restore();
  for(const side of [-1,1]){
    for(const [colour,w] of [[white,7],[ink,4]] as const){
      c.beginPath();c.moveTo(49*side,0);c.lineTo(21*side,0);c.lineTo(21*side,9);
      c.strokeStyle=colour;c.lineWidth=w;c.stroke();
    }
  }
  c.fillStyle=ink;c.fillRect(-4,-4,8,8);
  c.strokeStyle=white;c.lineWidth=1.5;c.strokeRect(-4,-4,8,8);
  if(s.standby.mode)deviation(c,data.loc);
  if(s.standby.mode==="APP")deviation(c,data.glide,true);
  c.restore();
}

function tape(c:Brush,value:number|undefined,speed:boolean){
  const x=speed ? 46:220,w=speed ? 38:54,delta=speed ? 10:100;
  c.save();
  c.beginPath();c.rect(x,70,w,159);c.clip();
  c.fillStyle="#465360";c.fillRect(x,70,w,159);
  const v=Math.max(speed ? 30:-25000,value??30);
  for(let k=Math.floor(v/delta)-6;k<=Math.ceil(v/delta)+6;k++){
    const n=k*delta,y=151+(v-n)/delta*16;
    if(speed && n<30)continue;
    if(k%2===0)label(c,String(n),x+w/2+(speed ? -3:4),y+4,13);
    line(c,speed ? 78:220,y,speed ? 84:226,y,white,1.5);
  }
  c.restore();
  c.fillStyle=ink;c.fillRect(x,139,w,24);
  c.strokeStyle=white;c.lineWidth=1.7;c.strokeRect(x,139,w,24);
  label(c,value===undefined ? "– –":String(value),x+w/2,157,speed ? 18:16);
}

function draw(c:Brush,s:Jet,data:ReturnType<typeof standbyData>){
  c.fillStyle=ink;c.fillRect(46,45,228,211);
  standbyHorizon(c,s,data);
  tape(c,data.speed,true);tape(c,data.altitude,false);
  label(c,s.standby.mode,84,63,16,green);
  label(c,data.setting,220,63,16,green);
  for(let n=-4;n<=4;n++){
    const d=Math.round(data.heading/10)*10+n*10;
    const x=152+(d-data.heading)*2.5;
    if(x<56 || x>264)continue;
    line(c,x,231,x,236);
    if(d%30===0)label(c,String((d+360)%360/10).padStart(2,"0"),x,250,12);
  }
  c.fillStyle=ink;c.fillRect(130,230,44,24);
  c.strokeStyle=white;c.strokeRect(130,230,44,24);
  label(c,String(data.heading).padStart(3,"0"),152,248,17);
  c.fillStyle="rgba(0,0,0,"+(.075*(10-s.standby.brightness))+")";c.fillRect(46,45,228,211);
}

type Builder=ReturnType<typeof model>;
export function standbyDisplay(board:T.Group,b:Builder,mat:T.Material){
  const dark="#141c27",caseColour="#374450";
  const buttons=[[89,21,86,32,"APP"],[224,21,90,32,"HP/IN"],[22,102,33,50,"+"],
    [22,201,33,50,"−"],[125,287,78,37,"RST"]] as const;
  b.box(dark,at(160,160,.014),.028,width+.003,width+.003);
  b.box(caseColour,at(160,160,.029),.009,width,width);
  b.box(dark,at(160,151,.033),.004,.057,.062);
  for(const u of [16,304])for(const v of [16,304]){
    b.addOwned(new T.CylinderGeometry(.002,.0023,.001,10).rotateZ(Math.PI/2),steel,at(u,v));
    b.box(shadow,at(u,v,.03465),.0004,.00062,.0026);
  }
  for(const [u,v,w,h] of buttons){
    b.box(dark,at(u,v,.034),.004,h*pixel,w*pixel);
  }
  b.addOwned(ringX(.0024,.0006,16),steel,at(296,72,.03375));
  b.addOwned(ringX(.0066,.0009,24),shadow,at(255,288,.034));
  const knob=model();
  knob.addOwned(new T.CylinderGeometry(.0052,.0056,.006,20).rotateZ(-Math.PI/2),dark,[0,0,0]);
  for(let j=0;j<16;j++){
    const theta=j*Math.PI/8;
    knob.box("#576370",[0,.0054*Math.cos(theta),.0054*Math.sin(theta)],.005,.0009,.0009);
  }
  knob.box("#e6e9df",[.0032,.003,0],.00055,.0028,.0008);
  const baro=finish(board,knob.finish(),mat,"Standby barometric selector");
  baro.position.set(...at(255,288,.0375));
  let pen!:Brush;
  const map=canvasMap(320,320,c=>{
    pen=c;
    c.fillStyle="#35404e";c.fillRect(0,0,320,320);
    c.fillStyle="#101721";c.fillRect(41,40,238,221);
    for(const [u,v,w,h,text] of buttons){
      c.fillStyle="#10161e";c.fillRect(u-w/2,v-h/2,w,h);
      label(c,text,u,v+7,w===33 ? 25:18);
    }
    label(c,"ATT",58,293,17);label(c,"BARO",200,291,15);
    label(c,"−",200,311,18);label(c,"+",293,293,16);
    c.fillStyle=ink;c.beginPath();c.arc(296,72,7,0,2*Math.PI);c.fill();
  });
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function face(x:number,u:number,v:number,w:number,h:number){
    const k=positions.length/3;
    for(const j of [v-h/2,v+h/2])for(const i of [u-w/2,u+w/2]){
      positions.push(...at(i,j,x));uv.push(i/320,1-j/320);
    }
    indices.push(k,k+2,k+1,k+2,k+3,k+1);
  }
  face(.03356,160,160,320,320);
  face(.0351,160,150.5,232,215);
  for(const [u,v,w,h] of buttons)
    face(.0361,u,v,w,h);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const mesh=finish(board,geometry,new T.MeshBasicMaterial({map,toneMapped:false}),"Integrated standby flight display");
  mesh.castShadow=mesh.receiveShadow=false;
  let last=-1,previous:Jet|undefined,revision=-1;
  return (s:Jet)=>{
    const a=s.standby;
    if(previous===s && revision===a.revision && (s.elapsed-last<.068 || s.start==="hangar" && last>=a.until))return;
    previous=s;last=s.elapsed;revision=a.revision;
    baro.rotation.x=-a.clicks*Math.PI/12;
    draw(pen,s,standbyData(s));
    map.needsUpdate=true;
  };
}
