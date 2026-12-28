import * as T from "three";
import {model} from "../../city/harbor/model";
import {mesh} from "../geometry";
import {type V} from "../jet/shape";
import {edge,fascia,ivory,round,rubber,trim} from "./panel";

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
  b.box(trim,[0,-.976,-1.097],2.63,1.35,.47);
  b.box(trim,[0,-1.315,-.18],3.7,.09,2.6);
  b.box(edge,[0,.685,.25],3.58,.16,2.06);
  for(const s of [-1,1]){
    const foot:V=[s*1.27,-.407,-.981],post:V=[s*1.184,.468,-.62];
    const sill:V=[s*1.646,-.391,-.084],top:V=[s*1.583,.429,-.113];
    const aft:V=[s*1.85,-.42,.966],roof:V=[s*1.726,.396,.894];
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
    quad(trim,foot,sill,[s*.884,-.35,-.069],[s*.825,-.215,-.66]);
    quad(fascia,sill,aft,[s*1.02,-.363,1.04],[s*.884,-.35,-.069]);
    quad(fascia,[s*.825,-.215,-.66],[s*.884,-.35,-.069],[s*.884,-1.28,-.069],[s*.825,-1.28,-.66]);
    quad(trim,[s*.884,-.35,-.069],[s*1.02,-.363,1.04],[s*1.02,-1.28,1.04],[s*.884,-1.28,-.069]);
    b.span(edge,[s*.136,.464,-1.074],[s*1.04,.428,-.702],.026);
    for(let i=0;i<6;i++){
      const t=(i+1)/7;
      b.addOwned(new T.CylinderGeometry(.006,.006,.01,8).rotateX(Math.PI/2),
        edge,[s*(1.27-.086*t)*.974,-.407+.875*t,-.918+.361*t]);
    }
    // Armrests, sidestick, tiller and rudder pedals.
    round(b,trim,[s*.993,-.543,-.124],[.23,.3,.737],.026);
    round(b,fascia,[s*.995,-.405,-.273],[.195,.034,.369],.014);
    b.addOwned(new T.TorusGeometry(.068,.012,7,22).rotateX(1.08),rubber,[s*.981,-.321,-.366]);
    b.addOwned(new T.CylinderGeometry(.023,.031,.07,14),edge,[s*.981,-.357,-.366]);
    for(let k=0;k<5;k++)b.addOwned(new T.CylinderGeometry(.039-k*.004,.039-k*.004,.012,12),
      k%2 ? trim:rubber,[s*.963,-.39+k*.012,-.152]);
    b.span(rubber,[s*.963,-.35,-.152],[s*.95,-.213,-.184],.035);
    round(b,rubber,[s*.948,-.218,-.18],[.059,.059,.067],.019);
    b.addOwned(new T.SphereGeometry(.012,10,8),"#e33329",[s*.935,-.209,-.149]);
    for(const k of [-1,1]){
      const x=s*.523+k*.105;
      b.span(trim,[x,-1.216,-.731],[x,-1.056,-.625],.043);
      b.box(edge,[x,-1.046,-.611],.116,.181,.034);
      for(let j=0;j<6;j++)b.box(rubber,[x,-1.101+j*.022,-.59],.092,.009,.009);
      round(b,trim,[s*.565+k*.244,-.535,.027],[.067,.095,.389],.027);
    }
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
  mesh(scene,b.finish(),paint);

  // Both windshields slope up and back from the sill. Each arm and rubber
  // blade rotate together in the local plane of that pane.
  const wipers=[-1,1].map(side=>{
    b.span(rubber,[0,0,0],[.33,.062,0],.017);
    b.span(trim,[.33,.062,0],[.674,.024,0],.016);
    b.span(rubber,[.384,.024,0],[.976,.024,0],.017);
    b.box(edge,[.662,.024,0],.08,.028,.021);
    b.addOwned(new T.CylinderGeometry(.037,.037,.051,12).rotateX(Math.PI/2),rubber,[0,0,0]);
    const mount=new T.Group();
    mount.position.set(side*.099,-.372,-1.554);
    mount.rotation.order="YXZ";mount.rotation.y=-side*.485;mount.rotation.x=.432;
    mount.scale.x=side;
    scene.add(mount);
    return mesh(mount,b.finish(),paint);
  });
  return (seconds:number,rain:number)=>{
    const sweep=.592*(1-Math.cos(seconds*4.76))*rain;
    for(const wiper of wipers)wiper.rotation.z=sweep;
  };
}
