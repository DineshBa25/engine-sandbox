import * as T from "three";
import {model} from "../../harbor/model";
import {ink,slate,white,linen,walnut,oak,brass,teal,type House} from "../houseKit";
import {flowers,ring,soft,turn,type Builder} from "./decor";
import {appliances} from "./appliances";
import {simmer} from "./simmer";
import type {Point} from "../../plan";

const enamel="#294440",gold="#d6ab68",steel="#adb4b0";
function pantry(b:Builder,h:House) {
  b.box(walnut,[4.455,1.898,14.811],6.998,3.69,.12);
  for(let j=0;j<6;j++) for(let i=0;i<21;i++) {
    const x=2.322+i*.267+(j%2)*.133;
    b.box(["#859994","#92a29e","#acbdb5","#98aea4"][(i*7+j*3)%4],
      [x,1.171+j*.146,14.723],.26,.14,.031);
  }
  for(const [a,w] of [[3.015,1.565],[6.931,3.14]]){
    b.box(ink,[a,.53,14.368],w,.914,.737);
    soft(b,white,[a,1.029,14.27],w,.1,1.081,.026);
  }
  for(let i=0;i<8;i++) {
    const x=2.623+i*.784;
    if(i===2 || i===3) continue;
    for(let j=0;j<3;j++) {
      b.box(enamel,[x,.283+j*.28,13.974],.771,.266,.066);
      b.box(gold,[x,.346+j*.28,13.912],.34,.024,.058);
    }
    if(i===6 || i===7) continue;
    b.box(walnut,[x,2.81,14.453],.773,1.725,.611);
    b.box(oak,[x,2.81,14.141],.702,1.609,.029);
    b.box(walnut,[x,2.81,14.114],.593,1.498,.027);
    b.box(gold,[x+(i%2 ? -.294:.294),2.284,14.055],.031,.399,.107);
    h.glow.box("#fff3bc",[x,1.947,14.203],.71,.023,.082);
  }
  b.box(walnut,[4.581,3.058,14.41],1.568,1.225,.762);
  for(const y of [2.704,3.25]) {
    b.box(oak,[4.581,y,14.139],1.469,.418,.338);
    b.box(gold,[4.581,y-.106,13.94],.695,.037,.078);
  }
  // Open recess with spice jars and stacks of stoneware.
  for(const y of [1.941,2.48,3.056,3.605]) {
    b.box(oak,[7.259,y,14.424],1.596,.059,.62);
    h.glow.box("#ffde9d",[7.259,y-.039,14.272],1.556,.025,.046);
    if(y>3.5) continue;
    for(let i=0;i<5;i++) {
      const x=6.708+i*.276;
      if(y>2.4 && i%2) {
        for(let j=0;j<4;j++) turn(b,j%2 ? white:linen,[x,y+.032+j*.065,14.349],[[.076,0],[.134,.083],[0,.079]],10);
      } else {
        const a=.189+.077*((i+1)%3);
        b.add(new T.CylinderGeometry(.098,.106,a,10),[teal,"#b25634",white,oak,"#899a75"][i],[x,y+.03+a*.5,14.33]);
        b.add(new T.CylinderGeometry(.099,.099,.031,10),brass,[x,y+.031+a,14.33]);
        b.box(white,[x,y+.029+a*.5,14.228],.103,.064,.02);
      }
    }
  }
  b.box(walnut,[4.582,.799,14.362],1.565,1.409,.716);
  b.box(enamel,[4.582,.296,13.985],1.554,.418,.058);
  b.box(gold,[4.582,.368,13.908],.616,.027,.114);
  h.solid(4.796,14.287,7.643,1.11,1.088);
  for(const x of [1.66,3.81,6.37,8.29]) h.lighting.light(x,13.866,2.28);
}

function espresso(b:Builder,h:House) {
  const x=8.236;
  b.box(white,[8.12,1.027,13.757],.953,.103,.489);
  soft(b,ink,[x,1.365,14.024],.611,.569,.401,.056);
  soft(b,"#944534",[x,1.585,13.914],.628,.234,.533,.065);
  b.box(steel,[x,1.107,13.755],.579,.062,.46);
  b.add(new T.CylinderGeometry(.081,.067,.076,16),steel,[x,1.432,13.658]);
  b.box(ink,[x+.142,1.456,13.658],.264,.041,.046);
  for(let j=-1;j<=1;j++) b.add(new T.CylinderGeometry(.036,.036,.049,12).rotateX(Math.PI/2),
    j ? gold:white,[x+.145*j,1.583,13.643]);
  turn(b,white,[x,1.142,13.658],[[.051,0],[.079,.116],[.065,.116],[.061,.026],[0,.026]]);
  b.add(new T.TorusGeometry(.035,.009,5,14),white,[x+.085,1.207,13.658]);
  b.add(new T.CylinderGeometry(.061,.061,.009,16),"#563422",[x,1.239,13.658]);
  const stream=new T.Mesh(new T.CylinderGeometry(.006,.009,.166,8),new T.MeshBasicMaterial({color:"#773618"}));
  stream.position.set(x,1.315,13.658);
  stream.visible=false;
  h.room.add(stream);
  h.action(8.23,13.01,1.43,"Kitchen / espresso","Pull espresso","Stop brew",on=>{
    stream.visible=on;
    return on ? "Espresso pouring into the cup.":"Espresso ready.";
  });
}

export function kitchen(h:House) {
  const b=model();
  pantry(b,h);
  const doors=appliances(h,b);
  espresso(b,h);
  h.pot(1.28,6.15,.446);
  h.pot(10.969,13.857,.376);
  h.solid(4.86,11,5.88,1.55,1.12);
  b.box(enamel,[4.86,.579,11.156],5.624,.98,1.207);
  for(let i=0;i<56;i++) b.box(i%2 ? walnut:oak,[2.102+i*.1,.569,10.535],.068,.974,.099);
  b.box(brass,[4.86,.199,10.478],5.649,.039,.055);
  soft(b,white,[4.86,1.067,11],5.927,.103,1.569,.038);
  for(const x of [1.961,7.759]) soft(b,white,[x,.566,11],.123,1.01,1.551,.022);
  for(let i=0;i<4;i++) {
    const x=2.808+i*1.393;
    h.solid(x,9.678,.575,.588,1.177);
    soft(h.cloth,"#a45535",[x,.785,9.678],.616,.134,.554,.066);
    soft(h.cloth,"#b26343",[x,1.051,9.431],.602,.444,.103,.05,-.19);
    for(const s of [-1,1]) for(const d of [-1,1])
      b.span(walnut,[x+s*.252,.072,9.678+d*.219],[x+s*.201,.768,9.678+d*.177],.041);
    b.box(brass,[x,.339,9.875],.476,.043,.042);
    b.box(ink,[x,3.244,11],.017,1.301,.017);
    turn(b,enamel,[x,2.418,11],[[.357,0],[.344,.062],[.167,.221],[.078,.286],[.064,.404],[0,.41]]);
    ring(b,brass,[x,2.421,11],.353,.012);
    h.glow.add(new T.CylinderGeometry(.322,.32,.017,24),"#ffe5ac",[x,2.415,11]);
    h.lighting.light(x,11,2.81);
  }
  b.box(ink,[3.51,1.129,11],1.109,.027,.811);
  const rings=model();
  for(const z of [10.812,11.19]) for(const x of [3.221,3.81]){
    ring(b,slate,[x,1.146,z],.17,.007);
    for(let i=0;i<3;i++) ring(rings,"#ff5017",[x,1.15,z],.076+.025*i,.009);
  }
  const heat=h.movable(h.room,rings,"Kitchen / radiant hobs",new T.MeshBasicMaterial({vertexColors:true}));
  heat.visible=false;
  h.action(3.5,12.257,1.1,"Kitchen / hob","Heat hob","Turn off hob",on=>{
    heat.visible=on;return on ? "Radiant burners warming up.":"Hob off.";
  });
  turn(b,slate,[3.22,1.162,10.812],[[0,0],[.135,0],[.174,.089],[.163,.093],[.12,.016],[0,.016]]);
  b.box(walnut,[2.938,1.243,10.812],.294,.036,.073);
  const steam=simmer(h,b);
  soft(b,oak,[4.986,1.144,11.143],.94,.053,.577,.024);
  for(let j=0;j<6;j++) b.add(new T.IcosahedronGeometry(.083,1),j%2 ? "#bb3617":"#e88a15",
    [4.74+j%3*.139,1.245,11.021+Math.floor(j/3)*.214]);
  b.box(steel,[5.211,1.185,11.167],.071,.019,.302);
  b.box(ink,[5.211,1.199,11.412],.051,.056,.179);
  for(const x of [4.602,4.756]) {
    turn(b,teal,[x,1.12,10.595],[[.066,0],[.066,.226],[.029,.272],[.029,.389],[0,.389]]);
    b.box(linen,[x,1.228,10.531],.071,.106,.012);
  }
  b.box(steel,[6.392,1.128,11],1.123,.018,.692);
  soft(b,"#49585b",[6.392,1.136,11],1.031,.019,.604,.009);
  b.add(new T.TorusGeometry(.187,.024,8,18,Math.PI).rotateY(Math.PI/2),brass,[6.392,1.439,11.193]);
  b.add(new T.CylinderGeometry(.029,.031,.334,12),brass,[6.392,1.283,11.38]);
  for(const s of [-1,1]) b.box(gold,[6.392+s*.158,1.185,11.38],.059,.136,.058);
  const water=new T.Mesh(new T.CylinderGeometry(.012,.027,.309,10),
    new T.MeshBasicMaterial({color:0xb4e0e8,transparent:true,opacity:.76}));
  water.position.set(6.392,1.29,11.006);
  water.visible=false;h.room.add(water);
  h.action(6.39,12.25,1.17,"Kitchen / sink","Run faucet","Close faucet",on=>{
    water.visible=on;return on ? "Water running.":"Faucet closed.";
  });
  flowers(b,7.346,1.119,10.717,.164,teal);
  h.decor(b,"Kitchen / walnut, soapstone and hand-thrown ceramics");
  let last=0;
  function update(p:Point & {height?:number},time:number){
    doors.update(p,time);
    steam(time,T.MathUtils.clamp(time-last,0,.14),heat.visible);
    last=time;
  }
  return {update,blocked:doors.blocked};
}
