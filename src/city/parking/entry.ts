import * as T from "three";
import {model} from "../harbor/model";
import {lane,run,studio,worldPoint,type Garage} from "./sites";
import {kit,sand,charcoal,ivory,gold,cedar,type Kit} from "./kit";
import {estateApproach} from "./court/approach";
import {sectional} from "./court/door";
import {booths} from "./booth";
import {canopy} from "./court/canopy";
import type {City} from "../scenery";
import {streetLevel} from "./terrace";
import {cityPortal} from "./street";
import {availability} from "./locator";
import type {Stall} from "./layout";
import type {Receipt} from "./access";

export function portal(city:City,g:Garage) {
  const k=kit(g,0),{root,b,lit,sign}=k;
  const lift=g.above ? streetLevel(k,city):undefined;
  const trim=g.private ? gold:g.accent;
  const name=g.private ? "GLASSHOUSE    /    08":"P    "+g.name.toUpperCase();
  if(g.private)estateApproach(k,city);
  else if(!g.above)cityPortal(k);
  else b.box("#474e52",[-5,.006,0],10,.032,8.08);
  for(const s of [-1,1]) {
    const v=s*(lane+.362);
    const p=worldPoint(g,run/2-1.52,v);
    const length=run+3.32;
    city.solids.add(p.x,p.z,g.private ? length:.762,g.private ? .762:length,g.base+4.2,g.base-.25);
    b.box(g.private ? "#614738":charcoal,[run/2-1.52,2.071,v],length,4.142,.763);
    b.box(sand,[-2.286,1.922,v],1.953,3.844,1.061);
    b.box(charcoal,[-2.971,.348,v],.82,.696,1.126);
    for(let i=0;i<11;i++)b.box(cedar,[-3.311,2.146,v+(i-5)*.094],.121,2.986,.057);
    lit.box(ivory,[-3.397,2.13,v],.069,2.64,.101);
    if(!g.above)b.box(trim,[12.9,1.35,v-s*.394],26.432,.135,.067);
    for(let j=0;!g.above && j<13;j++){
      b.box(g.private ? cedar:"#344149",[.97+j*2,2,v-s*.423],.146,4,.123);
      lit.box(ivory,[.97+j*2,1.96,v-s*.495],.079,3.084,.024);
    }
    if(g.above)b.box(ivory,[-5,.032,s*3.66],9.991,.018,.115);
  }
  if(g.above)b.box(charcoal,[-1.74,4.17,0],3.48,.42,9.72);
  else b.box(charcoal,[11.49,4.17,0],29.94,.42,9.72);
  for(let i=0;i<24;i++)b.box(cedar,[-2.19,3.921,(i-11.5)*.32],4.286,.153,.183);
  b.box(trim,[-3.699,4.18,0],2.18,.447,9.836);
  b.box(charcoal,[-3.72,3.68,0],1.51,.981,8.84);
  sign(-4.823,3.65,0,6.6,.879,-Math.PI/2,name,g.private ? "PRIVATE    /    MOTOR GALLERY":
    g===studio ? "AUTO WASH   /   B2     /     3.1 m":
    "TICKETS     /     "+g.levels+" LEVELS     /     3.1 m");
  for(let i=0;!g.above && i<6;i++) {
    b.box(charcoal,[i*4.24+.47,3.901,0],.53,.135,7.91);
    lit.box(ivory,[i*4.24+.47,3.811,0],.143,.055,7.54);
  }
  // The downhill landing passes under this retaining wall at basement level.
  b.box(charcoal,[run,2,0],.19,4,8);
  b.box(trim,[run,.819,0],.338,.27,8);
  const p=worldPoint(g,run,0);
  city.solids.add(p.x,p.z,g.private ? .19:8,g.private ? 8:.19,g.base+4,g.base-.22);
  let board:((state:number)=>void)|undefined;
  const machines=g.private ? undefined:booths(k,city);
  if(!g.private) {
    const floors=Array.from({length:g.levels},(_,i)=>availability(g,i+1));
    const free=floors.reduce((a,b)=>a+b.open,0),ev=floors.reduce((a,b)=>a+b.ev,0);
    b.box(charcoal,[-4.644,4.352,0],.382,.611,4.368);
    board=k.board(-4.864,4.352,0,4.14,.554,-Math.PI/2,[0,1,2].map(state=>({
      title:(free-Number(state>0))+"   OPEN    /    "+(ev-Number(state===2))+"   EV",line:"",tone:"#71fac1",
    })));
  }
  const moveGate=g.private ? sectional(k):barrierArms(k);
  const planting=g.private ? canopy(k,city):undefined;
  const lamp=new T.Mesh(new T.BoxGeometry(.063,.106,6.79),new T.MeshBasicMaterial());
  lamp.position.set(-4.526,3.123,0);
  root.add(lamp);
  city.world.add(k.finish());
  return {root,lift,prepareSigns:k.prepareSigns,show(open:number,distance:number,dt:number,bay?:Stall,receipt?:Receipt,entering=false){
    if(planting)planting.visible=distance<119;
    board?.(bay?.charging ? 2:bay ? 1:0);
    machines?.(receipt,dt,entering);
    moveGate(open);
    lamp.material.color.set(open>.96 ? "#6bffbb":open>0 ? "#ffb948":"#ff4839");
  }};
}

function barrierArms({root,g}:Kit) {
  const barrier=model();
  barrier.box(ivory,[0,0,1.573],.119,.186,3.146);
  for(let j=0;j<6;j++)barrier.box("#dd3634",[-.011,0,.269+j*.52],.153,.19,.25);
  const arm=new T.Mesh(barrier.finish(),new T.MeshStandardMaterial({vertexColors:true}));
  arm.name="Access control / "+g.name;
  const right=arm.clone();
  arm.position.set(-1.644,.957,-3.16);
  right.position.set(-1.644,.957,3.16);
  root.add(arm,right);
  return (open:number)=>{
    arm.rotation.x=-open*1.31;
    right.rotation.x=Math.PI+open*1.31;
  };
}
