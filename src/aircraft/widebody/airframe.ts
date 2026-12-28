import {caseRadius,exhaust,reverseAssembly} from "./reverser";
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
import {inspection,scanLamps} from "./inspection";
import {bodySignals} from "./signals";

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
  // Integrate the joint bands into the skin. The sleeve owns the aft
  // trim so that no separate rings float above the translating cowl.
  add(navy,[[.34,1.86],[.47,1.875]]);
  add(teal,[[.47,1.875],[.545,1.884]]);
  add(navy,[[.545,1.884],[1.2,1.959],[1.434,caseRadius(1.434)]]);
  add(shadow,[[1.434,caseRadius(1.434)],[1.47,caseRadius(1.47)]]);
  add(navy,[[1.47,caseRadius(1.47)],[2.45,1.97],[2.966,caseRadius(2.966)]]);
  intake(b,[x,y,z]);
  exhaust(b,[x,y,z],sleeve);
  const roof=pylonHeight(z);
  // Narrow the pylon below the crown of the sleeve. The saddle rests
  // on the fixed core and clears the hot exhaust lip at the rear.
  b.addOwned(loft([[.87,1.74,1.91,.07],[1.52,1.71,2.01,.2],
    [2.93,1.46,2.23,.35],[3.01,1.06,2.25,.36],[3.74,1.06,2.36,.4],
    [4.65,1.06,roof-y+.17,.454],[5.45,1,roof-y+.28,.49],
    [6.1,.923,roof-y+.34,.51],[6.35,.862,roof-y+.35,.51],
    [6.56,.896,roof-y+.36,.5],[7.61,1.03,roof-y+.36,.49],
    [9.63,roof-y-.886,roof-y+.32,.25],[11.16,roof-y-.31,roof-y,.036]]
    .map(([a,low,high,r])=>{
      const neck=Math.max(low+r*.13,Math.min(high-r*.79,a<4.65 ? 1.94:1.94-(a-4.65)*.223));
      const w=Math.min(r*.83,a<=6.1 ? neck*.124:r*.8);
      const h=Math.min(w*.94,low*.121);
      return [[a,high,0],[a,high-r*.16,r*.68],[a,high-r*.49,r],[a,neck,w],
        [a,low+.04*r,h],[a,low,0],[a,low+.04*r,-h],[a,neck,-w],[a,high-r*.49,-r],
        [a,high-r*.16,-r*.68],[a,high,0]];
    })),silver,[x,y,z]);
  // Follow the six circumferential facets across the crest. A single
  // flat decal disappears into the fan case at the middle of its span.
  for(const s of [-1,1]){
    const point=(a:number,h:number):V=>{
      const r=caseRadius(a);
      const step=Math.PI/24,t=Math.asin(h/r);
      const normal=(Math.floor(t/step)+.5)*step;
      const dz=(r*Math.cos(step/2)-h*Math.sin(normal))/Math.cos(normal);
      return [x+a,y+h,z+s*(dz+.009)];
    };
    // Three slivers of the Alder Air tail motif between the latch rings.
    for(const [color,left,right,top,bottom] of [[teal,1.66,2.88,.73,-.45],
      [mint,1.66,2.59,.22,-.55],[paint,1.66,2.34,-.15,-.62]] as const){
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
  scanLamps(body);
  bodySignals(body);
  const lamps=parked ? undefined:inspection(root,metal);
  const blades=rotor(),reverser=parked ? undefined:reverseAssembly(metal);
  const mounts=engines.map(({x,y,z},i)=>{
    const shell=model(),cowl=inboard(i) ? model():undefined;
    nacelle(shell,x,y,z,cowl);
    const mount=place(root,[x,y,z],"Pylon "+(i+1));
    finish(mount,shell.finish().translate(-x,-y,-z),metal,"Nacelle");
    const pivot=place(mount,[1.08,0,0],"Engine "+(i+1));
    const drive=fanDrive(pivot,blades,lamps?.scan);
    const sleeve=cowl && finish(mount,cowl.finish().translate(-x,-y,-z),metal,"Translating reverser cowl");
    const reverse=sleeve && reverser?.(mount,sleeve);
    return {mount,drive,y,z,reverse,rise:deflection(z),slope:gradient(z),arm:pylonHeight(z)-y};
  });
  function fans(rotation:number[],n1:number[],paused:boolean){
    for(let i=0;i<mounts.length;i++)mounts[i].drive(rotation[i],paused ? 0:n1[i]);
  }
  finish(root,wells.cut(body.finish()),metal,"Belly fairing and tail cone");
  const controls=flightSurfaces(root,metal,wells.cut,parked);
  const wheels=landingGear(root,metal,wells.fit(root,metal,parked),parked);
  function flaps(amount:number,input?:Actuators,slats=amount){
    controls(amount,input,slats);
    for(const {mount,y,z,reverse,rise,slope,arm} of mounts){
      const tip=input?.tip(z)??0;
      // Tilt about the wing attachment while keeping the fan, translating
      // sleeve and pylon in the same rigid frame.
      const angle=-Math.atan(slope*tip);
      mount.rotation.x=angle;
      mount.position.y=y+rise*tip+arm*(1-Math.cos(angle));
      mount.position.z=z-arm*Math.sin(angle);
      reverse?.(input?.reversers??0);
    }
  }
  return {root,fans,wheels,windows,flaps,lamps};
}
