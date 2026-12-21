import * as T from "three";
import {type Kit,ivory,gold} from "../kit";
import {abyss} from "../sites";
import {soft,turn,ring,planter,flowers,volumes,type Builder} from "../../highlands/interiors/decor";
import {booths,seats,chair,consoleX} from "./plan";

const walnut="#562d21",wood="#914529",teal="#0b555f",ink="#081c2c",brass="#dfa45e";
const honey="#ffce7a",ice="#66f6ee",front=-Math.PI/2;
type V=[number,number,number];

export function diveFront({b,lit,sign}:Kit){
  const {entry:x,centre:z,door}=abyss;
  b.box(ink,[x-.31,3.93,z],.81,1.36,10.11);
  sign(x-.72,3.808,z,4.014,.951,front,"O R C A   L O U N G E","TIDEWATER    /    B6",ice);
  for(const d of [-1,1]){
    const v=z+d*(door+1.31);
    b.box(teal,[x-.266,1.664,v],.712,3.392,2.632);
    for(let j=-6;j<=6;j++)b.box(walnut,[x-.618,1.654,v+.192*j],.106,3.251,.129);
    for(const y of [3.391,4.288])lit.box(honey,[x-.726,y,v],.036,.027,2.949);
    for(let j=0;j<3;j++){
      const u=x-.542-.116*j;
      b.box(gold,[u,1.682,z+d*(door+.111*j)],.09,3.342,.065);
      lit.box(ice,[u,1.674,z+d*(door+.111*j-.046)],.041,3.28,.017);
    }
    for(const r of [.719,.593,.328])b.add(new T.TorusGeometry(r,.034,6,40).rotateY(front),brass,[x-.789,2.073,v]);
    for(let i=-9;i<=9;i++){
      const h=.073+.812*(.5+.5*Math.cos(i*1.818))*Math.exp(-.103*Math.abs(i));
      lit.box(ice,[x-.838,2.073,v+i*.106],.038,h,.031);
    }
    sign(x-.734,.754,v,2.081,.492,front,d<0 ? "THE SOUND":"THE CHANNEL",
      d<0 ? "TAKE A LISTENING SEAT":"WATCH THE POD",brass);
  }
}

function chandelier({b,lit}:Kit,x:number,z:number,r:number){
  for(let j=0;j<3;j++){
    const radius=r*(1-j*.232),h=3.941-.297*j;
    ring(b,brass,[x,h,z],radius,.06);
    ring(lit,honey,[x,h-.076,z],radius,.024);
    ring(b,brass,[x,h-.27,z],radius,.034);
    const n=40-j*6;
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n,u=x+radius*Math.cos(a),v=z+radius*Math.sin(a);
      lit.add(new T.OctahedronGeometry(.066).scale(1,2.851,1),i%3 ? ivory:honey,[u,h-.145,v]);
      if(i%5===0)b.span(gold,[u,h,v],[x+(u-x)*.3,4.413,z+(v-z)*.3],.019);
    }
  }
  turn(lit,honey,[x,2.738,z],[[0,0],[.132,.234],[.062,.36],[0,.418]]);
}

function rail(b:Builder,x:number,z:number,y:number,length:number,color=gold){
  b.add(new T.CylinderGeometry(.037,.037,length,12).rotateX(Math.PI/2),color,[x,y,z]);
}

function booth(k:Kit,x:number,d:number){
  const {b,lit,sign}=k,z=d*6.38;
  // Channel-stitched mohair, piping and marble cocktail tables.
  soft(b,ink,[x,.213,z],3.49,.37,1.06,.066);
  soft(b,teal,[x,.471,z],3.42,.232,1.03,.089);
  for(let i=-7;i<=7;i++){
    const u=x+.226*i;
    const h=1.098-.0069*i*i;
    soft(b,i%2 ? "#075460":"#0a6067",[u,h*.5+.49,z+.401*d],.228,h,.311,.11);
    soft(b,gold,[u,h+.48,z+.401*d],.228,.043,.207,.018);
  }
  for(const s of [-1,1]){
    soft(b,teal,[x+s*1.612,.711,z],.253,.406,1.085,.112);
    soft(b,s*d===1 ? "#d17f47":ivory,[x+1.242*s,.879,z-.151*d],.588,.612,.249,.077,d*-.28,0,-s*.141);
    const u=x+1.807*s;
    b.box(walnut,[u,2.19,7.123*d],.311,4.381,.512);
    lit.box(honey,[u,2.57,6.818*d],.158,1.126,.184);
    for(const h of [1.98,3.16])b.box(gold,[u,h,6.847*d],.247,.115,.321);
  }
  const v=d*5.283;
  turn(b,brass,[x,0,v],[[0,.035],[.396,.036],[.373,.084],[.1,.18],[.081,.559],[.338,.655]]);
  turn(b,"#dbd3c4",[x,.632,v],[[.682,0],[.728,.056],[.706,.11],[0,.11]],32);
  ring(b,brass,[x,.678,v],.721,.018);
  flowers(b,x-.147,.748,v-.127*d,.108,teal);
  volumes(b,x+.287,.749,v+.119*d);
  // The porthole map is built into the panelling, not a free-standing sign.
  for(const r of [.694,.771,.928])b.add(new T.TorusGeometry(r,r>.8 ? .019:.047,7,48),gold,[x,2.698,7.081*d]);
  b.add(new T.CircleGeometry(.67,40),ink,[x,2.698,7.045*d]);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    lit.add(new T.OctahedronGeometry(.035),honey,[x+.91*Math.sin(a),2.698+.91*Math.cos(a),7.04*d]);
    for(const s of [-1,1]){
      const p=(a:number,r:number):V=>[x+Math.sin(a)*r,2.698+Math.cos(a)*r,7.027*d];
      b.faces(s<0 ? brass:ivory,[p(a,.025),p(a+.256*s,.178),p(a,i%3 ? .394:.627)]);
    }
  }
  const y=1.82;
  sign(x,y,7.003*d,1.207,.24,d>0 ? Math.PI:0,x<5 ? "TIDEWATER":"PORT ALDER","",gold);
}

function station({b,lit,sign}:Kit,z:number){
  const x=chair,u=consoleX;
  turn(b,brass,[x,0,z],[[.434,0],[.432,.094],[.14,.116],[.108,.309],[.34,.398]]);
  soft(b,walnut,[x,.421,z],.864,.199,.946,.079);
  soft(b,"#166879",[x,.538,z],.851,.212,.821,.092);
  soft(b,ink,[x-.407,.828,z],.222,.961,1.011,.108,0,0,.118);
  soft(b,brass,[x-.45,1.257,z],.183,.065,.964,.032,0,0,.118);
  for(let j=-3;j<=3;j++)soft(b,teal,[x-.283,.945,z+.119*j],.159,.682,.127,.061,0,0,.118);
  for(const d of [-1,1]){
    for(const dir of [-1,1])b.box(brass,[x+.219*dir,.633,z+d*.431],.047,.421,.071);
    soft(b,teal,[x,.823,z+d*.441],.762,.145,.154,.065);
    b.box(wood,[u,.463,z+d*.727],.318,.908,.099);
    b.box(gold,[u,.137,z+d*.727],.327,.056,.118);
    for(let j=0;j<3;j++)b.add(new T.CylinderGeometry(.034,.034,.049,12).rotateZ(Math.PI/2),
      j===0 ? ivory:gold,[u-.173,.964,z+d*(.438+.098*j)]);
  }
  rail(b,u-.161,z,.229,1.493);
  soft(b,walnut,[u,.87,z],.548,.108,1.738,.039);
  soft(b,brass,[u,.911,z],.554,.025,1.745,.01);
  soft(b,ink,[u,.995,z],.31,.203,1.453,.028);
  lit.box("#032637",[u-.157,.994,z],.009,.174,.753);
  sign(u-.165,1.058,z-.524,.272,.065,front,"HYDROPHONE","",ice);
  for(let j=0;j<9;j++){
    const v=z+.406+.031*j;
    lit.box(j<6 ? ice:honey,[u-.16,1.049,v],.013,.031,.017);
  }
  turn(b,brass,[u,.915,z+.813],[[.067,0],[.065,.042],[.021,.08],[.017,.274],[.049,.313]]);
  lit.add(new T.SphereGeometry(.081,12,8),honey,[u,1.256,z+.813]);
}

function compass({b,lit}:Kit,x:number){
  const z=0;
  for(const r of [1.1,2.331,2.433,2.641,2.874])ring(b,brass,[x,.003,z],r,.011);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    const p=(a:number,r:number):V=>[x+Math.cos(a)*r,.012,z+Math.sin(a)*r];
    b.span(gold,p(a,2.451),p(a,i%3 ? 2.556:2.808),.017);
    if(i%3!==0)continue;
    for(const d of [-1,1]){
      b.faces(d<0 ? ivory:gold,[p(a,0),p(a+.194*d,.62),p(a,i%12===0 ? 2.318:i%6===0 ? 1.92:1.17)]);
      b.faces(teal,[p(a+.194*d,.643),p(a+.185*d,2.29),p(a,i%6===0 ? 2.223:1.501)]);
    }
    lit.add(new T.OctahedronGeometry(.042).scale(1,.186,1),honey,p(a+.19,2.749));
  }
}

export function salon(k:Kit){
  const {b,lit,sign}=k;
  b.box("#23313a",[7.5,-.135,0],15.16,.27,15);
  b.box(ink,[7.5,4.49,0],15.04,.24,15);
  b.box(walnut,[.214,3.841,0],.44,1.154,14.9);
  sign(.448,3.799,0,2.941,.732,Math.PI/2,"TIDEWATER","LIFTS   /   PARKING",ice);
  for(const d of [-1,1]){
    b.box(walnut,[.226,1.684,d*4.824],.429,3.398,5.219);
    for(let j=0;j<3;j++){
      const v=d*(2.962+j*1.435);
      b.box(ink,[.453,2.226,v],.079,2.214,1.378);
      for(const h of [1.21,3.241])b.box(gold,[.498,h,v],.027,.022,1.308);
      b.add(new T.TorusGeometry(.478,.018,6,38).rotateY(front),gold,[.503,2.304,v]);
      for(let i=-7;i<=7;i++){
        const h=.092+.77*(.5+.5*Math.cos(i*(j+1)*.883))*Math.exp(-.121*Math.abs(i));
        lit.box(ice,[.523,2.305,v+.069*i],.026,h,.014);
      }
      sign(.504,1.509,v,1.023,.238,Math.PI/2,["ORCA CLICKS","WHALE SONG","ECHO SONAR"][j],"",ice);
    }
    b.box(walnut,[7.5,2.193,d*7.37],15,4.411,.361);
    for(let j=0;j<79;j++)b.box(j%3 ? wood:walnut,[.182+j*.187,2.203,d*7.154],.135,4.34,.104);
    for(const h of [.127,.309,3.861,4.093]){
      b.box(gold,[7.537,h,7.072*d],14.827,.047,.086);
      b.box(honey,[.459,h,4.828*d],.058,.035,5.035);
    }
    for(const x of booths)booth(k,x,d);
    for(const x of [1.01,5.042,8.996,13.41])planter(b,x,5.31*d,.405,0);
    for(const z of [3.018,3.161,4.2,6.942]){
      b.box(brass,[7.472,4.343,z*d],14.96,.064,.037);
      if(z>4)b.box(gold,[7.501,.006,z*d],14.948,.01,.036);
    }
    lit.box(honey,[7.507,4.216,6.976*d],14.996,.074,.072);
    for(const x of [1.214,5.043,8.899,12.77]){
      b.box(wood,[x,4.234,d*5.632],.217,.328,3.02);
      lit.box(honey,[x,4.062,d*5.632],.083,.029,2.87);
    }
    for(const x of [2.858,7.202,11.003]){
      b.box(ink,[x,.01,5.878*d],3.756,.019,2.411);
      for(const h of [4.836,4.955])b.box(brass,[x,.021,h*d],3.624,.011,.022);
    }
    b.box(ink,[14.679,2.221,6.924*d],.772,4.443,.592);
    for(let j=0;j<4;j++){
      b.box(gold,[14.257,2.19,(6.667+j*.146)*d],.104,4.389,.039);
      lit.box(ice,[14.211,2.217,(6.722+j*.146)*d],.051,4.268,.02);
    }
    sign(10.983,2.372,7.055*d,2.949,.751,d>0 ? Math.PI:0,"THE CHANNEL","SEAT   /   TUNE THE HYDROPHONE",ice);
  }
  for(const y of [.138,4.199]){
    b.box(ink,[14.676,y,0],.732,.354,13.53);
    for(const h of [-.075,.075])lit.box(ice,[14.301,y+h,0],.044,.022,13.497);
  }
  rail(b,13.99,0,.808,13.33);
  rail(b,13.99,0,.206,13.33);
  for(let j=-3;j<=3;j++)b.box(brass,[13.99,.436,j*2.192],.046,.864,.046);
  compass(k,5.051);
  chandelier(k,5.051,0,1.817);
  for(const z of seats)station(k,z);
}
