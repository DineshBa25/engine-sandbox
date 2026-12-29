import * as T from "three";
import {canvasMap,mesh} from "../geometry";
import {bayPoint} from "../gannet";
import type {Circuit} from "./circuit";
import {b3,noseGear} from "./dimensions";
import {pivot} from "./taxiPath";

// In the curved entry the bogies and the nose do not follow the same path.
// Acquire the nose gear only once the aircraft is aligned with the stand.
export function guidance(s:Circuit){
  const offset=s.u+(noseGear-pivot)*Math.sin(s.yaw)-b3.u;
  const distance=b3.stop-s.v-(noseGear-pivot)*Math.cos(s.yaw);
  switch(s.phase){
    case "manual":case "parking":
      const aligned=Math.cos(s.yaw)<=-.99999;
      if(s.manual){
        if(!s.approachingStand)return "";
        if(s.taxiOption?.phase==="parked")return "STOP";
      }else if(!aligned)return "A380";
      if(distance<-.2)return "TOO FAR";
      if(Math.abs(offset)>.4)return offset>0 ? "RIGHT":"LEFT";
      if(!aligned)return "A380";
      if(distance<.08)return "STOP";
      return (distance>15 ? Math.ceil(distance).toFixed(0):distance.toFixed(1))+" M";
    case "parked":return s.timer<2 ? "STOP":"OK";
    case "shutdown":return "OK";
    case "off":return "PARKED";
    case "bridges":case "boarding":return "WAIT";
    case "complete":case "docked":return "ON STAND";
    case "clear":return "CLEAR";
    case "push":return "TOW";
    default:return "";
  }
}

export function dockingBoard(world:T.Group){
  const map=canvasMap(672,288,()=>{});
  const pen=map.image.getContext("2d")!;
  const [x,z]=bayPoint(b3.u,325.09);
  const face=mesh(world,new T.PlaneGeometry(6.02,2.67),new T.MeshBasicMaterial({map,toneMapped:false}),[x,6.6,z]);
  face.rotation.y=-Math.PI/2;
  face.name="B3 · nose gear guidance";
  let last="";
  return (s:Circuit)=>{
    const message=guidance(s);
    face.visible=!!message;
    if(!message || last===message)return;
    last=message;
    const yellow="#ffca47",green="#71ffb5";
    const stop=message==="STOP" || message==="TOO FAR";
    function label(text:string,x:number,y:number,size:number,color:string,w:number){
      pen.font="bold "+size+"px monospace";
      pen.fillStyle=color;pen.textAlign="center";pen.textBaseline="middle";
      pen.fillText(text,x,y,w);
    }
    pen.fillStyle="#101824";pen.fillRect(0,0,672,288);
    pen.fillStyle=yellow;pen.fillRect(9,9,177,270);
    label("B3",97,151,133,"#17212e",155);
    pen.fillStyle="#060b0f";pen.fillRect(196,9,465,270);
    label("A380",391,51,51,"#fff3bd",401);
    const col=stop ? "#ff443a":message==="OK" || message==="ON STAND" ? green:yellow;
    const closing=message.endsWith(" M");
    label(message==="A380" ? "ALIGN":message,391,151,99,col,357);
    const segments=closing ? Math.min(15,Math.ceil(parseFloat(message))):0;
    for(let k=0;k<15;k++){
      pen.fillStyle=closing ? k<segments ? yellow:"#29323a":col;
      pen.fillRect(211+k*24,227,19,21);
    }
    map.needsUpdate=true;
  };
}
