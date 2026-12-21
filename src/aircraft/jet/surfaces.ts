import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {tailArt} from "./livery";
import {alloy,coat,ellipse,finish,mint,navy,paint,place,silver,steel,teal,wing,type V} from "./shape";
import {rad as radians} from "./engines";
import type {Jet} from "./flight";

// Each station carries span, height, leading and trailing edges, thickness.
type Station=[number,number,number,number,number];
const main:Station[]=[
  [1.31,2.197,-4.68,3.843,.881],[2,2.233,-4.235,3.511,.85],
  [5.72,2.62,-2.289,2.85,.509],[7.5,2.816,-1.415,2.953,.467],
  [12.09,3.348,.923,4.059,.323],[16.68,3.918,3.247,5.263,.183],
  [16.984,4.012,3.468,5.324,.153],[17.198,4.233,3.7,5.339,.116],
  [17.386,4.63,3.939,5.36,.101],[17.886,6.336,5.028,5.523,.065],
  [17.895,6.401,5.114,5.478,.021],
];
const fin:Station[]=[[0,5.072,8.982,19.974,.591],[0,5.674,11.995,19.981,.55],
  [0,6.021,12.755,19.984,.521],[0,12.437,17.513,20.296,.23],[0,12.546,17.727,20.29,.165]];
const tail:Station[]=[[.51,4.391,13.836,18.462,.566],[1.41,4.485,14.521,18.741,.478],
  [6.811,5.263,17.927,19.822,.168],[7.16,5.336,18.304,19.784,.107],[7.174,5.353,18.43,19.66,.053]];

function section([z,y,a,b,h]:Station,u:number,upper:number,vertical=false,side=1):V{
  const x=a+(b-a)*u;
  const foil=5*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1035*u**4);
  const thickness=h*foil*upper;
  if(vertical)return [x,y,side*thickness];
  const angle=Math.max(0,Math.min(1,(z-16.81)*1.77))*1.253;
  return [x,y+thickness*Math.cos(angle)+h*.484*u*(1-u),side*(z-thickness*Math.sin(angle))];
}

function skin(stations:Station[],side:number,from:number,to:number,vertical=false){
  const n=22;
  return loft(stations.map(row=>Array.from({length:n*2+1},(_,i)=>{
    const u=from+(to-from)*(.5-.5*Math.cos(i*Math.PI/n));
    return section(row,u,i<n ? 1:-1,vertical,side);
  })));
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
    finish(movable ? rudder:parent,geometry,m,movable ? "Rudder skin":"Vertical stabilizer");
  }
  const hinge=new T.Vector3(.102,1,0).normalize();
  return (angle:number)=>rudder.quaternion.setFromAxisAngle(hinge,angle);
}

function movable(parent:T.Group,start:Station,end:Station,side:number,u:number,name:string,isSpoiler=false){
  const a=new T.Vector3(...section(start,u,0,false,side));
  const axis=new T.Vector3(...section(end,u,0,false,side)).sub(a).normalize().multiplyScalar(side);
  const group=place(parent,a.toArray(),name);
  const right=isSpoiler ? .723:1;
  const shape=skin([start,end],side,u,right).translate(-a.x,-a.y,-a.z);
  finish(group,shape,coat(isSpoiler ? "#a8b9c2":wing));
  const b=model();
  for(const row of [start,end]){
    const at=(v:number)=>new T.Vector3(...section(row,v,1,false,side)).sub(a).toArray();
    b.span("#637989",at(u),at(right),.023);
  }
  finish(group,b.finish(),alloy());
  return (angle:number,extend=0)=>{
    group.quaternion.setFromAxisAngle(axis,angle);
    group.position.set(a.x+extend,a.y-extend*.304,a.z);
  };
}

export function surfaces(parent:T.Group,lite=false){
  const b=model(),lit=model(),rudder=vertical(parent);
  const controls:((s:Jet)=>void)[]=[];
  for(const side of [-1,1]){
    b.add(skin(main.slice(0,6),side,0,.12),silver,[0,0,0]);
    b.add(skin(main.slice(0,6),side,.12,.724),wing,[0,0,0]);
    b.add(skin(main.slice(5,8),side,0,1),paint,[0,0,0]);
    b.add(skin(main.slice(7),side,0,1),navy,[0,0,0]);
    b.add(skin(tail,side,0,.724),wing,[0,0,0]);
    for(let i=0;i<5;i++){
      const flap=movable(parent,main[i],main[i+1],side,.724,i===4 ? "Aileron":"Fowler flap");
      controls.push(s=>flap(i===4 ? side*s.aileron*.358:-s.flapAngle*radians,i===4 ? 0:s.flapAngle*.008));
    }
    for(let i=0;i<4;i++){
      const elevator=movable(parent,tail[i],tail[i+1],side,.724,"Elevator");
      controls.push(s=>elevator(s.elevator*.386+s.trim*radians));
    }
    for(const row of main.slice(0,6)){
      for(const u of [.12,.724]){
        const i=main.indexOf(row);
        if(!i)continue;
        b.span("#708693",section(main[i-1],u,1,false,side),section(row,u,1,false,side),.029);
      }
    }
    if(!lite){
      for(let i=1;i<4;i++){
        // The upper panel pivots forward of the Fowler track fairings.
        const panel=(r:Station):Station=>[r[0],r[1]+.059,r[2],r[3],r[4]*.839];
        const spoiler=movable(parent,panel(main[i]),panel(main[i+1]),side,.513,"Spoiler",true);
        controls.push(s=>spoiler(.986*s.spoilers));
      }
      for(const i of [1,2,3,4]){
        const A=main[i],B=main[i+1];
        for(let j=1;j<6;j++){
          const r=A.map((a,k)=>a+(B[k]-a)*j/6) as Station;
          b.span("#81939f",section(r,.015,1,false,side),section(r,.118,1,false,side),.017);
          b.span("#516974",section(r,.696,1,false,side),section(r,.72,1,false,side),.029);
          if(j===3)b.span("#91a4af",section(r,.723,1,false,side),section(r,.993,1,false,side),.019);
        }
      }
      for(const [j,y] of [[.07,.089],[.14,.052],[.235,.035]])b.span(j===.07 ? mint:teal,
        [4.153+j,4.524,side*17.425],[5.149+j,6.248-y,side*17.942],.054);
    }
    for(const [z,y,x,r] of [[3.864,2.11,3.164,.215],[7.48,2.591,3.13,.208],[10.39,2.923,3.96,.181],[12.18,3.167,4.34,.128]]){
      b.add(ellipse([[-1.815,.166,.049,.062],[-1.23,.069,r,r*.78],[.523,-.015,r,r*.79],
        [1.54,-.027,.049,.051],[1.62,0,.009,.016]],14),paint,[x,y,z*side]);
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
