import * as T from "three";
import {loft} from "../geometry";
import {model} from "../../city/harbor/model";
import {alloy,arcs,coat,ellipse,finish,navy,nose,paint,steel,tail,type V} from "./shape";
import {skinMap} from "./livery";

// Station, crown, keel, half beam. Cabin walls and the opaque glass backing
// are sampled from the same stations so the windows stay flush at the nose.
const frames=[
  [nose,3.066,3.045,.013],[-18.64,3.351,2.842,.246],[-18.49,3.523,2.621,.467],
  [-18.22,3.714,2.389,.728],[-17.91,3.83,2.193,.936],[-17.59,3.891,2.012,1.13],
  [-17.13,3.977,1.857,1.32],[-16.625,4.076,1.699,1.48],[-16.48,4.119,1.66,1.52],
  [-15.46,4.994,1.518,1.722],[-15.169,5.164,1.478,1.764],[-14.636,5.338,1.457,1.828],
  [-14.03,5.443,1.443,1.86],[-13.2,5.489,1.431,1.88],[-12.5,5.49,1.43,1.88],
  [10.7,5.49,1.43,1.88],[12,5.48,1.616,1.873],[13.64,5.438,2.126,1.777],
  [14.88,5.39,2.582,1.593],[16.217,5.301,3.068,1.309],[17.66,5.183,3.613,.973],
  [19.42,5.06,4.278,.537],[20.248,4.99,4.593,.273],[tail,4.912,4.674,.148],
];

// Sample the same loft as the pressure vessel for the inside windshield
// trim. Arc is measured down from the crown, as in the glazing mask.
export function deckPoint(x:number,arc:number,side:number,inset:number):V{
  const i=frames.findIndex(row=>row[0]>=x);
  const a=frames[i-1],b=frames[i];
  const t=(x-a[0])/(b[0]-a[0]);
  const top=a[1]+t*(b[1]-a[1]),low=a[2]+t*(b[2]-a[2]);
  const beam=a[3]+t*(b[3]-a[3]);
  const angle=arc*Math.PI/arcs;
  return [x,(top+low)/2+((top-low)/2-inset)*Math.cos(angle),side*(beam-inset)*Math.sin(angle)];
}

export function shell(side:number,inset=0){
  const n=52;
  const geo=loft(frames.map(([x,top,low,r])=>Array.from({length:n+1},(_,i):V=>{
    const a=i*Math.PI/n,cy=(top+low)/2;
    return [x,cy+(top-cy-inset)*Math.cos(a),side*Math.max(0,r-inset)*Math.sin(a)];
  })));
  const uv:number[]=[];
  for(const [x] of frames)for(let i=0;i<=n;i++)uv.push((x-nose)/(tail-nose),1-i/n);
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  return geo;
}

export function body(parent:T.Group,lite=false){
  const glazing=coat("#172f47",.147,.531);
  glazing.emissive.set("#091626");
  const windows:T.Mesh[]=[];
  for(const side of [-1,1]){
    const finishPaint=coat(paint,.337,.148);
    finishPaint.map=skinMap(side,false,lite);
    finishPaint.alphaTest=.39;
    finish(parent,shell(side),finishPaint,"Pressure vessel");
    const glass=finish(parent,shell(side,.016),glazing,"Glazing");
    glass.castShadow=false;
    windows.push(glass);
  }
  const b=model();
  b.add(ellipse([[-5.73,2.032,.041,1.03],[-5.04,2,.316,1.75],[-3.439,1.964,.591,2.072],
    [.325,1.9,.659,2.201],[3.401,1.934,.629,2.16],[5.385,1.937,.451,1.831],[6.658,1.861,.115,1.203]]),navy,[0,0,0]);
  b.add(new T.CylinderGeometry(.136,.129,.082,16).rotateZ(Math.PI/2),"#252931",[tail,4.793,0]);
  b.add(new T.SphereGeometry(.046,12,7),paint,[nose+.022,3.059,0]);
  for(const s of [-1,1]){
    // Vortex vanes and pitot probes below the cockpit side glazing.
    for(const d of [0,.255]){
      b.span(steel,[-16.05+d,3.277,s*(1.6+d*.16)],[-16.235+d,3.31,s*(1.816+d*.164)],.046);
      b.span("#52657a",[-16.235+d,3.31,s*(1.816+d*.164)],[-16.46+d,3.31,s*(1.816+d*.164)],.023);
    }
    const spindle=(h:number)=>deckPoint(-16.69,.13,s,-h);
    b.span("#222c36",spindle(-.007),spindle(.055),.043);
    b.add(new T.CylinderGeometry(.023,.026,.017,12),steel,spindle(.065));
    if(lite){
      for(let j=0;j<7;j++){
        const arm=(u:number)=>deckPoint(-16.69+.41*u+.48*Math.max(0,u-.53),.13+1.21*u,s,-.024);
        b.span("#202934",arm(j*.119),arm((j+1)*.119),.018);
      }
    }
    b.add(new T.SphereGeometry(.126,12,6).scale(1.6,.38,1),steel,[-15.62,3.732,s*1.696]);
  }
  for(const x of [-10.78,-3.671,5.23,10.261]){
    b.add(new T.SphereGeometry(.096,10,6).scale(2.3,.922,1),paint,[x,5.468,0]);
    b.faces(paint,[[x-.069,5.51,0],[x+.208,5.917,0],[x+.243,5.51,0]]);
  }
  b.add(new T.SphereGeometry(.318,20,8).scale(3.612,.899,1.638),paint,[6.818,5.436,0]);
  finish(parent,b.finish(),alloy(),"Belly fairing / probes");
  return (inside:boolean,night:number)=>{
    windows.forEach(glass=>glass.visible=!inside);
    glazing.emissive.setRGB(.007+night*.236,.02+night*.159,.044+night*.064);
  };
}
