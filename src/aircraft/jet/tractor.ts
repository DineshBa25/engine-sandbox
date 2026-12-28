import {atBay,serviceBay} from "../gannet";
import * as T from "three";
import {tugBay} from "../taxiways";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {frontAxle,rearAxle} from "./tugApproach";
import type {Jet} from "./flight";
import {alloy,finish,paint,place,shadow,silver,steel,teal,tire} from "./shape";

const yellow="#ffb42d",rubber="#101b26",window="#27465b";
const axle=(radius:number,width:number,n=16)=>
  new T.CylinderGeometry(radius,radius,width,n).rotateX(Math.PI/2);

// Original low-profile tractor, 5.2 m by 2.08 m. Local origin is the
// aircraft end of the towbar. Forward is negative X as on the airliner.
export function towModel(scene:T.Object3D){
  const root=place(scene,[0,0,0],"J1 pushback tractor");
  const b=model(),mat=alloy(.51,.21);
  b.box(steel,[-.22,.343,0],.44,.055,.05);
  b.span(yellow,[-.435,.343,0],[-4.235,.425,0],.127);
  for(const x of [-.5,-3.94,-4.13])b.box(shadow,[x,.343-x*.02,0],.12,.156,.156);
  b.box(steel,[-4.28,.438,0],.3,.245,.31);
  for(const side of [-1,1]){
    b.span(steel,[-2.18,.392,0],[-2.16,.311,.26*side],.042);
    b.addOwned(axle(.103,.064),tire,[-2.16,.311,.26*side]);
  }
  // Ballast deck, axle wells, counterweight and low glazed cab.
  soft(b,shadow,[-6.9,.525,0],4.77,.51,1.29,.065);
  soft(b,paint,[-6.9,.987,0],5.15,.343,2.08,.07);
  soft(b,paint,[-6.9,.52,0],1.79,.642,2,.086);
  soft(b,yellow,[-4.59,.544,0],.49,.642,2.02,.069);
  soft(b,yellow,[-9.18,.544,0],.58,.642,2.02,.069);
  soft(b,teal,[-5.95,1.208,0],2.8,.165,1.71,.058);
  for(let j=0;j<10;j++)b.box(shadow,[-5.87+j*.114,1.293,0],.069,.015,1.24);
  soft(b,window,[-8.31,1.602,0],1.728,.907,1.816,.085);
  soft(b,paint,[-8.31,2.074,0],1.919,.102,1.983,.044);
  for(const side of [-1,1]){
    const z=side*.917;
    for(const x of [-9.15,-8.21,-7.47])b.box(paint,[x,1.599,z],.066,.898,.056);
    b.box("#507689",[-8.67,1.908,z],.84,.067,.019);
    b.box("#507689",[-7.84,1.908,z],.66,.067,.019);
    b.box(rubber,[-8.31,1.223,z],1.72,.125,.022);
    b.box(silver,[-8.1,1.283,z],.195,.027,.039);
    b.span(shadow,[-9.13,1.94,z],[-9.11,1.9,side*1.181],.026);
    b.box(rubber,[-9.11,1.804,side*1.181],.072,.242,.141);
    b.box(teal,[-6.9,1.002,1.042*side],4.955,.1,.013);
    for(let j=0;j<6;j++)b.box(shadow,[-6.73+j*.128,.567,side*1.004],.067,.309,.016);
    for(const x of [-4.33,-9.48]){
      b.box(rubber,[x,.73,.73*side],.075,.218,.488);
      b.box(x>-6 ? "#e7352c":"#fff1be",[x,.737,.73*side],.085,.128,.35);
      for(let j=0;j<4;j++)b.span(rubber,[x,.31,side*(.29+j*.175)],[x,.55,side*(.4+j*.175)],.087);
    }
    b.box(steel,[-8.44,.18,.949*side],.541,.06,.188);
  }
  finish(root,b.finish(),mat,"Cab and towbar");
  const wheel=model();
  wheel.addOwned(axle(.393,.37,24),tire,[0,0,0]);
  for(const s of [-1,1]){
    wheel.addOwned(axle(.248,.027),silver,[0,0,s*.186]);
    wheel.addOwned(axle(.146,.059),shadow,[0,0,s*.199]);
    wheel.addOwned(axle(.081,.075),steel,[0,0,s*.203]);
    wheel.box(paint,[0,.302,s*.186],.036,.09,.012);
  }
  const tireMesh=wheel.finish();
  const wheels=[-frontAxle,-rearAxle].map(x=>[-1,1].map(side=>{
    const m=finish(root,tireMesh,mat,"Tractor tire");
    m.position.set(x,.393,side*.836);
    m.rotation.order="YXZ";
    return m;
  })).flat();
  const beacon=new T.MeshBasicMaterial({toneMapped:false});
  const lamp=finish(root,new T.CylinderGeometry(.079,.093,.135,12),beacon);
  lamp.castShadow=lamp.receiveShadow=false;
  lamp.position.set(-7.693,2.193,.739);
  function move(roll:number,steer:number,flash:boolean){
    for(const w of wheels){
      w.rotation.z=roll/.393;
      if(w.position.x===-frontAxle)w.rotation.y=-steer;
    }
    beacon.color.setHex(flash ? 0xffd858:0xb55e08);
  }
  return {root,move};
}

export function tractor(scene:T.Scene){
  const {root,move}=towModel(scene);
  const parked={...tugBay,heading:Math.PI/2,roll:0,phase:"clear",steer:0};
  const atB2={...parked,...serviceBay,heading:Math.PI};
  return (s:Jet)=>{
    const b2=atBay(s);
    const t=s.tug?.b2===b2 ? s.tug:b2 ? atB2:parked;
    root.visible=s.start!=="hangar" && s.height<100 && Math.abs(t.x-s.x)<175 && Math.abs(t.z-s.z)<175;
    if(!root.visible)return;
    root.position.set(t.x-s.x,-s.height,t.z-s.z);
    root.rotation.y=-t.heading;
    move(t.roll,t.steer,t.phase!=="clear" && (s.elapsed*1.5)%1<.25);
  };
}
