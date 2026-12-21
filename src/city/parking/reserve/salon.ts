import * as T from "three";
import {ring,soft,turn} from "../../highlands/interiors/decor";
import {kit,ivory,gold,type Kit} from "../kit";
import {exchange,vault} from "../sites";
import {hallName,stones,iris} from "./plan";
import {installGems} from "./stones";

type V=[number,number,number];
const jade="#143637",ink="#131f23",mint="#29726b",copper="#935636",bronze="#915d36",shine="#ffcd81";
const end=vault.end-vault.entry,half=vault.half;
const tau=Math.PI*2;

function hall({b,lit,sign}:Kit){
  const x=iris.x;
  b.box(ink,[end/2,-.091,0],end,.18,2*half);
  b.box(ink,[end/2,4.348,0],end,.188,2*half);
  b.box(jade,[end,2.141,0],.222,4.334,2*half);
  for(const s of [-1,1]){
    const z=(half+vault.door)*.5*s;
    b.box(ink,[.664,2.121,z],1.208,4.321,half-vault.door+.106);
    b.box(jade,[end/2,2.133,s*half],end,4.328,.257);
    for(const y of [.114,.398,3.642,3.741,4.071]){
      b.box(gold,[x,y,6.337*s],13.648,.048,.084);
      b.box(gold,[14.421,y,3.201*s],.089,.048,6.406);
      b.box(gold,[1.383,y,4.256*s],.09,.046,4.212);
    }
    for(const y of [.263,3.874]) {
      lit.box(shine,[x,y,6.282*s],13.651,.037,.045);
      lit.box(shine,[14.358,y,3.201*s],.052,.037,6.408);
    }
    for(const y of [1.318,2.938]){
      b.box(ink,[x,y,5.981*s],3.064,.245,.217);
      b.box(gold,[x,y,5.858*s],3.014,.034,.042);
    }
    for(let j=0;j<3;j++){
      const u=x+(j-1)*.971;
      soft(b,"#632429",[u,.56,5.351*s],.967,.336,1.124,.106);
      soft(b,"#873032",[u,.993,5.883*s],.967,1.048,.304,.101);
      for(const i of [-1,0,1])soft(b,"#a44338",[u+i*.303,1.191,s*5.728],.296,.572,.172,.072);
    }
    b.box(ink,[x,.221,5.351*s],2.986,.401,1.188);
    b.box(gold,[x,.273,4.738*s],2.994,.099,.062);
    for(const m of [-1,1])soft(b,bronze,[x+m*1.517,.62,5.324*s],.157,.822,1.162,.047);
    for(let j=-7;j<=7;j++){
      const u=x+j*.17;
      b.box(j%2 ? jade:mint,[u,2.272,6.171*s],.166,1.317,.131);
      b.span(gold,[x,1.624,5.831*s],[x+j*.189,2.794,5.831*s],.033);
    }
    b.add(new T.CylinderGeometry(.382,.382,.118,24).rotateX(Math.PI/2),gold,[x,1.748,s*5.831]);
    lit.add(new T.CylinderGeometry(.313,.313,.129,24).rotateX(Math.PI/2),shine,[x,1.748,s*5.817]);
    for(const u of [1.846,6.017,9.631,13.802]) {
      const d=s*6.261;
      b.box(jade,[u,2.044,d],.62,4.177,.493);
      for(const t of [.37,3.576])b.box(bronze,[u,t,d],.748,.598,.62);
      for(const t of [.564,.672,3.436,3.574,3.742])b.box(gold,[u,t,d],.781,.05,.647);
      for(const a of [-1,0,1])lit.box(shine,[u+a*.132,2.059,5.998*s],.051,2.731-Math.abs(a)*.446,.072);
      b.box(ink,[u,4.061,0],.32,.342,12.5);
      b.box(gold,[u,3.873,0],.143,.038,12.5);
    }
    for(const v of [1.622,4.789]) {
      const z=s*v;
      b.box(ink,[x,4.024,z],13.971,.337,.232);
      lit.box(shine,[x,3.826,z],13.56,.046,.074);
    }
    for(let j=0;j<17;j++){
      const z=s*(.134+.248*j),y=3.601-.42*Math.sin(j*.24);
      b.box(j%2 ? mint:jade,[14.637,y*.5,z],.28,y,.232);
      b.box(gold,[14.478,y*.5,z],.04,y,.028);
      lit.box(shine,[14.449,y-.11,z],.019,.132,.119);
    }
    for(const u of [1.51,14.423])for(const d of [2.676,4.68]){
      const z=s*d;
      b.box(ink,[u,2.162,z],.297,3.006,.822);
      for(let j=-2;j<=2;j++)lit.box(shine,[u+(u<3 ? .169:-.169),2.184,z+.119*j],.039,2.33-Math.abs(j)*.4,.066);
    }
  }
  b.box(ink,[14.331,2.023,0],.236,1.216,4.229);
  sign(14.192,2.036,0,4.115,1.143,-Math.PI/2,"THE    IRIS","ALDER RESERVE     /     1928",gold);
  sign(1.323,3.903,0,3.144,.449,Math.PI/2,"B9    /    EXIT","",gold);
}

function strongboxes({b,lit,sign}:Kit){
  for(const s of [-1,1])for(let i=0;i<2;i++) {
    const centre=i ? 11.719:3.929;
    b.box(ink,[centre,1.969,s*6.548],3.561,3.247,.371);
    for(let k=0;k<6;k++)for(let j=0;j<7;j++){
      const u=centre+(k-2.5)*.55,v=s*6.352,y=.682+j*.383;
      b.box((k+j)%2 ? "#97633c":"#87522f",[u,y,v],.531,.361,.158);
      b.box(gold,[u,y+.032,v-s*.091],.458,.222,.037);
      b.box(bronze,[u,y+.064,v-s*.117],.31,.052,.034);
      for(const t of [-1,1]) {
        b.add(new T.CylinderGeometry(.029,.029,.072,8).rotateX(Math.PI/2),ink,[u+.157*t,y-.044,v-s*.114]);
      }
    }
    b.box(ink,[centre,3.214,6.252*s],3.227,.411,.111);
    sign(centre,3.217,6.171*s,2.443,.357,s===1 ? Math.PI:0,"RESERVE    /    "+(s===1 ? "C":"A")+(i+1),"",gold);
    lit.box(shine,[centre,3.468,6.282*s],3.357,.036,.134);
  }
}

function mosaic({b,lit,sign}:Kit){
  const x=iris.x;
  function point(i:number,r:number,y:number):V {
    const a=i*tau/32;
    return [x+Math.cos(a)*r,y,Math.sin(a)*r];
  }
  for(let j=0;j<32;j++){
    const a=point(j,2.184,.02),c=point(j+1,2.184,.02),tip=point(j+.5,j%2 ? 2.932:3.696,.02);
    b.faces(j%2 ? mint:gold,[a,c,tip]);
    const v=point(j+.5,2.072,.021);
    b.faces(j%2 ? jade:copper,[a,v,tip]);
    for(const r of [2.061,2.162,3.833,4.428,4.557])b.span(gold,point(j,r,.012),point(j+1,r,.012),.029);
    for(const y of [.09,3.762])lit.span(shine,point(j,1.584,y),point(j+1,1.584,y),.036);
    for(let k=0;k<3;k++) {
      const u=point(j+k/3,1.456,3.413);
      const drop=.228+.426*(.5+.5*Math.cos((j+k/3)*Math.PI*.5));
      b.box(gold,[u[0],3.711,u[2]],.017,.321,.017);
      lit.add(new T.OctahedronGeometry(1).scale(.043,drop/2,.043),k%2 ? ivory:shine,[u[0],3.648-drop/2,u[2]]);
    }
  }
  for(const s of [-1,1]) {
    for(const d of [5.79,5.95]) {
      b.box(gold,[x,.021,d*s],12.1,.013,.034);
      b.box(gold,[x+s*d,.021,0],.052,.013,11.531);
    }
    for(const d of [1.208,1.361])for(const a of [-1,1])
      b.box(gold,[x+a*5.161,.019,d*s],1.932,.012,.038);
  }
  const layers:[number,number,string][]=[[1.79,.19,mint],[1.734,.276,gold],[1.697,.576,jade],[1.742,.628,gold],
    [1.642,.737,ink],[1.413,.796,copper],[1.356,.851,ink],[1.164,.901,gold],[1.073,.939,jade]];
  let y=0;
  for(const [r,top,c] of layers){
    b.add(new T.CylinderGeometry(r,r,top-y,48),c,[x,(y+top)/2,0]);
    y=top;
  }
  ring(lit,shine,[x,.667,0],1.662,.022);
  turn(b,ink,[x,0,0],[[1.55,3.632],[1.612,3.704],[1.826,3.802],[1.847,4.303],[0,4.305]],48);
  for(const [i,stone] of stones.entries()){
    const {x,z,name,cut}=stone;
    turn(b,ink,[x,0,z],[[.778,.01],[.777,.186],[.613,.372],[.539,.991],[.72,1.118],[.719,1.19],[0,1.19]],16);
    for(const [y,r] of [[.19,.778],[.369,.612],[.96,.544],[1.129,.715]])ring(b,gold,[x,y,z],r,.033);
    ring(lit,stone.color,[x,1.19,z],.646,.024);
    b.add(new T.CylinderGeometry(.238,.15,.137,16),gold,[x,1.252,z]);
    b.add(new T.CylinderGeometry(.508,.421,.151,20),gold,[x,3.706,z]);
    lit.add(new T.CylinderGeometry(.434,.412,.041,20),ivory,[x,3.62,z]);
    const s=Math.sign(z);
    sign(x,.744,z-.602*s,1.032,.282,s>0 ? Math.PI:0,"0"+(i+1)+"   "+name.toUpperCase(),cut,stone.color);
  }
}

export function salon(){
  const k=kit(exchange,exchange.levels);
  hall(k);
  strongboxes(k);
  mosaic(k);
  const root=k.finish(`
    {
      vec3 p=deckPoint;
      float r=length(p.xz-vec2(7.824,0.));
      float goldLight=exp(-abs(r-1.38)*1.7);
      float floorMask=1.-smoothstep(.04,.37,p.y);
      float glint=pow(.5+.5*cos(p.x*12.7+sin(p.z*2.4)),5.);
      float marble=sin(p.z*16.71+3.94*sin(p.x*.71+sin(p.z*1.78))+sin(p.x*5.61-p.z*7.8));
      float band=1.-smoothstep(.015,.049,abs(marble));
      diffuseColor.rgb*=.86+.086*marble+.25*glint*floorMask;
      totalEmissiveRadiance+=vec3(.012,.018,.021)*(.51+.4*band)*floorMask;
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.573,.267)*(.22+goldLight*.8);
    }
  `);
  root.name=hallName;
  root.position.set(vault.entry,0,vault.centre);
  root.rotation.y=0;
  return {root,animate:installGems(root)};
}
