import type { Point } from "../plan";
import {onLanding,pier,stair,platform} from "./landing/plan";
import {arch} from "./lotus/plan";
import {centre,width,first,last} from "./orchid/plan";

export const edge=1268, trailStart=4520, summit=6200, ridgeEnd=6872,trailHalfWidth=3.45;
export const lodge={x:-966,z:1710};
export const heightsSign={z:1597,offset:13.8,half:2.86};
const smooth=(a:number,b:number,v:number)=>{
  const t=Math.min(1,Math.max(0,(v-a)/(b-a)));
  return t*t*(3-2*t);
};
const wave=Math.sin;
const opening=(z:number,centre:number,extent:number)=>1-smooth(extent,extent+60,Math.abs(z-centre));
function bend(z:number) {
  const freeway=smooth(2110,2420,z)*(1-smooth(4130,4470,z));
  const logging=smooth(4550,4650,z)*(1-smooth(6020,6150,z))*(1-opening(z,5280,25));
  return -1000+freeway*(118*wave((z-2110)/239)+54*wave((z-2110)/128))+
    logging*(32*wave(z/56)+17*wave(z/26)+4.2*wave(z/11));
}
export const roadWidth=(z:number)=>8-(8-trailHalfWidth)*smooth(trailStart-60,trailStart+32,z)+
  5*opening(z,4510,15)+13*smooth(6110,6176,z);

// Survey stations (metres, elevation). Round the grade changes over 16 m
// so a wheelbase spans a summit rather than crossing a sharp hinge.
const pass=[
  [4520,189],[4556,189],[4608,199.6],[4647,196],[4778,223],[4844,211],
  [4959,234],[4988,235],[5022,238],[5050,232.5],[5173,257],[5254,242],[5306,242],[5428,267],
  [5518,251],[5637,274],[5704,262],[5748,262],[5857,285],[5920,281],
  [5964,282],[6074,305],[6105,300],[6153,307],[6175,307],
];
function passHeight(z:number) {
  let h=189;
  for(let i=1;i<pass.length;i++) {
    const [a,start]=pass[i-1],[b,end]=pass[i];
    if(z<=a) break;
    h+=(end-start)*Math.min(1,(z-a)/(b-a));
  }
  return h;
}
function elevation(z:number) {
  const highway=27*smooth(1290,1620,z)+11*smooth(1830,1960,z)+
    151*smooth(2100,4470,z)+11*wave(z/151)*smooth(2160,2470,z)*(1-smooth(4090,4430,z));
  if(z<trailStart) return highway;
  let total=0;
  for(let j=-8;j<=8;j++) total+=passHeight(z+j);
  // Rolling crests across the whole formation, including the verges. The
  // first pair starts immediately beyond the map's level staging area.
  const hump=(a:number,b:number,rise:number)=>z>a && z<b ? rise*wave(Math.PI*(z-a)/(b-a))**2:0;
  return total/17+hump(4528,4540,.73)+hump(4540,4556,1.01)
    +hump(4967,4995,1.26)-hump(5928,5956,1.47);
}

export const tracks=[-trailHalfWidth,-2.52,-1.7,-1.22,-.87,-.49,0,.49,.87,1.22,1.7,2.52,trailHalfWidth];
export function ledge(u:number,z:number) {
  if(z<5506 || z>5622) return 0;
  const t=z-5506;
  const fissure=wave(t*1.48+u*1.2)+.56*wave(t*2.52-u*1.14);
  return smooth(0,8,t)*smooth(0,8,116-t)*smooth(.05,.82,Math.abs(u))*
    (1-smooth(1.82,2.86,Math.abs(u)))*smooth(-.2,1.42,fissure);
}
function relief(u:number,z:number) {
  const d=Math.abs(u);
  const strength=smooth(4527,4534,z)*(1-smooth(6080,6150,z))*
    smooth(23,43,Math.abs(z-5280))*smooth(17,37,Math.abs(z-5730));
  if(!strength || d>=trailHalfWidth) return 0;
  const offCamber=.062*wave(z/14)+.038*wave(z/6.2);
  const trough=Math.exp(-(((d-.87)/.289)**2));
  const twist=wave(z/1.37+.63*wave(z/4))*wave(u*1.49);
  const washboard=wave(z*2.27+u*.72)*wave(z*.268);
  const shoulder=smooth(.89,2.65,d);
  const rockGarden=opening(z,4705,52)+opening(z,5561,43)+opening(z,6014,41);
  // Stagger the troughs by half a cycle between wheel paths. At low speed
  // the two axles twist in opposite directions rather than bouncing together.
  const articulation=opening(z,4550,21)+opening(z,4705,41)+opening(z,5112,31)+opening(z,5960,38);
  const ripple=wave((z-4528)*.958+.37*wave(z*.37));
  const scallop=articulation*smooth(.03,.83,d)*(1-smooth(1.33,2.8,d))*
    (.135*ripple*Math.sign(u)-.067*ripple*ripple+.035);
  const bump=.034*wave(z*.74+u*1.4)+.022*washboard;
  const cross=u*offCamber+(.04+.048*rockGarden)*twist*(1-.81*articulation);
  const ruts=.066*trough*(1+.65*wave(z*.54+u))+(d<.49 ? .009:.021)*wave(z*.53);
  const crown=d<.49 ? .018*wave(z*.92):bump;
  return strength*(1-smooth(2.46,trailHalfWidth,d))*
    (cross+crown-ruts+scallop+(.203+.124*articulation)*shoulder+.093*ledge(u,z));
}

// Terrain, tires, walking and aircraft all use the same linear cross-sections.
// A pair of triangles spans each pair of sections; interpolate on that diagonal.
export const bands=[-1820,-1090,-680,-410,-250,-140,-86,-71,-48,-28,-17,-9,-4,-1.6,0,1.6,4,9,17,28,48,71,86,140,250,410,680,1090,1820];
export function section(z:number) {
  const horizon=1-smooth(6250,ridgeEnd,z);
  const x=bend(z),y=elevation(z)*horizon,w=roadWidth(z);
  const fade=smooth(edge,1580,z)*horizon;
  const rugged=smooth(2040,2470,z);
  const shelf=106-99*smooth(2090,2340,z)+32*smooth(6100,6170,z);
  const bridge=opening(z,5280,16);
  const heights=bands.map(v=>{
    const d=Math.abs(v);
    // A pair of low wooded banks gives way to the two level forecourts.
    // Stay outside the graded gravel, and inland of the lake's drop-off.
    const end=v<0 ? 1604:1652;
    const bank=z>1540 && z<end && d>4 && d<71
      ? smooth(1540,1576,z)*(1-smooth(end-24,end,z))*smooth(4,22,d)*(1-smooth(38,71,d))*
        (1.64+.67*wave(v*.13-z*.092)+.41*wave(v*.26+z*.21))
      : 0;
    const ridge=Math.max(0,d-shelf)*(.19+.28*rugged)*
      (.74+.46*wave(z/108+v/101)+.37*wave(z/211-v/162));
    const cut=smooth(shelf,shelf+22,d)*(wave(z/90+v*.04)*7+wave(z/29-v*.127)*2.8);
    const valley=bridge*smooth(0,9,d)*13;
    const fall=1-smooth(740,1820,d);
    // The eastern shelf drops straight past the vanishing edge of the pool.
    // Shape the reservoir in the actual height field so the shore meets the water.
    if(v>0 && z<2300) {
      const basin=smooth(1370,1580,z)*(1-smooth(1900,2170,z));
      const shore=smooth(71,121,d)*(1-smooth(318,560,d));
      const saddle=.24+.76*smooth(15,237,Math.abs(z-1700+v*.064));
      const peaks=saddle*smooth(400,1030,d)*(240+55*wave(z/72+v/126)+43*wave(z/28+v/45)+
        24*wave(z/15)+10*wave(z/5)+4*wave(z/2.7));
      const level=y+bank+fade*(ridge*(1-basin*.8)+cut)+basin*peaks;
      return (level+(1+3*wave(z/38+v/81)-level)*basin*shore)*fall-.09*(1-fall);
    }
    return (y+bank+fade*(ridge+cut-valley))*fall-.09*(1-fall);
  });
  const track=z>=trailStart && z<=6152 ? tracks.map(u=>y+relief(u,z)):undefined;
  return {x,z,y,w,heights,track};
}
type Row=ReturnType<typeof section>;
const rows:Row[]=[];
export function rowAt(z:number) {
  const i=z<trailStart ? (z-edge)/4:(trailStart-edge)/4+(z-trailStart)*2;
  return rows[i]??(rows[i]=section(z));
}
export const stride=(z:number)=>z<trailStart ? 4:z<6152 ? .5:2;
function span(z:number) {
  const step=stride(z),low=edge+step*Math.floor((z-edge)/step);
  return {a:rowAt(low),b:rowAt(low+step),t:(z-low)/step};
}
export function center(z:number) {
  if(z<edge) return -1000;
  if(z>=ridgeEnd) return bend(z);
  const {a,b,t}=span(z);
  return a.x+(b.x-a.x)*t;
}
export function groundAt(x:number,z:number) {
  if(z<edge || z>=ridgeEnd) return 0;
  const {a,b,t}=span(z);
  const u=x-(a.x+t*(b.x-a.x)),d=Math.abs(u);
  if(d>1820) return 0;
  if(d<=a.w+(b.w-a.w)*t) {
    if(d<=trailHalfWidth && a.track && b.track) return interpolate(u,t,tracks,a.track,b.track);
    return a.y+t*(b.y-a.y);
  }
  const v=u-Math.sign(u)*(a.w+(b.w-a.w)*t);
  return interpolate(v,t,bands,a.heights,b.heights);
}
function interpolate(v:number,t:number,offsets:number[],a:number[],b:number[]) {
  let i=0;
  while(i<offsets.length-2 && offsets[i+1]<v) i++;
  const f=(v-offsets[i])/(offsets[i+1]-offsets[i]);
  const l=a[i],h=b[i+1];
  return f<t ? l*(1-t)+b[i]*(t-f)+h*f:l*(1-f)+a[i+1]*(f-t)+h*t;
}
// Trace the waterline on both sides of Lake Alder at its 9 m surface.
export function lakeBank(z:number,side:number){
  let shore=-788;
  if(groundAt(shore,z)>=9)return shore;
  let high=side>0 ? -474:-929;
  for(let i=0;i<13;i++){
    const mid=(high+shore)*.5;
    if(groundAt(mid,z)>9)high=mid;else shore=mid;
  }
  return shore;
}
export function accessible(x:number,z:number) {
  return x>=-2730 && x<=770 && (z<=1290 || z<6234 && Math.abs(x-center(z))<=
    (z<2110 ? 115:Math.abs(z-5280)<21 ? 3.25:52));
}
export const gateway={name:"Ridge Highway",x:-1003.55,z:1240,heading:-Math.PI/2};
export const stops=[
  {...gateway,description:"Westbound / from Pine Hills"},
  {name:"Glasshouse",x:lodge.x-10,z:lodge.z+1.9,heading:Math.PI,description:"Villa / Pool / Roof garden"},
  {name:"Cedar Pass",x:-1000,z:trailStart+4,heading:-Math.PI/2,description:"Axle ruts / Cutaway for live suspension"},
  {name:"Eagle Lookout",x:-1000,z:summit,heading:Math.PI/2,description:"Summit / return downhill"},
];
export function walkingHint(p:Point & {height?:number}) {
  const x=p.x-lodge.x,z=p.z-lodge.z;
  if(Math.abs(p.x-center(heightsSign.z)+heightsSign.offset)<10 && Math.abs(p.z-heightsSign.z)<18)
    return "Alder Heights / Juniper Lodge · "+Math.round(Math.hypot(p.x+1011,p.z-1639))+" m";
  if(x>=-26 && x<=-6 && z>26 && z<=46)return "Solstice / hot-air balloon";
  if(x>=-26 && x< -20.22 && z< -5.4 && z>=-29.71)return "Motor gallery / "+Math.round(Math.hypot(x+21,z+34))+" m";
  if(x>=-26 && x< -20.22 && z>5.4 && z<=26)return "Glasshouse / gate "+Math.round(z)+" m";
  if(onLanding(x,z)){
    if(z>stair.z+4)return z>platform.z-platform.half ? "Gondola / lakeside station":"Alpine gondola / "+Math.ceil(platform.z-z)+" m";
    return x>pier.start ? "Lake Alder / private landing":"Boathouse / "+Math.ceil(pier.start-x)+" m";
  }
  if(Math.abs(x-centre)<width && z<first+.86 && z>last-.86)return "Orchid house / butterflies and mist";
  if(z>17.21 && z<26 && Math.abs(x-arch.x)<8.3)return "Lotus garden / lanterns on the bridge";
  if(x>18 && x<stair.start && Math.abs(z-stair.z)<2.77)return "Garden steps / lakeside pavilion";
  if(x>=-4.21 && x<.81 && Math.abs(z)<4 && (p.height??0)>groundAt(lodge.x,lodge.z)+4)
    return "Garden balcony / citrus bar";
  if(x> -2 && x<30 && Math.abs(z)<16 && (p.height??0)>groundAt(lodge.x,lodge.z)+.5) {
    if((p.height??0)>groundAt(lodge.x,lodge.z)+8.87)
      return x>13 && z<1 ? "Roof garden / koi pond":x<12.9 && z>1 ? "Meridian / roof observatory":"Roof garden / Lake Alder";
    if(x>14 && x<21.3 && z>7.6 && z<9.8)return "Staircase / roof garden";
    if(x<10.5 && z< -1.9 && z> -4.3) return "Staircase / sky lounge";
    if(x>22) return z>2.5 ? "Breakfast terrace / Lake Alder":"Sky terrace / Lake Alder";
    if(z>5) return x>12 ? "Roof garden / take the second stairs":"Billiards / play pool";
    if(z< -5 && x>14) return "Listening room / play vinyl";
    if(z< -5) return "Study / mountain library";
    return "Sky lounge / terrace through glass doors";
  }
  if(x>=0 && x<=24 && Math.abs(z)<=15) {
    if(z< -5.1) return x<12 ? "Cinema / behind the seats":x<14 ? "Suite / wardrobe":
      x>20 && z< -9 ? "Suite / watch collection":"Suite / bedside blinds";
    if(z>5.1) return x<12 ? "Kitchen / espresso counter":"Dining / sit for dinner";
    return x<10 ? "Glasshouse / stairs beside entry":"Lounge / spa through gallery";
  }
  if(x>34.5 && x<43.5 && Math.abs(z)<14.5) return "Infinity pool / Lake Alder";
  if(x>24 && x<34.5 && z>10.84 && z<15)return x<30.5 ? "Cabana / summer kitchen":"Supper terrace / lake view";
  if(x>24 && x<46 && Math.abs(z)<16) return z>4 ? "Spa / whirlpool jets":"Terrace / swim at the ladder";
  if(x> -20 && x<44 && Math.abs(z)<28 && Math.abs(z)>15) return "Glasshouse / garden walk";
  const closest=stops.reduce((best,d)=>Math.hypot(d.x-p.x,d.z-p.z)<Math.hypot(best.x-p.x,best.z-p.z) ? d:best);
  const distance=closest===stops[1] ? Math.hypot(x,z):Math.hypot(closest.x-p.x,closest.z-p.z);
  return closest.name+" / "+Math.round(distance)+" m";
}
export function course(from:number,to:number):Point[] {
  const path:Point[]=[];
  const step=from<to ? 12:-12;
  for(let z=from;Math.abs(z-to)>12;z+=step) path.push({x:center(z),z});
  return [...path,{x:center(to),z:to}];
}
