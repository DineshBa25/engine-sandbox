import * as T from "three";
import {streetCar} from "./arrival/car";
import {parkadeFace} from "./cabPlan";
import type {Block} from "../plan";
import type {City} from "../scenery";
import {apron,near,far,turn,lane,run,rise,worldPoint,floorName,terraces,founders,type Garage} from "./sites";
import {fieldHouse,scarf} from "./founders";
import {roofLookout,landscape} from "./viewpoint";
import {hairpin,header} from "./guides";
import {cedar,charcoal,ivory,sand,gold,type Kit} from "./kit";
import {gardenPlaques,seaportGarden} from "../park/seaport";
import {walkWidth} from "../paving";

// Keep the planted part of each park, but not the old paths through the ramp.
export function parkApron(city:City,block:Block,g:Garage) {
  const x0=block.x-block.length/2+walkWidth,x1=block.x+block.length/2-walkWidth;
  const z0=block.z-block.width/2+walkWidth,z1=block.z+block.width/2-walkWidth;
  function lawn(a:number,b:number,c:number,d:number){
    city.part("turf","#7e994e",(a+b)/2,-.037,(c+d)/2,b-a,.164,d-c);
    city.pavingTops.add((a+b)/2,(c+d)/2,b-a,d-c,.045);
  }
  if(g===terraces[0])seaportGarden(city,g.x-far,z1);
  else lawn(x0,g.x-far,z0,z1);
  lawn(g.x-near,x1,z0,z1);
  lawn(g.x-far,g.x-near,g.z+run+apron,z1);
  city.box("#bcb4a4",g.x-turn/2,-.044,(z0+g.z-apron)/2,far-near,.18,g.z-apron-z0);
  city.pavingTops.add(g.x-turn/2,(z0+g.z-apron)/2,far-near,g.z-apron-z0,.046);
}

export function streetLevel(k:Kit,city:City) {
  const {g,b,lit,sign,root}=k;
  if(g===founders)fieldHouse(k,city);
  const mid=run/2;
  const steel="#32444a",stone="#938b80";
  function plinth(u0:number,u1:number,v0:number,v1:number){
    const u=(u0+u1)/2,v=(v0+v1)/2,p=worldPoint(g,u,v);
    city.solids.add(p.x,p.z,v1-v0,u1-u0,rise-.22,-.12);
    b.box(steel,[u,2.184,v],u1-u0,4.368,v1-v0);
  }
  plinth(-apron,run+apron,near,-lane);
  plinth(-apron,run+apron,lane,11);
  plinth(-12.78,run+apron,11,17);
  plinth(parkadeFace,-12.78,11,12.21);
  plinth(parkadeFace,-12.78,15.79,17);
  plinth(-apron,run+apron,17,far);
  plinth(run+.1,run+apron,-lane,lane);
  landscape(b,city,g);
  if(g===terraces[0])gardenPlaques(k);
  b.box("#495054",[-16,.027,0],12,.053,8);
  for(const s of [-1,1]) {
    b.box(ivory,[-16,.064,s*3.65],12,.016,.1);
    for(const u of [-7,-12,-17])lit.box(ivory,[u,4.264,s*2.578],3.19,.147,.101);
    const wall=s*(lane-.064);
    b.box(stone,[-10.781,.397,wall],12.36,.794,.149);
    b.box(g.accent,[-10.78,.858,wall],12.35,.125,.157);
    for(const i of [0,1,4]){
      const u=-5.87-2.52*i;
      b.box(charcoal,[u,2.094,wall],.324,4.188,.23);
      lit.box(ivory,[u,2.238,wall-s*.143],.077,2.702,.066);
    }
    sign(-12.164,2.29,wall-s*.04,6.781,1.236,s>0 ? Math.PI:0,g.name.toUpperCase(),"$2   /   30 MIN      -      $24   /   DAY");
    for(const u of [-7.36,-6.59])for(const d of [-1,1]){
      b.span(gold,[u-.57,1.71+d*.33,wall-s*.032],[u-.076,1.71,wall-s*.032],.123);
    }
    const v=s<0 ? near:far;
    for(let i=0;i<10;i++){
      const u=mid+(i-4.5)*6;
      b.box(stone,[u,2.187,v+s*.133],.421,4.374,.356);
      for(let j=0;j<7;j++)b.box("#556668",[u+2.98,1.23+.37*j,v+s*.104],5.556,.135,.215);
    }
  }
  // Street lift in its own illuminated recess, not in the ticket lane.
  const landing=new T.Group();
  landing.position.set(parkadeFace,0,14);
  landing.rotation.y=Math.PI/2;
  root.add(landing);
  b.box(steel,[-13.48,3.7,14],1.4,1.336,3.58);
  b.box(stone,[-14.9,-.01,14],4.2,.114,6);
  for(const s of [-1,1]) {
    lit.box(ivory,[-14.271,1.52,14+s*1.385],.098,2.964,.074);
    for(let j=0;j<10;j++)b.box(cedar,[-14.202,2.071,14+s*(1.45+.15*j)],.141,4.14,.084);
  }
  sign(-14.297,3.49,14,3.57,.782,-Math.PI/2,"LIFT    /    STREET","PARKING   +   ROOFTOP");
  for(const [start,end] of [[near,-4],[4,11],[17,far]]) {
    const n=Math.ceil((end-start)/4.7),step=(end-start)/n;
    for(let i=0;i<n;i++) {
      const v=start+step*(i+.5);
      b.box("#1a3138",[-17.027,2.11,v],.11,3.771,step-.43);
      for(let j=0;j<6;j++)b.box(cedar,[-17.149,2.159,v+(j-2.5)*.233],.211,3.992,.113);
      lit.box(ivory,[-17.171,2.088,v+step*.41],.071,3.131,.069);
    }
  }
  for(const u of [-apron-.288,run+apron+.174]){
    const s=u<0 ? -1:1;
    b.box(charcoal,[u,4.2,8],.362,.561,54.358);
    b.box(g.accent,[u+s*.637,4.219,0],1.274,1.241,10.799);
    sign(u+s*1.289,4.221,0,10.498,1.094,s*Math.PI/2,"P    /    "+g.name.toUpperCase());
  }
  for(const s of [-1,1]) {
    const z=s*6.5;
    b.box(g.accent,[-17.61,2.125,z],.406,4.25,2.59);
    sign(-17.826,2.63,z,2.364,2.098,-Math.PI/2,"P");
    b.box(sand,[-17.749,1.49,z],.188,.135,2.228);
    sign(-17.829,1.079,z,2.394,.53,-Math.PI/2,g.levels+" LEVELS");
  }
  const p=worldPoint(g,parkadeFace,14);
  return streetCar(landing,city,p.x,p.z,0,.051,g.accent,cedar,g.levels);
}

export function perimeter(k:Pick<Kit,"b"|"lit"|"g"|"level">,sign?:Kit["sign"]) {
  const {b,lit,g,level}=k;
  const top=level===g.levels;
  const marine=terraces.find(t=>t===g)?.marine;
  const concrete=g===founders ? "#374252":marine ? "#d4d1c4":"#ccc0ae";
  const mid=run/2;
  for(const side of [-1,1]){
    const v=side<0 ? near:far;
    const u=side<0 ? -apron:run+apron;
    b.box(concrete,[mid,.123,v],60,.682,.321);
    b.box(concrete,[u,.123,turn/2],.327,.682,53.711);
    for(const h of [.71,1.128]){
      b.box(charcoal,[mid,h,v],60,.084,.089);
      b.box(charcoal,[u,h,turn/2],.089,.084,54);
    }
    if(sign)for(let i=0;i<=20;i++){
      b.box(charcoal,[-apron+3*i,.758,v],.079,.786,.086);
      b.box(charcoal,[u,.758,near+i*2.7],.088,.786,.077);
    }
    lit.box(ivory,[mid,.234,v+side*.175],59.729,.042,.05);
    lit.box(ivory,[u+side*.175,.234,8],.051,.042,53.79);
    b.box(g.accent,[mid,-.173,v+side*.076],60.533,.204,.319);
    b.box(g.accent,[u+side*.076,-.173,8],.321,.204,53.713);
    if(!top) {
      if(g===founders)scarf(k,side,!sign);
      for(let i=0;i<10;i++){
        const x=-apron+i*6;
        b.box(concrete,[x,2.297,v],.417,rise,.598);
        if(marine) {
          const face=v+side*.318;
          b.span(g.accent,[x,.196,face],[x+3,4.36,face],.207);
          b.span(g.accent,[x+3,4.36,face],[x+6,.196,face],.207);
        } else if(g!==founders && i%2===level%2) {
          for(let n=0;n<9;n++)b.box(cedar,[x+.55+n*.61,2.386,v+side*.344],.167,4.114,.368);
        }
      }
      for(let i=0;i<=6;i++){
        const z=near+i*9;
        b.box(concrete,[u,2.291,z],.56,rise,.566);
        if(g!==founders) {
          const color=marine ? "#547474":cedar;
          if(!sign)b.box(color,[u+side*.366,2.3,z],.387,rise,1.36);
          else for(let n=-2;n<=2;n++)b.box(color,[u+side*.366,2.3,z+.372*n],.387,rise,.134);
        }
      }
    }
    const label=floorName(g,level);
    if(!sign || side===1 && top)continue;
    b.box(charcoal,[u-side*.263,.828,8],.122,.998,6.067);
    sign(u-side*.341,.828,8,5.966,.935,-side*Math.PI/2,label+"    /    "+(top ? "SKY DECK":g.name.toUpperCase()));
  }
}

function edgeRail({b,lit,g}:Kit,v:number,x:number){
  for(const s of [-1,1]){
    const z=v+s*(lane+.09);
    b.box(charcoal,[run/2,.211,z],run,.422,.161);
    for(let i=0;i<=13;i++)b.box(charcoal,[i*2,.71,z],.102,.927,.088);
    b.box(g.accent,[run/2,1.113,z],run,.107,.123);
    lit.box(ivory,[run/2,.419,z],run,.051,.179);
  }
  b.box(charcoal,[x,.595,v],.191,1.19,lane*2);
  for(let i=-7;i<=7;i++)b.span(gold,[x,.311,v+.508*i],[x,.866,v+.508*i+.289],.221);
}

export function openDeck(k:Kit) {
  const {g,b,lit,level,sign}=k;
  const top=level===g.levels,d=level%2 ? 1:-1;
  const u=d>0 ? run:0,v=d>0 ? 0:turn;
  perimeter(k,k.sign);
  edgeRail(k,v,run-u);
  header(k,u,v,0,d,level===1 ? "EXIT   /   STREET":"DOWN   /   L"+(level-1));
  if(!top){
    edgeRail(k,turn-v,run-u);
    header(k,u,turn-v,0,d,"UP   /   L"+(level+1)+(level===g.levels-1 ? "    ROOF":""));
    hairpin(k,d);
    for(let i=-3;i<=3;i++){
      for(const z of [-10,8,26]){
        b.box(charcoal,[13+i*7.26,4.211,z],.29,.316,6.68);
        lit.box(ivory,[13+i*7.26,4.039,z],.172,.051,6.524);
      }
    }
  } else {
    roofLookout(k);
    b.box(g.accent,[13,4.201,34],4.117,.293,3.18);
    b.box(charcoal,[13,4.481,34],3.37,.269,2.322);
    sign(13,2.24,35.028,3.091,1.011,0,"P   /   ROOF",g.name.toUpperCase());
    for(const x of [-16.79,42.79])for(const z of [-17.61,33.61]) {
      b.box(charcoal,[x,2.684,z],.137,5.368,.132);
      b.box(g.accent,[x,5.24,z],.411,.27,2.418);
      lit.box(ivory,[x,5.083,z],.354,.064,2.34);
    }
  }
}
