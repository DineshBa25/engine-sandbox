import * as T from "three";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {alloy,finish,navy,paint,place,silver,steel,shadow} from "./shape";
import {panelScreens,placard} from "./instruments";
import type {Jet} from "./flight";

const panel="#46515f",rim="#121923",charcoal="#252e3b";

export function flightDeck(parent:T.Group){
  const root=place(parent,[0,0,0],"Flight deck");
  const b=model(),lit=model(),mat=alloy(.488,.165);
  mat.emissive.set("#15171e");
  b.box(charcoal,[-14.847,2.877,0],3.276,.188,3.054);
  b.box(panel,[-13.641,3.874,0],.059,2.452,3.377);
  b.box(rim,[-13.685,3.931,0],.029,2.061,.747);
  b.box(panel,[-13.708,3.931,0],.029,1.945,.685);
  b.box(steel,[-13.748,3.735,.211],.058,.051,.136);
  soft(b,charcoal,[-15.89,3.522,0],.399,.6,2.464,.076);
  soft(b,rim,[-15.918,3.914,0],.667,.208,2.296,.032);
  b.box(panel,[-15.719,3.511,0],.093,.637,2.439);
  soft(b,shadow,[-15.148,4.788,0],1.347,.103,1.072,.021);
  soft(b,panel,[-14.837,3.121,0],1.655,.304,.617,.026);
  b.box(rim,[-15.175,3.289,0],.671,.083,.62);
  for(let j=0;j<5;j++){
    const z=(j-2)*.482;
    b.box(rim,[-15.664,3.584,z],.059,.41,.432);
    for(const side of [-1,1]){
      for(const d of [-1,1])b.add(new T.CylinderGeometry(.006,.006,.016,8).rotateZ(Math.PI/2),
        steel,[-15.637,3.584+.185*d,z+side*.196]);
      b.add(new T.CylinderGeometry(.026,.027,.031,9).rotateZ(Math.PI/2),
        charcoal,[-15.633,3.324,z+.127*side]);
    }
  }
  const modes=placard(root,[-15.575,3.908,0],2.189,.166,["GEAR","A/T","IAS","HDG","ALT","V/S","AP","FLAPS"]);
  const banks=[
    ["LANDING","TAXI","BEACON","LOGO","WING"],
    ["L PACK","L BLEED","ISOL","R BLEED","R PACK"],
    ["L PUMP","X FEED","CTR L","CTR R","R PUMP"],
    ["GEN 1","BUS","BAT","STBY","GEN 2"],
    ["L WIPER","PROBE","WINDOW","PITOT","R WIPER"]
  ];
  banks.forEach((labels,i)=>placard(root,[-15.582+i*.225,4.73,0],1.029,.217,labels,true));
  for(let i=0;i<16;i++){
    const z=.1368*(i-7.5);
    const knob=i%2 ? .015:.022;
    b.add(new T.CylinderGeometry(knob,knob,.029,12).rotateZ(Math.PI/2),i%2 ? steel:paint,[-15.561,3.871,z]);
  }
  for(let i=0;i<14;i++)for(let j=0;j<10;j++){
    const x=-15.688+i*.081,z=(j-4.5)*.095;
    if(i%3===1)b.add(new T.CylinderGeometry(.018,.024,.032,10),silver,[x,4.707,z]);
    if(i%3===2)lit.box(j%4 ? "#7de8b2":"#faa657",[x,4.721,z],.01,.014,.024);
  }
  const yokes:T.Group[]=[],levers:T.Group[]=[];
  for(const side of [-1,1]){
    const z=side*.673;
    soft(b,navy,[-14.536,3.203,z],.644,.182,.607,.044);
    soft(b,shadow,[-14.211,3.641,z],.156,1.086,.598,.059,0,0,-.152);
    soft(b,panel,[-14.117,4.199,z],.181,.303,.426,.046);
    soft(b,charcoal,[-14.969,3.607,1.341*side],1.634,.306,.303,.089);
    b.span(panel,[-15.921,3.886,1.039*side],[-15.117,4.781,.943*side],.082);
    b.span(charcoal,[-15.667,3.821,1.081*side],[-14.298,3.763,1.516*side],.107);
    b.span(rim,[-15.735,3.808,.901*side],[-16.047,4.045,.139*side],.022);
    b.box(shadow,[-15.389,3.132,z],.089,.262,.507);
    for(const d of [-1,1]){
      b.add(new T.BoxGeometry(.092,.144,.166).rotateZ(-.26),steel,[-15.297,3.129,z+.128*d]);
      b.box(rim,[-15.371,3.246,z+.128*d],.13,.101,.168);
    }
    b.span(charcoal,[-15.287,2.957,z],[-15.109,3.501,z],.076);
    const g=place(root,[-15.042,3.478,z],"Yoke");
    yokes.push(g);
    const handle=model();
    soft(handle,rim,[0,0,0],.111,.114,.164,.037);
    soft(handle,panel,[.057,.005,0],.017,.081,.124,.005);
    for(const d of [-1,1]){
      handle.span(rim,[0,-.012,d*.044],[0,-.076,d*.138],.048);
      handle.span(rim,[0,-.076,d*.138],[0,-.043,d*.176],.048);
      soft(handle,rim,[0,.022,d*.178],.068,.163,.057,.018);
      handle.box(steel,[.031,.062,d*.175],.026,.045,.027);
      handle.box("#d72e20",[.02,.093,d*.159],.021,.015,.022);
    }
    finish(g,handle.finish(),mat);
    const controls=place(root,[-15.085,3.307,side*.05],"Thrust lever");
    const t=model();
    t.box(steel,[0,.076,0],.029,.177,.042);
    t.add(new T.CylinderGeometry(.037,.036,.083,16).rotateX(Math.PI/2),paint,[0,.181,0]);
    t.box(rim,[-.048,.191,0],.071,.027,.026);
    finish(controls,t.finish(),mat);levers.push(controls);
    b.box(panel,[-15.179,3.342,side*.236],.644,.034,.134);
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const u=-15.382+i*.049,v=side*(.183+j*.034);
      b.box(rim,[u,3.368,v],.038,.017,.026);
      lit.box("#e4c082",[u,3.378,v],.012,.004,.009);
    }
  }
  b.span(panel,[-16.388,3.96,0],[-15.545,4.811,0],.068);
  finish(root,b.finish(),mat);
  finish(root,lit.finish(),new T.MeshBasicMaterial({vertexColors:true}));
  const screens=panelScreens(root);
  root.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
  return {root,update:(s:Jet)=>{
    screens(s);
    modes(s);
    for(const g of yokes){g.rotation.x=-s.aileron*1.05;g.position.x=-15.042+.053*s.elevator;}
    for(const g of levers)g.rotation.z=1.15*s.throttle-.526;
  }};
}
