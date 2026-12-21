import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {ink,brass,linen,teal,white,walnut,oak,type House} from "../houseKit";
import {soft,turn,ring,type Builder} from "./decor";
import {cinemaSeats,screening} from "../cinema/screening";
import {posters} from "../cinema/posters";

const leather="#843435",oxblood="#542428",coal="#191820",gold="#d8a354";

function recliner(h:House,b:Builder,x:number,z:number,index:number) {
  h.solid(x,z,1.118,1.51,1.302);
  b.box(ink,[x,.195,z],.867,.253,1.116);
  soft(h.cloth,oxblood,[x,.371,z-.067],1.022,.283,1.182,.118);
  soft(h.cloth,leather,[x,.526,z-.152],.823,.192,.859,.091);
  soft(h.cloth,oxblood,[x,.841,z+.506],1.006,.978,.277,.136,.179);
  soft(h.cloth,leather,[x,.929,z+.348],.764,.789,.19,.09,.187);
  soft(h.cloth,leather,[x,.733,z+.193],.731,.224,.179,.087,.283);
  soft(h.cloth,"#a3453c",[x,1.222,z+.349],.872,.291,.237,.116,.214);
  for(const s of [-1,1]){
    const u=x+s*.495;
    soft(h.cloth,oxblood,[u,.456,z],.176,.59,1.26,.078);
    soft(h.cloth,leather,[u,.754,z-.039],.183,.098,1.174,.047);
    ring(b,brass,[u,.812,z-.409],.067,.009);
    b.add(new T.CylinderGeometry(.064,.064,.016,10),ink,[u,.809,z-.409]);
    const led= index===2 ? "#ffbb71":"#eb9653";
    h.glow.box(led,[x+.319*s,.247,z+.575],.12,.016,.031);
    if(s===1 && index%2===1) {
      turn(b,index===3 ? teal:"#bc4336",[u,.816,z-.409],[[.05,0],[.073,.206],[0,.206]],12);
      b.box(white,[u,1.107,z-.409],.012,.164,.012);
      ring(b,white,[u,1.021,z-.409],.07,.01);
    }
  }
}

function speaker(b:Builder,x:number) {
  soft(b,coal,[x,1.172,-13.941],.558,2.169,.633,.045);
  b.box(ink,[x,.136,-13.905],.61,.119,.674);
  for(let j=0;j<4;j++){
    const y=.456+.486*j,r=j===3 ? .112:.198;
    b.add(new T.TorusGeometry(r,.019,6,17),j===3 ? brass:"#434046",[x,y,-13.607]);
    b.add(new T.CylinderGeometry(.054,r,.079,18).rotateX(Math.PI/2),"#302d32",[x,y,-13.579]);
    b.add(new T.SphereGeometry(r*.338,9,6),ink,[x,y,-13.543]);
  }
}

function refreshments(h:House,b:Builder) {
  const rnd=seeded(881);
  h.solid(11.28,-11.675,1.08,4.8,1.08);
  b.box(walnut,[11.328,.574,-11.675],.945,.998,4.75);
  soft(b,linen,[11.273,1.09,-11.675],1.12,.096,4.793,.038);
  for(let i=0;i<6;i++){
    const z=-13.606+i*.771;
    b.box(oak,[10.852,.572,z],.062,.872,.737);
    b.box(brass,[10.778,.811,z],.094,.031,.303);
  }
  // Glazed brass popcorn kettle with a scalloped red canopy.
  const red="#9a2825",x=11.167,z=-11.003;
  soft(b,red,[x,1.276,z],.741,.28,.995,.051);
  soft(b,red,[x,2.324,z],.814,.223,1.101,.069);
  h.glass.box("#ffedce",[x,1.828,z],.699,.814,.927);
  for(const s of [-1,1])for(const k of [-1,1])
    b.box(brass,[x+s*.341,1.811,z+k*.46],.042,.84,.042);
  b.box(brass,[x,2.124,z],.114,.251,.108);
  turn(b,"#514039",[x,1.853,z],[[0,0],[.171,.033],[.216,.176],[.222,.212],[0,.212]]);
  for(let i=0;i<10;i++) {
    b.box(i%2 ? red:white,[x-.406,2.231,z-.473+i*.105],.021,.129,.104);
    b.add(new T.SphereGeometry(.052,6,4),i%2 ? red:white,[x-.403,2.164,z-.473+i*.105]);
  }
  for(let i=0;i<169;i++){
    const a=rnd()-.5,d=rnd()-.5;
    b.add(new T.IcosahedronGeometry(.052),i%3 ? "#f1bb63":"#fff6b4",[x+a*.561,1.45+rnd()*.236*(1-Math.abs(a)),z+d*.79]);
  }
  for(let j=0;j<6;j++){
    const u=11.046+.293*(j%2),v=-12.667+.309*Math.floor(j/2);
    turn(b,red,[u,1.138,v],[[.086,0],[.123,.279],[0,.279]],11);
    for(let k=0;k<11;k++){
      const a=k*Math.PI*2/11;
      b.span(white,[u+.086*Math.cos(a),1.159,v+.086*Math.sin(a)],[u+.118*Math.cos(a),1.416,v+.118*Math.sin(a)],.023);
      b.add(new T.IcosahedronGeometry(.036),k%2 ? "#fff9ba":"#f9c466",[u+.087*Math.sin(a),1.42+rnd()*.022,v+.086*Math.cos(a)]);
    }
  }
  h.lamp(11.26,-11.865,2.96);
  h.pot(11.274,-8.869,.328);
}


export function theatre(h:House) {
  const b=model(),stars=seeded(7234);
  h.solid(4,-14.693,7.986,.28,3.852);
  b.box(coal,[4,1.987,-14.712],7.925,3.817,.234);
  b.box(gold,[4,2.096,-14.591],6.818,2.97,.023);
  b.box("#252634",[4,2.096,-14.578],6.773,2.924,.016);
  b.box("#24212b",[4,.084,-10.279],7.905,.036,9.009);
  b.box(coal,[4,3.821,-10.141],7.898,.131,8.848);
  b.box(walnut,[4,.182,-14.012],7.849,.212,1.288);
  h.glow.box("#efa852",[4,.173,-13.363],7.78,.034,.016);
  for(const s of [-1,1]) {
    speaker(b,4+s*3.571);
    const x=4+s*3.863;
    h.solid(4+s*3.571,-13.941,.548,.65,2.26);
    h.glow.box("#f6b459",[x,3.748,-10.168],.052,.031,8.807);
    b.box(gold,[x,.116,-10.311],.036,.018,8.913);
    for(let j=0;j<4;j++) {
      const z=-6.726-1.843*j;
      b.box(walnut,[x,3.715,z],.137,.207,1.784);
      h.glow.box("#f9ac62",[x-s*.046,3.668,z],.049,.118,1.713);
    }
  }
  // A dark ceiling inset with scattered fibre-optic pinpoints.
  for(let j=0;j<295;j++) {
    const x=.432+stars()*7.1,z=-6.026-stars()*8.17,r=.006+stars()*.012;
    h.glow.faces(j%3 ? "#fff4da":"#a8dcff",[[x-r,3.746,z-r],[x+r,3.746,z],[x,3.746,z+r]]);
  }
  cinemaSeats.forEach(({x,z},i)=>recliner(h,b,x,z,i));
  h.decor(b,"Screening room / red leather and star ceiling");
  b.box(ink,[4,3.533,-7.303],.104,.461,.12);
  soft(b,"#373540",[4,3.296,-7.328],.559,.272,.523,.054);
  b.add(new T.CylinderGeometry(.081,.094,.087,17).rotateX(Math.PI/2),gold,[4,3.289,-7.612]);
  for(let i=0;i<6;i++)b.box(ink,[3.812,3.239+i*.023,-7.594],.116,.012,.02);
  posters(h,b);
  for(let i=0;i<4;i++)h.glow.box(i===0 ? "#79e4c7":"#f9b768",[3.875+i*.084,1.419,-5.426],.049,.107,.018);
  refreshments(h,b);
  h.decor(b,"Screening room / concession");
  const blinds=model();
  for(let j=0;j<70;j++) {
    blinds.add(new T.CylinderGeometry(.094,.102,3.622,6),j%2 ? oxblood:"#46202b",[.237+.119*(j%2),1.935,-14.457+j*.133]);
    if(j<30) blinds.add(new T.CylinderGeometry(.095,.108,3.684,6),oxblood,[8.033+j*.133,1.971,-14.409+.115*(j%2)]);
  }
  blinds.box(oxblood,[8.037,1.99,-14.519],.344,3.876,.157);
  const drapes=h.movable(h.room,blinds,"Theatre / blackout curtains");
  const lens=new T.Mesh(new T.CircleGeometry(.062,16),new T.MeshBasicMaterial({color:0x9bc1ff}));
  lens.rotation.y=Math.PI;lens.position.set(4,3.289,-7.66);h.room.add(lens);
  return screening(h,drapes,lens);
}
