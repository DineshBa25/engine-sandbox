import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {charcoal,ivory,sand,type Kit} from "./kit";
import {attraction,floorName,worldPoint} from "./sites";
import type {City} from "../scenery";
import type {Receipt} from "./access";

const amber="#ffbf57",mint="#5cffc1",red="#fc574d",pitch="#0b1821";
const slot=-2.719,edge=3.434;

function dispenser(k:Kit,s:number,city:City){
  const {b,lit,g}=k;
  const v=s*edge;
  const post=worldPoint(g,-1.944,v);
  city.solids.add(post.x,post.z,.91,1.49,2.11,-.21);
  b.box(charcoal,[-1.944,.716,v],1,1.43,.864);
  b.box(g.accent,[-2.263,1.508,v],.627,1.15,.743);
  b.box(pitch,[-2.597,1.554,v],.088,.798,.633);
  b.box(pitch,[-2.292,2.103,v],.804,.078,.833);
  b.box(charcoal,[-1.925,1.737,v],.078,.591,.663);
  for(const h of [.114,.214,.73,.83])b.box(amber,[-1.947,h,v],1.019,.044,.881);
  for(let i=0;i<6;i++)b.box(pitch,[-2.461,.42+i*.041,v],.045,.021,.421);
  const front=-Math.PI/2;
  const rear=k.board(-1.873,1.773,v,.604,.292,-front,[
    {title:"EXIT",line:"DRIVE SLOWLY",tone:mint},
    {title:"PAY HERE",line:"PRESS E",tone:amber},
    {title:"PAID",line:"EXIT CLEARED",tone:mint},
  ]);
  if(s<0){
    k.sign(-2.652,1.771,v,.576,.286,front,"EXIT ONLY","DO NOT ENTER",red);
    lit.add(new T.CylinderGeometry(.167,.167,.041,16).rotateZ(Math.PI/2),red,[-2.659,1.39,v]);
    lit.box(ivory,[-2.685,1.39,v],.015,.061,.238);
    b.box(pitch,[-1.869,1.48,v],.044,.188,.27);
    for(const r of [.067,.048,.029])
      lit.add(new T.TorusGeometry(r,.005,4,9,1.84).rotateZ(-.92).rotateY(Math.PI/2),ivory,[-1.841,1.48,v+.045]);
    return rear;
  }
  const screen=k.board(-2.652,1.774,v,.576,.286,front,[
    {title:"TAKE TICKET",line:"PRESS E",tone:amber},
    {title:"ENTER",line:"TICKET ISSUED",tone:mint},
    {title:"PAID",line:"THANK YOU",tone:mint},
  ]);
  b.box(sand,[-2.661,1.528,v],.091,.054,.416);
  b.box(pitch,[slot+.008,1.529,v],.016,.027,.328);
  for(const t of [-1,1])lit.box(mint,[slot,1.53,v+.187*t],.017,.041,.043);
  b.add(new T.CylinderGeometry(.084,.084,.071,16).rotateZ(front),sand,[-2.668,1.297,v]);
  lit.add(new T.CylinderGeometry(.064,.064,.037,16).rotateZ(front),amber,[-2.714,1.297,v]);
  for(let j=-2;j<=2;j++)for(const t of [-1,1])
    b.box("#516266",[-2.645,1.309+.028*j,v+t*.206],.016,.012,.083);
  return (state:number)=>{screen(state);rear(state);};
}

function issue({root,g}:Kit,serial:string){
  const face=attraction(g,g.levels);
  const map=canvasMap(384,544,c=>{
    c.fillStyle="#fff6df";c.fillRect(0,0,384,544);
    c.fillStyle="#17434a";c.fillRect(0,0,384,86);
    c.fillStyle=ivory;c.font="bold 38px sans-serif";c.textAlign="center";
    c.fillText(g.name.toUpperCase(),192,56,347);
    c.fillStyle=charcoal;c.font="bold 29px monospace";
    c.fillText("P A R K I N G",192,134);
    c.font="bold 92px monospace";c.fillText(serial,192,223);
    c.font="bold 26px monospace";c.fillText("$2 / 30 MIN    $24 MAX",192,275);
    if(face)c.fillText(floorName(g,g.levels)+"  /  "+face.toUpperCase(),192,324,352);
    for(let i=0;i<62;i++)c.fillRect(33+i*5.22,365,1+(i*19+Number(serial))%4,85);
    c.fillText("KEEP UNTIL EXIT",192,506);
  });
  const geo=new T.PlaneGeometry(.242,.343);
  geo.translate(0,-.1715,0);
  const paper=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  paper.name="Entry ticket "+serial;
  paper.position.set(slot,1.529,edge);
  paper.rotation.order="YXZ";
  paper.rotation.y=-Math.PI/2;
  paper.rotation.x=-1.12;
  root.add(paper);
  return paper;
}

export function booths(k:Kit,city:City){
  const displays=[dispenser(k,-1,city),dispenser(k,1,city)];
  // The exit lane stays marked even while both arms are raised.
  const {b,lit}=k;
  for(const s of [-1,1]){
    const v=3.795*s;
    b.box(pitch,[-4.539,3.605,v],.253,.741,.776);
    const u=-4.684;
    if(s<0)for(const t of [-1,1])lit.span(red,[u,3.405,v+t*.2],[u,3.805,v-t*.2],.08);
    else {
      lit.box(mint,[u,3.64,v],.07,.42,.08);
      for(const t of [-1,1])lit.span(mint,[u,3.38,v],[u,3.604,v+t*.212],.083);
    }
  }
  let paper:ReturnType<typeof issue>|undefined,age=0,previous:string|undefined;
  return (r:Receipt|undefined,dt:number,entering:boolean)=>{
    for(const show of displays)show(!r ? 0:r.paid ? 2:1);
    // Print only at the moment of taking a ticket, never when seeing
    // an already active ticket after a lift ride or a hotel valet handoff.
    const fresh=!!r && previous!==r.serial && entering;
    previous=r?.serial;
    if(paper && (fresh || !entering || age>2.35)){
      paper.removeFromParent();
      paper.geometry.dispose();paper.material.map!.dispose();paper.material.dispose();
      paper=undefined;
    }
    if(fresh){age=0;paper=issue(k,r.serial);}
    if(!paper)return;
    age+=dt;
    const length=Math.min(1,age*2.66);
    paper.rotation.x=-1.172+.558*length;
    const grab=Math.max(0,age-2);
    paper.position.x=slot-.806*grab;
    paper.position.z=edge-.941*grab;
    paper.scale.setScalar(Math.max(.001,1-grab*2.84));
    paper.scale.y*=length;
  };
}
