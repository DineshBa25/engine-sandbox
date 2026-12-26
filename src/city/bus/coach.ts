import { buildNow } from "../entry";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { model } from "../harbor/model";
import { doorX } from "./line";

type Builder=ReturnType<typeof model>;
type V=[number,number,number];
const teal="#006c76",mint="#31d3bb",ice="#f3f4e8",ink="#122332",seal="#101a21";
const gold="#ffb632",steel="#8d9da4",slate="#455566",rubber="#202a32";
export const axles=[-2.41,1.84], radius=.41, floor=.36;
export const rows=[-3.33,-2.43,-1.53,-.63,.27,1.17];
export const seatBase=(x:number)=>x< -1.95 || x>1 ? .526:0;
export const seatZ=.816;

const axis=new T.Vector3(1,0,0);
// Sliding plug doors: both leaves clear the body first, then telescope
// behind the door jamb rather than sweeping across the mirror or sidewalk.
export function leafPosition(side:number,open:number):V {
  const slide=Math.max(0,(open-.16)/.84);
  return [doorX+side*.308-(.636+(side+1)*.308)*slide,0,
    1.156+(.111+(side+1)*.038)*Math.min(1,open/.16)];
}
function round(shape:Builder,color:string,at:V,l:number,h:number,w:number,r:number) {
  shape.addOwned(new RoundedBoxGeometry(l,h,w,2,r),color,at);
}

function wheel() {
  const m=model();
  const mount=new T.Quaternion().setFromAxisAngle(axis,Math.PI/2);
  function disc(color:string,z:number,r:number,depth:number) {
    m.add(new T.CylinderGeometry(r,r,depth,36),color,[0,0,z],mount);
  }
  disc("#141a22",0,radius-.02,.268);
  disc(rubber,0,radius,.204);
  for(const s of [-1,1]) m.add(new T.TorusGeometry(.361,.049,9,36),rubber,[0,0,s*.088]);
  disc("#34404d",.134,.265,.014);
  disc(steel,.145,.245,.014);
  m.add(new T.TorusGeometry(.252,.012,8,36),ice,[0,0,.15]);
  disc(slate,.157,.141,.025);
  disc("#bbc9ce",.178,.087,.066);
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5;
    for(const [r,z,R,h,color] of [[.197,.153,.03,.007,ink],[.118,.177,.014,.026,steel]] as const) {
      m.add(new T.CylinderGeometry(R,R,h,10),color,[r*Math.cos(a),r*Math.sin(a),z],mount);
    }
  }
  return m.finish();
}

// Single seat module repeated on both sides. Two raised decks enclose the
// wheel boxes; the accessible aisle runs at curb height through the cabin.
function* interior(m:Builder) {
  // The same five rounded parts fit every passenger seat on both decks.
  const base=new RoundedBoxGeometry(.51,.102,.575,2,.034);
  const cushion=new RoundedBoxGeometry(.478,.085,.48,2,.037);
  const back=new RoundedBoxGeometry(.097,.914,.566,2,.044);
  const pad=new RoundedBoxGeometry(.071,.73,.488,2,.034);
  const headrest=new RoundedBoxGeometry(.067,.187,.478,2,.032);
  const strapRing=new T.TorusGeometry(.081,.014,7,14);
  const {box,span}=m;
  // Bridge the tires with hollow wheel boxes. Only the central aisle
  // runs the full length at low-floor level.
  box("#465965",[0,floor-.05,0],7.88,.1,.98);
  for(const [a,b] of [[-1.94,1.05],[2.403,3.94]]) {
    for(const s of [-1,1]) box("#465965",[(a+b)/2,floor-.05,s*.825],b-a,.1,.67);
  }
  for(const side of [-1,1]) {
    const z=seatZ*side;
    for(const [a,b] of [[-3.78,-1.94],[1.05,2.403]]) {
      box(slate,[(a+b)/2,.855,z],b-a,.062,.649);
      box(slate,[(a+b)/2,.58,.511*side],b-a,.49,.044);
      for(const x of [a+.016,b-.016]) box(slate,[x,.58,z],.032,.49,.649);
    }
    box(gold,[0,floor+.005,side*.422],7.68,.01,.028);
    box(ice,[0,2.526,side*.913],7.74,.21,.416);
    for(let k=0;k<43;k++) box(slate,[-3.74+k*.176,2.413,side*.888],.036,.012,.125);
    box(gold,[-.524,2.273,side*.416],6.43,.038,.038);
    for(const x of rows) {
      const y=floor+seatBase(x);
      const accent=x===.27 ? "#9c493f":"#176b77";
      box(steel,[x,y+.173,z],.144,.36,.16);
      m.add(base,ink,[x,y+.384,z]);
      m.add(cushion,accent,[x+.018,y+.436,z]);
      m.add(back,slate,[x-.223,y+.805,z]);
      m.add(pad,accent,[x-.163,y+.835,z]);
      m.add(headrest,"#19405a",[x-.137,y+1.092,z]);
      for(let i=-2;i<=2;i++) box("#7cc1bb",[x-.276,y+.996,z+i*.065],.01,.04,.03);
      box(gold,[x-.295,y+1.172,z],.037,.035,.326);
      for(const sign of [-1,1]) box(ink,[x-.283,y+1.172,z+.165*sign],.053,.05,.044);
      if(x===-.63 || x===1.17 || x===-3.33) {
        box(gold,[x-.26,1.34,side*.416],.038,2,.038);
        box(ink,[x-.26,1.445,side*.416],.074,.161,.075);
        box("#f94635",[x-.26,1.445,side*.37],.052,.056,.023);
      }
      const strap=x+.344;
      box(slate,[strap,2.189,side*.416],.036,.19,.026);
      m.add(strapRing,gold,[strap,2.015,side*.416]);
      yield;
    }
  }
  // Driver, reader and the forward bulkhead.
  box(ink,[3.696,.772,-.54],.435,.826,1.154);
  box(slate,[3.48,1.125,-.65],.34,.22,.69);
  box(ink,[3.301,1.137,-.65],.024,.168,.54);
  for(let i=-3;i<=3;i++) box(i===2 ? gold:mint,[3.286,1.14,-.65+i*.069],.011,.058,.039);
  span(ink,[3.576,.86,-.65],[3.37,1.102,-.65],.07);
  m.add(new T.TorusGeometry(.202,.019,9,30),seal,[3.34,1.095,-.65],
    new T.Quaternion().setFromEuler(new T.Euler(-.55,Math.PI/2,0,"YXZ")));
  box(ink,[3.017,.61,-.65],.487,.497,.536);
  round(m,slate,[2.786,1.151,-.65],.143,.888,.58,.06);
  box(steel,[3.542,.839,.11],.086,.94,.085);
  round(m,gold,[3.542,1.307,.11],.225,.31,.218,.035);
  box(ink,[3.542,1.31,.224],.17,.218,.012);
  box(mint,[3.542,1.377,.235],.11,.028,.01);
  box(gold,[2.405,1.47,.463],.041,2.17,.043);
  box(gold,[doorX,.366,.991],1.224,.014,.276);
  box(ink,[2.645,2.374,0],.122,.326,1.786);
  for(const z of [-.843,.843]) box(steel,[2.645,2.545,z],.044,.27,.044);
}

function siding(m:Builder,windows:Builder,side:number) {
  const {box,faces}=m;
  const q=side*1.146,end=side===1 ? doorX-.62:3.79;
  const length=end+3.79,mid=end-length*.5;
  // Continuous sill above both tire openings. Cutouts use the same circular
  // samples on the inner and outer sheet instead of covering the tires.
  box(ice,[mid,1.067,q],length,.334,.082);
  box(teal,[mid,.94,q],length,.058,.088);
  box(mint,[mid,.996,q],length,.04,.086);
  box(ink,[mid,1.231,q],length,.087,.084);
  let last=-3.79;
  for(const x of axles) {
    const r=.49;
    for(let i=0;i<20;i++) {
      const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
      const xa=x+r*Math.cos(a),xb=x+r*Math.cos(b);
      const ya=radius+r*Math.sin(a),yb=radius+r*Math.sin(b);
      for(const z of [q+.042,q-.042]) {
        faces(teal,[[xa,ya,z],[xa,.916,z],[xb,.916,z],[xa,ya,z],[xb,.916,z],[xb,yb,z]]);
      }
      faces(ink,[[xa,ya,q+.042],[xb,yb,q+.042],[xb,yb,q-.042],
        [xa,ya,q+.042],[xb,yb,q-.042],[xa,ya,q-.042]]);
    }
    skirt(last,x-r);
    last=x+r;
  }
  skirt(last,end);
  function skirt(a:number,b:number) {
    box(teal,[(a+b)/2,.603,q],b-a,.598,.082);
    box(ink,[(a+b)/2,.301,q],b-a,.078,.083);
  }
  box(teal,[mid,2.58,q],length,.234,.079);
  box(ink,[mid,2.436,q],length,.099,.088);
  windows.box("#ffffff",[mid,1.827,q],length,1.142,.012);
  for(const x of [-3.71,-2.028,-.362,1.233,2.388,...(side<0 ? [3.7]:[])]) {
    box(ink,[x,1.821,q],.098,1.196,.09);
  }
  box(ink,[mid,2.209,q],length,.034,.037);
  for(const x of [-3.71,-2.222,-1.751,1.066,2.367]) box(ink,[x,.643,q+side*.043],.014,.459,.006);
  for(let i=0;i<12;i++) box(ink,[-3.48,.457+.034*i,q+.045*side],.426,.016,.009);
  for(let j=0;j<3;j++) {
    const x=-.23+j*.211;
    const ribbon=new T.BoxGeometry(.091,.622,.012);
    ribbon.rotateZ(-.595);
    m.add(ribbon,j===0 ? gold:mint,[x+.172,.594,side*1.191]);
  }
}

export const coach=buildNow(buildCoach);

export function* buildCoach() {
  const m=model(),cabin=model(),windows=model(),running=model(),brakes=model(),signal=model();
  const {box}=m;
  round(m,teal,[0,2.694,0],7.966,.244,2.375,.112);
  round(m,ice,[-.28,2.891,0],5.859,.328,1.86,.131);
  box(ink,[0,.276,0],7.78,.121,1.704);
  for(const x of [-2.41,1.84]) box(ink,[x,.415,0],.225,.22,1.885);
  for(const x of [-2.146,1.553]) {
    m.add(new T.CylinderGeometry(.546,.546,.029,32),slate,[x,3.056,0]);
    for(let i=-5;i<=5;i++) box(ink,[x,3.072,i*.086],2*Math.sqrt(.28-(i*.086)**2),.014,.028);
  }
  for(const s of [-1,1]) {
    yield;
    siding(m,windows,s);
    box(ink,[-.31,2.899,s*.933],4.82,.116,.013);
    running.box("#fffae6",[-.413,2.548,s*.596],6.98,.025,.084);
    for(const t of [-1,1]) {
      round(m,ink,[t*3.845,1.859,s*1.077],.236,1.68,.214,.088);
      round(m,teal,[t*3.822,.712,s*1.058],.312,.824,.258,.102);
      running.box("#ffb04c",[t*3.81,2.582,s*1.176],.089,.076,.024);
    }
    box(ink,[3.954,.81,s*.772],.042,.226,.457);
    running.box("#e2faff",[3.979,.844,s*.771],.021,.082,.401);
    running.box("#eefaff",[3.981,.767,s*.921],.022,.075,.11);
    box(seal,[-3.965,1.367,s*.964],.056,.8,.141);
    for(const y of [1.165,1.555]) brakes.box("#ff2115",[-3.997,y,s*.964],.022,.16,.096);
    m.span(ink,[3.673,2.405,s*1.119],[3.981,2.345,s*1.354],.044);
    round(m,seal,[3.963,2.123,s*1.354],.139,.448,.195,.067);
    box("#96bbc9",[3.895,2.126,s*1.354],.017,.347,.14);
    m.span(seal,[3.963,1.112,s*.484],[3.966,1.323,s*.678],.023);
    m.span(seal,[3.966,1.321,s*.411],[3.966,1.321,s*.924],.021);
  }
  yield;
  box(ink,[3.86,2.507,0],.213,.333,2.16);
  box(ink,[3.727,1.471,1.145],.116,2.331,.081);
  box(ink,[doorX,2.602,1.11],1.29,.098,.147);
  box(ink,[doorX,.282,1.064],1.327,.122,.249);
  windows.box(ice,[3.925,1.724,0],.021,1.258,2.104);
  round(m,teal,[3.802,.697,0],.285,.86,2.237,.079);
  box(ice,[3.946,1.036,0],.018,.104,2.023);
  box(ink,[3.944,.581,0],.023,.157,1.167);
  box(ice,[-3.833,1.468,0],.246,2.344,2.139);
  box(steel,[-3.958,1.475,0],.012,.977,1.58);
  box(ice,[-3.967,1.475,0],.014,.949,1.548);
  box(teal,[-3.975,1.493,0],.017,.72,1.445);
  for(const z of [-.68,.68]) {
    box(ink,[-3.978,1.049,z],.022,.052,.122);
    box(steel,[-3.982,1.049,z],.027,.021,.072);
  }
  box(ink,[-3.983,.63,0],.021,.221,.456);
  box("#ffcf65",[-3.995,.63,0],.012,.188,.412);
  for(let j=-3;j<=3;j++) box(ink,[-4.003,.625,j*.048],.005,.074,.022);
  box(teal,[-3.96,.627,0],.016,.581,2.092);
  box(ink,[-3.96,2.32,0],.023,.632,2.099);
  for(let i=0;i<6;i++) for(const s of [-1,1]) box(ink,[-3.97,.51+i*.057,s*.55],.019,.023,.55);
  for(const t of [-1,1]) round(m,ink,[t*3.868,.361,0],.25,.174,2.357,.067);
  brakes.box("#ff3528",[-3.979,2.556,0],.025,.038,1.26);
  signal.box(gold,[-3.998,1.364,.964],.023,.088,.088);
  signal.box(gold,[3.986,.72,.786],.025,.048,.173);
  signal.box(gold,[1.067,.801,1.19],.109,.05,.011);
  const leaf=model(),pane=model();
  leaf.box(ink,[0,.512,0],.61,.442,.061);
  for(const s of [-1,1]) {
    leaf.box(ink,[s*.273,1.39,0],.064,2.263,.063);
    leaf.box(gold,[s*.219,1.382,0],.023,1.016,.037);
  }
  leaf.box(ink,[0,2.48,0],.611,.29,.066);
  leaf.box(gold,[0,1.14,0],.493,.032,.046);
  pane.box(ice,[0,1.526,0],.516,1.631,.015);
  yield;
  yield* interior(cabin);
  yield;
  return {shell:m.finish(),windows:windows.finish(),cabin:cabin.finish(),wheel:wheel(),
    leaf:leaf.finish(),pane:pane.finish(),running:running.finish(),brakes:brakes.finish(),signal:signal.finish()};
}
