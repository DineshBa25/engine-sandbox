import * as T from "three";
import {cockpitPane,cockpitWipers,spindle,type Pane} from "./wipers";
import {model} from "../../city/harbor/model";
import {mesh} from "../geometry";
import {type V} from "../jet/shape";
import {edge,fascia,ivory,round,rubber,trim} from "./panel";
import {inceptors} from "./inceptors";

export function shell(scene:T.Scene,paint:T.Material){
  const b=model();
  function quad(color:string,a:V,d:V,e:V,f:V){
    b.faces(color,[a,d,e,a,e,f]);
  }
  const shoe:V=[0,-.436,-1.65],brow:V=[0,.53,-1.144];
  b.span(trim,shoe,brow,.081);
  b.span(rubber,[0,-.43,-1.606],[0,.53,-1.1],.055);
  b.box(edge,[0,.153,-1.245],.019,.094,.048);
  // Red and white eye-alignment references on the centre post.
  for(let i=-1;i<=1;i++)b.addOwned(new T.SphereGeometry(.011,10,6),i ? ivory:"#d9432c",[i*.021,.154,-1.216]);
  // Keep the back of the panel behind the sloped sill. A wide square
  // backing crossed the glass outboard and showed through the wet pane.
  b.box(trim,[0,-.976,-.88],2.328,1.35,.036);
  b.box(trim,[0,-1.315,-.18],3.7,.09,2.6);
  b.box(edge,[0,.685,.25],3.58,.16,2.06);
  const panes:Pane[]=[];
  for(const s of [-1,1]){
    const foot:V=[s*1.27,-.407,-.981],post:V=[s*1.184,.468,-.62];
    const sill:V=[s*1.646,-.391,-.084],top:V=[s*1.583,.429,-.113];
    const aft:V=[s*1.85,-.42,.966],roof:V=[s*1.726,.396,.894];
    const front:Pane=[shoe,foot,post,brow];
    quad(trim,[0,-.301,-.898],[0,-.301,-1.415],[s*1.164,-.301,-.93],[s*1.164,-.301,-.898]);
    if(s<0)panes.push(front,[foot,sill,top,post],[sill,aft,roof,top]);
    const hub=spindle(cockpitPane(front));
    hub[0]=s*Math.abs(hub[0]);
    b.addOwned(new T.SphereGeometry(.044,10,6),rubber,hub);
    for(const [a,d] of [[shoe,foot],[brow,post],[post,foot],[foot,sill],[post,top],[top,sill],[top,roof],[sill,aft],[aft,roof]]){
      b.span(rubber,a,d,.082);
      b.span(fascia,[a[0]*.974,a[1],a[2]+.028],[d[0]*.974,d[1],d[2]+.028],.057);
    }
    quad(edge,brow,post,[s*1.28,.615,-.12],[0,.615,-.12]);
    quad(fascia,post,top,[s*1.28,.615,-.12],[s*1.11,.606,-.49]);
    quad(edge,top,roof,[s*1.31,.615,.99],[s*1.28,.615,-.12]);
    quad(fascia,roof,aft,[s*1.8,-.61,1.5],[s*1.61,.6,1.5]);
    quad("#323e4c",shoe,foot,[s*.825,-.215,-.66],[0,-.215,-.66]);
    quad(trim,[s*.825,-.215,-.66],[s*.825,-1.28,-.66],[s*1.16,-1.28,-1],[s*1.16,-.32,-1]);
    // A level side console behind the instrument panel. The former
    // diagonal wall covered most of the tiller and the stick boot.
    const consoleFront:V=[s*.825,-.215,-.66],elbow:V=[s*.825,-.406,-.539],rear:V=[s*.834,-.406,-.069];
    const corner:V=[s*1.27,-.406,-.539];
    quad(trim,foot,corner,elbow,consoleFront);
    b.faces(trim,[foot,sill,corner]);
    quad(trim,corner,sill,rear,elbow);
    quad(fascia,sill,aft,[s*1.02,-.363,1.04],rear);
    quad(fascia,consoleFront,elbow,[s*.825,-1.28,-.539],[s*.825,-1.28,-.66]);
    quad(fascia,elbow,rear,[s*.834,-1.28,-.069],[s*.825,-1.28,-.539]);
    quad(trim,rear,[s*1.02,-.363,1.04],[s*1.02,-1.28,1.04],[s*.834,-1.28,-.069]);
    b.span(edge,[s*.136,.464,-1.074],[s*1.04,.428,-.702],.026);
    for(let i=0;i<6;i++){
      const t=(i+1)/7;
      b.addOwned(new T.CylinderGeometry(.006,.006,.01,8).rotateX(Math.PI/2),
        edge,[s*(1.27-.086*t)*.974,-.407+.875*t,-.918+.361*t]);
    }
    for(const k of [-1,1])round(b,trim,[s*.565+k*.244,-.535,.027],[.067,.095,.389],.027);
    round(b,trim,[s*.565,-.799,.079],[.49,.176,.584],.061);
    round(b,"#84909a",[s*.565,-.689,.039],[.462,.098,.499],.047);
    round(b,trim,[s*.565,-.424,.265],[.508,.753,.159],.058);
    round(b,"#778393",[s*.565,-.426,.17],[.442,.657,.099],.048);
    round(b,trim,[s*.565,-.006,.275],[.373,.224,.193],.058);
    for(let j=0;j<6;j++)b.box(fascia,[s*.565,-.611+j*.075,.119],.383,.006,.009);
    b.box(trim,[s*.2,.523,-.118],.41,.17,.953);
    for(let j=0;j<4;j++){
      const z=.221-j*.23;
      b.box(fascia,[s*.198,.438,z],.387,.021,.218);
      for(let k=0;k<7;k++)for(let t=0;t<3;t++){
        const x=s*(.046+k*.05),at=z+(t-1)*.068;
        b.box(rubber,[x,.427,at],.036,.027,.046);
        b.box(j===3 && k===1 ? "#dc4940":edge,[x,.409,at],.02,.012,.025);
        b.box(ivory,[x,.402,at],.013,.003,.003);
      }
    }
  }
  const controls=inceptors(scene,paint,b);
  mesh(scene,b.finish(),paint);
  return {controls,wipers:cockpitWipers(scene,panes)};
}
