import * as T from "three";
import {flowers,planter,soft,turn,volumes} from "../highlands/interiors/decor";
import {archiveBays,exhibits,lounge,plinth} from "./exhibits";
import {charcoal,cedar,ivory,gold,type Kit} from "./kit";
import {workshop} from "./workshop";
import {cellarDoor} from "./cellar/gate";
import {paddock} from "./circuit/hall";
import {court} from "./court/arrival";
import {prints} from "./court/prints";
import {testDrives} from "../../components/powertrain/testDrives";

const oak="#8f5e3f",leather="#b16037",ink="#182329",alabaster="#edddbc",petrol="#205457";

function showcase({b,lit,sign}:Kit,e:typeof exhibits[number]) {
  const {v,r,height}=plinth,{u}=e;
  turn(b,ink,[u,0,v],[[0,0],[r-.09,0],[r,.07],[r,.135],[r-.04,height],[0,height]],72);
  for(const [radius,y,metal] of [[r,.072,true],[r-.13,.18,false],[r-.42,.18,true]] as const)
    (metal ? b:lit).add(new T.TorusGeometry(radius,metal ? .024:.014,5,72).rotateX(Math.PI/2),metal ? gold:ivory,[u,y,v]);
  // Suspension wires, brass collars and frosted diffusers.
  for(const rad of [2.7,2.22]) {
    const y=rad>2.5 ? 3.157:3.451;
    turn(b,gold,[u,y,v],[[rad-.097,0],[rad,0],[rad,.132],[rad-.116,.132],[rad-.116,0]],64);
    turn(lit,ivory,[u,y,v],[[rad-.106,.01],[rad-.106,-.058],[rad-.016,-.058],[rad-.016,.01]],64);
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3;
      b.box(ink,[u+(rad-.06)*Math.cos(a),(4.13+y)/2,v+(rad-.06)*Math.sin(a)],.027,4.13-y,.027);
    }
  }
  for(const s of [-1,1]){
    const z=v+s*(r-.2);
    b.box(gold,[u,.481,z],.075,.756,.098);
    soft(b,ink,[u,.207,z],.491,.079,.318,.038);
    soft(b,gold,[u,.984,z],1.56,.422,.093,.044);
    sign(u,.984,z+s*.053,1.509,.375,s<0 ? Math.PI:0,e.stamp,e.spec,e.paint);
    sign(u,.984,z-s*.053,1.509,.375,s<0 ? 0:Math.PI,"GLASSHOUSE",testDrives[e.display].label.toUpperCase(),gold);
    for(let j=-3;j<=3;j++) {
      const a=j*.387;
      const x=u+s*Math.sin(a)*(r-.2),z0=v+s*Math.cos(a)*(r-.2);
      if(j)turn(b,gold,[x,.18,z0],[[.104,0],[.104,.034],[.026,.073],[.026,.626],[.061,.689],[.051,.739],[0,.767]],12);
      if(j===3 || j===-1 || j===0)continue;
      const p=(t:number):[number,number,number]=>[u+s*Math.sin(a+t*.387)*(r-.2),.859-.171*Math.sin(t*Math.PI),
        v+s*Math.cos(a+t*.387)*(r-.2)];
      for(let i=0;i<8;i++)b.span("#8d3432",p(i/8),p((i+1)/8),.039);
    }
  }
}

// A pair of recessed reading areas either side of the foyer lift. Keep
// the centre aisle continuous from the drive lane to the call button.
function readingRoom({b,lit,sign}:Kit) {
  const z=lounge.v;
  for(const s of [-1,1]) {
    const x=lounge.u+s*lounge.offset;
    b.box(oak,[x,2.06,z-.05],3.044,4.102,.101);
    for(let j=-8;j<=8;j++)b.box(j%2 ? oak:cedar,[x+j*.175,2.043,z-.133],.142,4.063,.088);
    b.box(ink,[x,2.272,z-.204],2.48,1.014,.1);
    b.box(gold,[x,2.272,z-.274],2.396,.943,.042);
    sign(x,2.272,z-.308,2.304,.861,Math.PI,s<0 ? "ALDER  HEIGHTS":"CLUB   /   08",s<0 ? "MOTOR    GALLERY":"MEMBERS  LOUNGE");
    b.box(petrol,[x,.026,z-1.635],2.97,.052,2.925);
    for(const f of [-1,1]){
      b.box(gold,[x+f*1.366,.054,z-1.63],.031,.008,2.72);
      b.box(gold,[x,.054,z-1.63+f*1.34],2.72,.008,.032);
    }
    soft(b,ink,[x,.236,z-.788],2.57,.299,.983,.089);
    soft(b,leather,[x,.697,z-.383],2.58,.92,.256,.118);
    for(const f of [-1,1]){
      soft(b,leather,[x+1.21*f,.524,z-.818],.205,.589,1.03,.075);
      soft(b,"#c77749",[x+.54*f,.444,z-.884],1.068,.207,.77,.081);
      soft(b,leather,[x+.538*f,.891,z-.55],1.069,.588,.196,.092,-.12);
      soft(b,f===s ? petrol:alabaster,[x+f*.906,.779,z-.749],.413,.417,.159,.079,-.235,-f*.51,f*.19);
    }
    soft(b,gold,[x,.254,z-2.02],1.259,.361,.526,.067);
    soft(b,alabaster,[x,.487,z-2.02],1.546,.112,.751,.052);
    volumes(b,x-.313,.547,z-1.98);
    flowers(b,x+.37,.547,z-2.061,.112,petrol);
    planter(b,x+s*1.184,z-2.617,.289,.054);
    const y=3.14;
    b.box(ink,[x,y+.506,z-1.766],.045,1,.049);
    turn(b,gold,[x,y,z-1.766],[[.512,0],[.359,.215],[.063,.301],[0,.301]],36);
    turn(lit,ivory,[x,y,z-1.766],[[.51,0],[.46,-.042],[0,-.042]],36);
  }
}

function archive({b,lit}:Kit) {
  const z=4.224;
  b.box(ink,[13,2.07,z],26,4.14,.086);
  for(const x of archiveBays) {
    b.box(cedar,[x,1.96,z+.081],8.069,3.684,.134);
    for(const d of [-1,1]){
      b.box(gold,[x+3.72*d,2,z+.165],.067,3.54,.041);
      lit.box(ivory,[x,2+d*1.706,z+.163],7.46,.069,.064);
      planter(b,x+3.32*d,5.012,.362,.012);
    }
    b.box(ink,[x,2,z+.19],5.647,2.856,.076);
    b.box(gold,[x,2,z+.237],5.594,2.824,.017);
  }
}

export function collection(k:Kit) {
  cellarDoor(k);
  paddock(k);
  workshop(k);
  for(const e of exhibits)showcase(k,e);
  readingRoom(k);
  archive(k);
  const view=prints(k.root);
  const tick=court(k);
  const {b,lit,sign}=k;
  sign(31.21,3.021,36.682,1.846,.466,Math.PI,"CELLAR","END WALL    /    18 M");
  for(const z of [8.14,23.86]){
    for(const d of [-1,1]){
      b.box(gold,[8,.009,z+.051*d],41,.015,.025);
      b.box(cedar,[8,3.968,z+.68*d],41,.246,.514);
      lit.box(ivory,[8,3.84,z+.68*d],40.99,.037,.086);
    }
    for(let j=0;j<10;j++)
      b.add(new T.CylinderGeometry(.137,.193,.094,12),charcoal,[-10.32+j*4.062,3.968,z]);
  }
  return {view,tick};
}
