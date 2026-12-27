import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {tailArt} from "./livery";
import {alloy,coat,ellipse,finish,mint,navy,paint,place,silver,steel,teal,wing,type V} from "./shape";
import {rad as radians} from "./engines";
import type {Jet} from "./flight";

import {main,section,skin,trailingEdge,type Station} from "./wing";

const fin:Station[]=[[0,5.072,8.982,19.974,.591],[0,5.674,11.995,19.981,.55],
  [0,6.021,12.755,19.984,.521],[0,12.437,17.513,20.296,.23],[0,12.546,17.727,20.29,.165]];
const tail:Station[]=[[.51,4.391,13.836,18.462,.566],[1.41,4.485,14.521,18.741,.478],
  [6.811,5.263,17.927,19.822,.168],[7.16,5.336,18.304,19.784,.107],[7.174,5.353,18.43,19.66,.053]];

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
    finish(movable ? rudder:parent,geometry,m,movable ? "Rudder skin":"Vertical stabilizer");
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
  for(const row of [start,end]){
    const at=(v:number)=>new T.Vector3(...section(row,v,1,false,side)).sub(a).toArray();
    b.span("#637989",at(u),at(1),.023);
  }
  finish(group,b.finish(),alloy());
  return (angle:number)=>group.quaternion.setFromAxisAngle(axis,angle);
}

export function surfaces(parent:T.Group,lite=false){
  const b=model(),lit=model(),rudder=vertical(parent);
  const controls:((s:Jet)=>void)[]=[];
  for(const side of [-1,1]){
    b.add(skin(main.slice(0,6),side,0,.12),silver,[0,0,0]);
    b.add(skin(main.slice(0,6),side,.12,.513),wing,[0,0,0]);
    b.add(skin(main.slice(5,8),side,0,1),paint,[0,0,0]);
    b.add(skin(main.slice(7),side,0,1),navy,[0,0,0]);
    b.add(skin(tail,side,0,.724),wing,[0,0,0]);
    trailingEdge(parent,b,side,lite,controls);
    for(let i=0;i<4;i++){
      const elevator=elevatorPanel(parent,tail[i],tail[i+1],side,.724,"Elevator");
      controls.push(s=>elevator(s.elevator*.386+s.trim*radians));
    }
    for(let i=1;i<=5;i++){
      b.span("#708693",section(main[i-1],.12,1,false,side),section(main[i],.12,1,false,side),.019);
    }
    if(!lite){
      for(const i of [1,2,3,4]){
        const A=main[i],B=main[i+1];
        for(let j=1;j<6;j++){
          const r=A.map((a,k)=>a+(B[k]-a)*j/6) as Station;
          b.span("#81939f",section(r,.015,1,false,side),section(r,.118,1,false,side),.017);
        }
      }
      for(const [j,y] of [[.07,.089],[.14,.052],[.235,.035]])b.span(j===.07 ? mint:teal,
        [4.153+j,4.524,side*17.425],[5.149+j,6.248-y,side*17.942],.054);
    }

    b.add(ellipse([[-4.27,2.41,.054,.016],[-3.815,2.445,.205,.17],[-3.025,2.354,.448,.232],
      [-2.21,2.309,.431,.262],[-.465,2.075,.292,.279],[.919,2.247,.025,.111]],24),steel,[0,0,side*5.72]);
    lit.add(new T.SphereGeometry(.102,12,8),side===1 ? "#ff2216":"#40ff93",[3.538,4.069,side*17.062]);
  }
  finish(parent,b.finish(),alloy(.354,.29),"Wings / pylons");
  const lamps=finish(parent,lit.finish(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),"Position lights");
  lamps.castShadow=false;
  return (s:Jet)=>{
    rudder(s.rudder*.32);
    for(const update of controls)update(s);
  };
}
