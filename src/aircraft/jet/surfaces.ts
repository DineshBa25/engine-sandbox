import type {FlapView} from "./views";
import {fuselageWidth} from "./body";
import {lightReceiver} from "./exteriorLights";
import {lightHousings} from "./wingLights";
import {winglet} from "./winglet";
import {leadingPaint,wingPaint} from "./wingPaint";
import {wingSpar} from "./flex";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {tailArt} from "./livery";
import {alloy,coat,ellipse,finish,paint,place,steel,wing} from "./shape";
import {rad as radians} from "./engines";
import type {Jet} from "./flight";
import {leadingEdge} from "./leadingEdge";
import {between,boxMarkings,main,section,skin,trailingEdge,type Station} from "./wing";

const fin:Station[]=[[0,5.072,8.982,19.974,.591],[0,5.674,11.995,19.981,.55],
  [0,6.021,12.755,19.984,.521],[0,12.437,17.513,20.296,.23],[0,12.546,17.727,20.29,.165]];
const tail:Station[]=[[.51,4.391,13.836,18.462,.566],[1.41,4.485,14.521,18.741,.478],
  [6.811,5.263,17.927,19.822,.168],[7.16,5.336,18.304,19.784,.107],[7.174,5.353,18.43,19.66,.053]];

// Terminate the fixed tail skin in the gap between the liner and the
// pressure vessel. Each chord sample intersects the loft at its own
// span. The upper and lower surfaces meet the same original outer foil.
export function stabilizerSkin(side:number){
  const rows=tail.map(()=>[] as ReturnType<typeof section>[]);
  for(let i=0;i<=44;i++){
    const u=.724*(.5-.5*Math.cos(i*Math.PI/22)),upper=i<22 ? 1:-1;
    const at=(station:number)=>{
      const k=Math.min(1,Math.floor(station));
      return section(between(tail[k],tail[k+1],station-k),u,upper,false,side);
    };
    let low=0,high=2;
    for(let n=0;n<17;n++){
      const t=(low+high)/2,[x,y,z]=at(t);
      if(Math.abs(z)<fuselageWidth(x,y)-.03)low=t;
      else high=t;
    }
    rows[0].push(at(high));
    rows[1].push(at(Math.max(1,high+.003)));
    for(let k=2;k<tail.length;k++)rows[k].push(section(tail[k],u,upper,false,side));
  }
  return loft(rows,undefined,side>0);
}

function vertical(parent:T.Group){
  const map=tailArt();
  const m=coat(paint);
  m.map=map;
  // Cut both halves at the same hinge rather than rotating a second
  // rudder through an intact fin. Keep the livery continuous at neutral.
  const pivot=new T.Vector3(18.605,5.072,0);
  const rudder=place(parent,pivot.toArray(),"Rudder");
  for(const movable of [false,true]){
    const geometry=loft(fin.map(row=>{
      const [,y,a,b]=row;
      const split=(pivot.x+(y-pivot.y)*.102-a)/(b-a);
      const points=Array.from({length:45},(_,i)=>{
        const t=.5-.5*Math.cos(i*Math.PI/22);
        const u=movable ? split+t*(1-split):split*t;
        return section(row,u,i<22 ? 1:-1,true);
      });
      if(movable)points.push(points[0]);
      return points;
    }),([x,y])=>[(x-12.719)/7.612,(y-5.06)/7.49]);
    if(movable)geometry.translate(-pivot.x,-pivot.y,0);
    const face=finish(movable ? rudder:parent,geometry,m,movable ? "Rudder skin":"Vertical stabilizer");
    lightReceiver(face,"fin",movable ? pivot.toArray():[0,0,0]);
  }
  const hinge=new T.Vector3(.102,1,0).normalize();
  return (angle:number)=>rudder.quaternion.setFromAxisAngle(hinge,angle);
}

function elevatorPanel(parent:T.Group,start:Station,end:Station,side:number,u:number,name:string){
  const a=new T.Vector3(...section(start,u,0,false,side));
  const axis=new T.Vector3(...section(end,u,0,false,side)).sub(a).normalize().multiplyScalar(side);
  const group=place(parent,a.toArray(),name);
  const shape=skin([start,end],side,u,1).translate(-a.x,-a.y,-a.z);
  const b=model();
  b.addOwned(shape,wing,[0,0,0]);
  // Each hinge break takes one metal edge strip. Drawing it on both
  // elevators doubles the same cylinder whenever the controls centre.
  for(const row of start===tail[0] ? [start,end]:[end]){
    const at=(v:number)=>new T.Vector3(...section(row,v,1,false,side)).sub(a).toArray();
    b.span("#637989",at(u),at(1),.023);
  }
  finish(group,b.finish(),alloy());
  return (angle:number)=>group.quaternion.setFromAxisAngle(axis,angle);
}

export function surfaces(parent:T.Group,lite=false){
  const markings=lite ? undefined:wingPaint();
  const leading=lite ? undefined:leadingPaint();
  const b=model(),rudder=vertical(parent),tips:T.Group[]=[];
  const bulbs=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const controls:((s:Jet)=>void)[]=[];
  const wells:(()=>void)[]=[];
  const wings=new Map<number,ReturnType<typeof trailingEdge>>();
  for(const side of [-1,1]){
    const spar=wingSpar(parent,b,side),tip=spar.at(5);
    lightHousings(b,side);
    leadingEdge(parent,b,side,lite,controls,spar.at,leading,wells);
    b.add(skin(main.slice(0,3),side,.12,.513),wing,[0,0,0]);
    for(let k=2;k<5;k++)spar.at(k).fixed.addOwned(skin([main[k],main[k+1]],side,.12,.513),wing,[0,0,0]);
    if(!lite)for(let k=1;k<=4;k++)boxMarkings(spar.at(k).fixed,k,side);
    tips.push(tip.parent);
    winglet(tip.parent,tip.fixed,side,bulbs,lite);
    b.addOwned(stabilizerSkin(side),wing,[0,0,0]);
    const inboard=trailingEdge(parent,b,side,lite,controls,spar.at,markings);
    wings.set(side,inboard);
    for(let i=0;i<4;i++){
      const elevator=elevatorPanel(parent,tail[i],tail[i+1],side,.724,"Elevator");
      controls.push(s=>elevator(s.elevator*.386+s.trim*radians));
    }
    b.add(ellipse([[-4.27,2.41,.054,.016],[-3.815,2.445,.205,.17],[-3.025,2.354,.448,.232],
      [-2.21,2.309,.431,.262],[-.465,2.075,.292,.279],[.919,2.247,.025,.111]],24),steel,[0,0,side*5.72]);
    // Set the supports before the actuators sample their mounting matrices.
    controls.unshift(spar.assemble());
  }
  // Both inboard panels close together. Skip the ribs and feed pipes
  // inside the wells when stowed, including in the shadow pass.
  const outer=b.drawCount;
  for(const build of wells)build();
  wells.length=0;
  const fixed=b.finish();
  lightReceiver(finish(parent,fixed,alloy(.354,.29),"Wings / pylons"),"wing");
  const exposeDrive=(detail?:FlapView,side=1,bay=0)=>{
    wings.get(-side)?.();
    return wings.get(side)?.(detail,bay);
  };
  return {tips,exposeDrive,move(s:Jet){
    fixed.setDrawRange(0,s.leading>0 ? Infinity:outer);
    rudder(s.rudder*.32);
    for(const update of controls)update(s);
  }};
}
