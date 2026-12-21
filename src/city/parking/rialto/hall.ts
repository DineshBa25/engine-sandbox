import * as T from "three";
import {type Kit,gold,ivory,charcoal} from "../kit";
import {alley} from "../sites";
import {soft,ring,turn,type Builder} from "../../highlands/interiors/decor";
import {lanes,seat,rail} from "./plan";

const front=-Math.PI/2,vinyl="#9e2746",dark="#161729",walnut="#5d2e2d";
export const lights=["#ff6471","#57efe6","#ffc759"];
function medallion(b:Builder,lit:Builder,x:number,y:number,z:number,colour:string,r:number) {
  b.add(new T.CylinderGeometry(r,r,.111,32).rotateZ(front),dark,[x,y,z]);
  lit.add(new T.TorusGeometry(r,.022,6,32).rotateY(front),colour,[x-.081,y,z]);
  for(let i=-2;i<=2;i++){
    const h=.71*r-Math.abs(i)*.118;
    soft(lit,ivory,[x-.105,y+.131,z+i*.248*r],.07,h,.164*r,.032,0,0,i*.053);
    lit.add(new T.SphereGeometry(.079*r,10,6),ivory,[x-.099,y+.14+h*.56,z+i*.272*r]);
    b.box(vinyl,[x-.147,y+.114+h*.25,z+i*.248*r],.022,.061,.165*r);
  }
  lit.add(new T.SphereGeometry(.275*r,18,10),colour,[x-.233,y-.191*r,z+.251*r]);
  for(const s of [0,1,2])b.add(new T.SphereGeometry(.041*r,9,6),dark,[x-.237-.249*r,
    y-.182*r+.094*r*Math.cos(s*2.094),z+r*(.238+.094*Math.sin(s*2.094))]);
}

export function alleyFront({b,lit,sign}:Kit) {
  const {entry:x,centre:z,door}=alley;
  b.box(vinyl,[x,3.876,z],1.234,1.439,9.261);
  b.box(dark,[x-.618,3.87,z],.087,1.187,9.03);
  sign(x-.713,3.881,z,4.69,1.117,front,"R I A L T O","DUCKPIN   /   THREE LANES",lights[0]);
  for(const s of [-1,1]){
    const v=z+3.251*s;
    b.box(walnut,[x-.247,1.623,v],.623,3.228,2.108);
    for(let i=-6;i<=6;i++)b.box(i%2 ? gold:vinyl,[x-.58,1.594,v+i*.152],.067,3.205,.041);
    medallion(b,lit,x-.612,2.123,v,lights[s+1],.793);
    sign(x-.649,.948,v,1.968,.532,front,s<0 ? "THREE RACKS":"ROLL & SCORE",s<0 ? "THREE ROLLS PER RACK":"STRIKE +5   /   SPARE +2",lights[s+1]);
    for(const h of [.217,.304,3.173,4.525])lit.box(h<2 ? lights[s+1]:lights[0],[x-.652,h,v],.078,.048,2.126);
    for(let j=0;j<3;j++)lit.box(j===1 ? ivory:lights[0],[x-.607+j*.298,1.637,z+s*(door-.066)],.052,3.16,.031);
    for(let i=0;i<3;i++){
      const u=x-.691;
      const dot=(y:number,w:number)=>lit.box(lights[s+1],[u,y,v],.054,.047,w);
      dot(3.87+.179*(i-1),1.334-.35*Math.abs(i-1));
    }
  }
  for(const s of [-1,1])for(let i=-19;i<=19;i++)
    lit.add(new T.SphereGeometry(.034,6,4),ivory,[x-.677,3.86+s*.655,z+i*.229]);
}

function ballReturn({b,lit}:Kit,z:number,solid:string) {
  soft(b,dark,[3.76,.371,z],1.723,.728,.648,.128);
  soft(b,solid,[4.369,.684,z],.608,.828,.68,.194);
  b.box(charcoal,[4.061,.84,z],.046,.364,.523);
  for(const s of [-1,1]){
    b.box(gold,[3.584,.709,z+s*.236],1.363,.101,.058);
    lit.box(solid,[3.59,.548,z+s*.325],1.134,.037,.016);
  }
  for(let i=0;i<3;i++){
    const x=3.153+.333*i;
    b.add(new T.SphereGeometry(.156,16,10),lights[i],[x,.866,z]);
    for(let j=0;j<3;j++)b.add(new T.SphereGeometry(.019,8,5),dark,
      [x-.087+.046*Math.cos(j*2.094),.98,z+.044*Math.sin(j*2.094)]);
  }
}

function seatAndLane(k:Kit,z:number,index:number){
  const {b,lit,sign}=k;
  const light=lights[index];
  turn(b,gold,[seat,0,z],[[.404,0],[.414,.081],[.126,.139],[.121,.364],[.403,.397]]);
  ring(b,gold,[seat,.201,z],.328,.026);
  soft(b,vinyl,[seat,.49,z],.91,.242,1.102,.11);
  soft(b,ivory,[seat,.469,z],.917,.033,1.119,.015);
  soft(b,vinyl,[seat-.317,.823,z],.243,.871,1.101,.112,0,0,.159);
  for(const s of [-1,1])soft(b,walnut,[seat+.017,.704,z+.484*s],.781,.229,.152,.073);
  sign(seat-.497,.944,z,.829,.227,front,["01   EASY","02   MEDIUM","03   FAST"][index],"",light);
  ballReturn(k,z+1.453,light);

  b.box(walnut,[9.858,.014,z],10.12,.149,2.363);
  for(let j=-11;j<=11;j++){
    const wood=["#bb7d50","#da995f","#d69b63","#cb894e","#e8ae79"][(j+12)%5];
    b.box(wood,[9.851,.121,z+j*.078],10.08,.092,.0774);
  }
  for(const s of [-1,1]){
    b.box(dark,[9.85,.064,z+s*1.043],10.098,.101,.281);
    lit.box(light,[9.85,.122,z+s*1.163],10.09,.067,.025);
    b.box(charcoal,[9.85,.082,z+s*1.226],10.09,.102,.087);
    for(let i=0;i<16;i++)
      lit.box(ivory,[5.191+.59*i,.164,z+s*1.178],.089,.017,.024);
    for(let i=1;i<7;i++) {
      const x=4.406+i*1.109;
      b.box(walnut,[x,3.955,z+s*1.217],.095,.258,.056);
      lit.box(light,[x,3.814,z+s*1.217],.102,.048,.058);
    }
    b.box(walnut,[13.21,1.356,z+s*1.341],3.53,2.69,.119);
    lit.box(light,[11.425,1.373,z+s*1.34],.061,2.563,.058);
  }
  b.box(ivory,[rail,.17,z],.053,.006,1.778);
  for(let j=-3;j<=3;j++){
    const x=7.471-.217*Math.abs(j),v=z+.216*j;
    b.faces(dark,[[x,.169,v-.05],[x+.21,.169,v],[x,.169,v+.05]]);
  }
  b.box(dark,[13.397,2.602,z],3.173,2.369,2.707);
  b.box(vinyl,[11.849,2.583,z],.183,2.49,2.774);
  for(const h of [1.436,2.671,3.681])lit.box(light,[11.697,h,z],.081,.052,2.77);
  for(let j=0;j<9;j++) {
    const y=3.075+Math.sin(j*2.11)*.129;
    b.add(new T.BoxGeometry(.061,.459,.085).rotateX(-.384),gold,[11.736,y,z+.275*(j-4)]);
  }
  sign(11.68,3.102,z,1.538,.526,front,"LANE  0"+(index+1),"",light);
}

export function hall(k:Kit){
  const {b,lit,sign}=k;
  b.box("#282134",[7.5,-.104,0],15,.219,15);
  b.box(dark,[7.5,4.22,0],15,.229,15);
  b.box(dark,[14.888,2.1,0],.212,4.2,15);
  b.box(dark,[.094,3.762,0],.199,1.233,4.495);
  for(let i=0;i<12;i++)b.box("#341f2b",[1.273+i*1.121,4.027,0],.171,.216,14.714);
  for(const s of [-1,1]){
    const z=s*7.349;
    b.box("#332135",[7.5,2.16,z],15,4.362,.182);
    b.box(dark,[.104,2.16,s*4.81],.198,4.321,5.254);
    for(let j=0;j<21;j++) {
      const x=.831+j*.667;
      b.add(new T.BoxGeometry(.214,3.56,.106).rotateZ(.273),walnut,[x,2.21,z-s*.17]);
    }
    for(const y of [.96,1.061,3.809,3.96])lit.box(y<2 ? lights[1]:lights[0],[7.5,y,z-s*.265],14.998,.038,.038);
    for(const x of [4.76,8.01,11.253]){
      soft(b,vinyl,[x,.36,z-s*.683],2.95,.684,.893,.091);
      soft(b,vinyl,[x,.887,z-s*.387],3.02,.791,.185,.065);
      for(let i=-5;i<=5;i++)soft(b,"#b2364e",[x+i*.24,.891,z-s*.359],.229,.775,.194,.083);
      turn(b,gold,[x,0,z-s*1.377],[[.326,0],[.048,.134],[.048,.786],[.461,.792],[.461,.862],[0,.862]],20);
      for(const t of [-1,1]){
        const v=z-s*1.4;
        turn(b,ivory,[x+.15*t,.864,v],[[.067,0],[.091,.219],[0,.219]],12);
        ring(b,vinyl,[x+.15*t,1.004,v],.088,.008);
        b.box(vinyl,[x+.15*t,1.139,v],.014,.173,.014);
      }
    }
    for(let i=0;i<12;i++){
      const x=1.273+i*1.121;
      lit.box(i%2 ? "#ffcd8e":"#ffc3c9",[x,3.901,z*.875],.777,.055,.087);
    }
    const v=s*4.14;
    soft(b,walnut,[.691,.521,v],1.031,1.043,2.903,.041);
    sign(1.218,.742,v,1.864,.418,Math.PI/2,"HOUSE BALLS","RETURN AFTER PLAY",lights[2]);
    for(let j=0;j<3;j++){
      b.box(gold,[.67,1.125+j*.565,v],.878,.068,2.93);
      for(let i=-3;i<=3;i++)b.add(new T.SphereGeometry(.19,12,8),lights[(i+4+j)%3],[.731,1.337+j*.565,v+.393*i]);
    }
  }
  for(let i=0;i<3;i++)seatAndLane(k,lanes[i],i);
  for(const v of [-5.881,-1.96,1.96,5.881]){
    for(const h of [1.454,2.138,2.822,3.506])
      lit.box(lights[h<2 ? 0:h<3 ? 1:2],[13.451,h,v],.061,.091,1.073);
  }
  sign(.251,3.618,0,3.976,.736,Math.PI/2,"RETURN  /  LIFT","RIALTO PLAZA    B8");
}
