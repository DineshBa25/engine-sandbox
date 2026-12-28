import * as T from "three";
import {model} from "../../city/harbor/model";
import {canvasMap} from "../geometry";
import {finish} from "./shape";
import {hardware,height,overheadPlate,width} from "./lightBoard";
import {automaticWiper,stops,type WiperStop} from "./windshield";
import type {Jet} from "./flight";

const centre=[286,1154],axisY=278,unit=width/1440;
const angle=(i:number)=>(i-1.5)*Math.PI/4;
function dial(c:CanvasRenderingContext2D,i:number,mode:WiperStop,manual:boolean){
  const ink="#fff1d5",active=manual ? "#ffbf65":"#8dffcf";
  c.save();
  c.translate(centre[i],axisY);
  c.textAlign="center";
  c.lineWidth=4;c.strokeStyle=manual ? active:"#b0b9bc";
  c.strokeRect(-278,-270,556,464);
  c.fillStyle=active;c.font="bold 53px monospace";
  c.fillText((i ? "R":"L")+" WIPER",0,171);
  c.fillStyle="#0e1620";
  c.beginPath();c.arc(0,0,97,0,2*Math.PI);c.fill();
  for(const [k,stop] of stops.entries()){
    const a=angle(k),x=Math.sin(a),y=-Math.cos(a);
    const colour=mode===stop ? active:ink;
    c.strokeStyle=colour;
    c.lineWidth=mode===stop ? 13:6;
    c.beginPath();c.moveTo(97*x,97*y);c.lineTo(134*x,134*y);c.stroke();
    c.font="bold 50px monospace";
    c.fillStyle=colour;
    c.fillText(stop.toUpperCase(),211*x,210*y+16,138);
  }
  c.restore();
}
function probeHeat(c:CanvasRenderingContext2D){
  c.fillStyle="#303b49";c.fillRect(0,0,1440,480);
  c.fillStyle="#455364";
  c.fillRect(572,0,296,480);
  c.textAlign="center";c.font="bold 34px monospace";c.fillStyle="#fff1d5";
  c.fillText("PROBE HEAT",720,64);
  c.fillText("OFF",720,208);c.fillText("ON",720,339);
  for(const x of [640,800]){
    c.fillText(x===640 ? "A":"B",x,143);
    c.fillStyle="#17202c";c.fillRect(x-26,178,52,170);
    c.fillStyle="#fff1d5";
    c.strokeStyle="#1c2b37";c.lineWidth=4;
    for(const y of [27,453]){
      c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.stroke();
      c.fillRect(x-8,y-2,16,4);
    }
  }
}

export function wiperBoard(root:T.Group){
  const panel=overheadPlate(root,-14.682,"windshield wipers");
  const map=canvasMap(1440,480,()=>{}),ctx=map.image.getContext("2d")!;
  finish(panel,new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,toneMapped:false}),"Wiper selector plate");
  const mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const collar=model(),lever=model();
  const drum=(r:number,h:number,n=24)=>new T.CylinderGeometry(r,r,h,n).rotateX(Math.PI/2);
  const y=(240-axisY)*unit;
  for(const side of [-1,1]){
    const x=side*80*unit;
    collar.addOwned(drum(.013,.005,6),"#bccad1",[x,0,.004]);
    collar.addOwned(drum(.006,.02,12),"#738390",[x,0,.016]);
    collar.addOwned(drum(.009,.012,12),"#e1ddcb",[x,0,.029]);
  }
  lever.addOwned(drum(.034,.014),"#19222e",[0,0,.007]);
  lever.addOwned(drum(.032,.01),"#47505c",[0,0,.016]);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    lever.addOwned(drum(.003,.013,6),"#2b3948",[.031*Math.cos(a),.031*Math.sin(a),.013]);
  }
  lever.box("#101822",[0,0,.026],.031,.064,.012);
  lever.box("#ece9d9",[0,.007,.033],.023,.061,.011);
  lever.box("#202836",[0,.015,.039],.006,.042,.002);
  const handle=hardware(lever);
  const knobs=centre.map((cx,i)=>{
    const x=(cx-720)*unit;
    collar.addOwned(drum(.041,.004,32),"#8493a0",[x,y,.003]);
    collar.addOwned(drum(.038,.005,32),"#16202b",[x,y,.007]);
    const knob=finish(panel,handle,mat,(i ? "Right":"Left")+" wiper selector");
    knob.position.set(x,y,.009);
    return knob;
  });
  finish(panel,hardware(collar),mat,"Selector rings and probe heat switches");
  let previousAuto:WiperStop|undefined,previousLeft:WiperStop|undefined,previousRight:WiperStop|undefined;
  function update(s:Jet,rain:number){
    const auto=automaticWiper(rain),{left,right}=s.wipers;
    if(previousAuto===auto && previousLeft===left && previousRight===right)return;
    previousAuto=auto;previousLeft=left;previousRight=right;
    probeHeat(ctx);
    for(const [i,selected] of [left,right].entries()){
      const mode=selected??auto;
      dial(ctx,i,mode,selected!==undefined);
      knobs[i].rotation.z=-angle(stops.indexOf(mode));
    }
    map.needsUpdate=true;
  }
  return {panel,update};
}
