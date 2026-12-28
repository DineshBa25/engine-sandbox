import {fanDrive,intake,rotor} from "./intake";
import {inboard} from "./fan";
import type {Actuators} from "./actuators";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {alloy,axis,ellipse,finish,mint,navy,paint,place,shadow,silver,steel,teal,tire,type V} from "../jet/shape";
import {flightSurfaces,deflection,gradient} from "./surfaces";
import {engines,length} from "./dimensions";
import {wheelWells} from "./bays";
import {landingGear} from "./landingGear";
import {fuselage} from "./livery";

type Batch=ReturnType<typeof model>;
function belly(b:Batch){
  b.addOwned(ellipse([[18,4,.15,.28],[22,3.95,1.72,3.33],[28,3.75,2.02,4.4],
    [34,3.73,2.07,4.61],[41,3.82,1.97,4.34],[46,3.91,1.34,3.45],[51,4,.04,.17]]),silver,[0,0,0]);
  b.addOwned(axis([[-.45,.48],[0,.39],[0,.255],[-.45,.27]],24),steel,[length,8.54,0]);
  b.addOwned(axis([[-.2,.26],[-.21,.01]],24),tire,[length,8.54,0]);
  for(const x of [11.4,25.2,46.2])b.span(paint,[x,10.64,0],[x+.16,11.19,0],.088);
  b.addOwned(new T.SphereGeometry(1,16,10).scale(1.55,.34,.62),paint,[41,10.64,0]);
}

const pylonHeight=(z:number)=>Math.abs(z)>20 ? 6.25:5.34;
function nacelle(b:Batch,x:number,y:number,z:number,sleeve?:Batch){
  const add=(col:string,profile:[number,number][])=>b.addOwned(axis(profile,48),col,[x,y,z]);
  const aft=sleeve??b;
  // Integrate the joint bands into the skin. The sleeve owns the aft
  // trim so that no separate rings float above the translating cowl.
  add(navy,[[.34,1.86],[.47,1.875]]);
  add(teal,[[.47,1.875],[.545,1.884]]);
  add(navy,[[.545,1.884],[1.2,1.959],[1.805,1.9643]]);
  add(shadow,[[1.805,1.9643],[1.85,1.9647]]);
  add(navy,[[1.85,1.9647],[2.45,1.97],[3.403,1.8894]]);
  add(steel,[[3.403,1.8894],[3.443,1.886]]);
  aft.addOwned(axis([[3.443,1.886],[4.32,1.812],[5.302,1.565]],48),navy,[x,y,z]);
  aft.addOwned(axis([[5.302,1.565],[5.36,1.55],[5.36,1.48]],48),silver,[x,y,z]);
  if(sleeve){
    add(shadow,[[3.4,1.768],[4.25,1.672]]);
    for(let j=0;j<6;j++){
      const a=3.45+j*.115,r=1.81-j*.012;
      add(steel,[[a,r-.068],[a+.058,r]]);
    }
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,s=Math.sin(a),c=Math.cos(a);
      b.span(steel,[x+3.43,y+1.818*c,z+1.818*s],[x+4.17,y+1.75*c,z+1.75*s],.05);
    }
  }
  intake(b,[x,y,z]);
  aft.addOwned(axis([[5.36,1.48],[4.58,1.33],[4.56,.94]],48),shadow,[x,y,z]);
  add(steel,[[4.51,1.073],[6.65,.89],[6.97,.74],[6.97,.61]]);
  add("#403e3b",[[6.8,.65],[7.26,.6],[8.23,.035]]);
  const roof=pylonHeight(z);
  b.addOwned(loft([[.87,y+1.74,y+1.91,.07],[1.52,y+1.71,y+2.01,.2],
    [2.93,y+1.54,y+2.23,.35],[4.62,y+1.13,roof+.17,.454],[6.18,y+.69,roof+.34,.51],
    [7.61,y+.83,roof+.36,.49],[9.63,roof-.886,roof+.32,.25],[11.16,roof-.31,roof,.036]]
    .map(([a,low,high,r])=>[[a,high,0],[a,high-r*.17,r*.66],[a,high-r*.55,r],
      [a,low+r*.33,r*.78],[a,low,0],[a,low+r*.33,-r*.78],[a,high-r*.55,-r],
      [a,high-r*.17,-r*.66],[a,high,0]])),silver,[x,0,z]);
  // Follow the six circumferential facets across the crest. A single
  // flat decal disappears into the fan case at the middle of its span.
  for(const s of [-1,1]){
    const point=(a:number,h:number):V=>{
      const r=1.97+(a-2.45)*(a<2.45 ? .011/1.25:-.158/1.87);
      const step=Math.PI/24,t=Math.asin(h/r);
      const normal=(Math.floor(t/step)+.5)*step;
      const dz=(r*Math.cos(step/2)-h*Math.sin(normal))/Math.cos(normal);
      return [x+a,y+h,z+s*(dz+.009)];
    };
    // Three slivers of the Alder Air tail motif between the latch rings.
    for(const [color,left,right,top,bottom] of [[teal,1.98,3.22,.73,-.45],
      [mint,1.98,2.89,.22,-.55],[paint,1.98,2.65,-.15,-.62]] as const){
      const edge=(t:number)=>point(left+(right-left)*t,top+(bottom-top)*t);
      const inner=(t:number)=>point(left+(right-left)*t,top+(bottom-top)*t-.165*(1-t));
      for(let i=0;i<10;i++){
        const a=i/10,d=(i+1)/10;
        b.faces(color,[edge(a),inner(a),edge(d)]);
        if(i<9)b.faces(color,[inner(a),inner(d),edge(d)]);
      }
    }
  }
}

export function widebody(parked=false){
  const root=new T.Group();
  root.name="Alder Air 380 · N380PA";
  const wells=wheelWells();
  const windows=fuselage(root,wells.cut);
  const body=model(),metal=alloy(.48,.156);
  belly(body);
  const blades=rotor();
  const mounts=engines.map(({x,y,z},i)=>{
    const shell=model(),cowl=inboard(i) ? model():undefined;
    nacelle(shell,x,y,z,cowl);
    const mount=place(root,[x,y,z],"Pylon "+(i+1));
    finish(mount,shell.finish().translate(-x,-y,-z),metal,"Nacelle");
    const pivot=place(mount,[1.08,0,0],"Engine "+(i+1));
    const drive=fanDrive(pivot,blades);
    const sleeve=cowl && finish(mount,cowl.finish().translate(-x,-y,-z),metal,"Translating reverser cowl");
    return {mount,drive,y,z,sleeve,rise:deflection(z),slope:gradient(z),arm:pylonHeight(z)-y};
  });
  function fans(rotation:number[],n1:number[],paused:boolean){
    for(let i=0;i<mounts.length;i++)mounts[i].drive(rotation[i],paused ? 0:n1[i]);
  }
  finish(root,wells.cut(body.finish()),metal,"Belly fairing and tail cone");
  const controls=flightSurfaces(root,metal,wells.cut);
  const wheels=landingGear(root,metal,wells.fit(root,metal),parked);
  function flaps(amount:number,input?:Actuators,slats=amount){
    controls(amount,input,slats);
    for(const {mount,y,z,sleeve,rise,slope,arm} of mounts){
      const tip=input?.tip(z)??0;
      // Tilt about the wing attachment while keeping the fan, translating
      // sleeve and pylon in the same rigid frame.
      const angle=-Math.atan(slope*tip);
      mount.rotation.x=angle;
      mount.position.y=y+rise*tip+arm*(1-Math.cos(angle));
      mount.position.z=z-arm*Math.sin(angle);
      if(sleeve)sleeve.position.x=.73*(input?.reversers??0);
    }
  }
  return {root,fans,wheels,windows,flaps};
}
