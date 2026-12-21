import * as T from "three";
import {flowers,planter,ring,soft,turn} from "../../highlands/interiors/decor";
import {seeded} from "../../plan";
import {cellar,villa} from "../sites";
import {gold,ivory,cedar,kit,type Kit} from "../kit";
import {table,alcoves,cabinet,collectionName} from "./plan";

const black="#242122",oak="#a56742",claret="#612d33",cream="#deb886",pine="#244342",warm="#ffcb7a";
type P=[number,number,number];
export const wines=[
  {name:"Alder Reserve",year:1998,foil:"#ad5838",label:cream,note:"Estate cabernet / Black cherry, cedar and cocoa"},
  {name:"Lake Terrace",year:2012,foil:"#b39a51",label:ivory,note:"Hillside chardonnay / Lemon peel and toasted hazelnut"},
  {name:"North Slope",year:2006,foil:"#723242",label:"#dc9582",note:"Ridge pinot / Wild berries, thyme and clove"},
];

function arches({b,lit}:Kit) {
  const length=cellar.end-cellar.entry;
  const mid=length/2;
  b.box(black,[mid,-.095,0],length,.198,10.88);
  b.box(black,[mid,4.147,0],length,.16,10.88);
  b.box(cedar,[length,2,0],.201,4.163,10.88);
  for(const s of [-1,1]) {
    b.box(black,[mid,2.051,s*5.419],length,4.115,.166);
    b.box(cedar,[.185,1.964,s*3.517],.263,4.012,3.773);
    for(let j=0;j<4;j++){
      const v=s*(2.113+.868*j);
      b.box(j%2 ? "#9d7155":"#855039",[mid,.021,v],length,.041,.864);
    }
    b.box(oak,[mid,.022,s*.836],length,.043,1.663);
    for(const v of [1.659,1.739,4.236])b.box(gold,[mid,.046,s*v],length,.009,.037);
    for(let j=0;j<19;j++) b.box(cedar,[j*.609,.044,s*2.914],.021,.007,2.392);
  }
  // Tangential brick courses follow an elliptical barrel vault, with
  // pale stone ribs bonded into the pilasters at each display bay.
  const point=(x:number,a:number,offset=0):P=>[x,2.97+(1.053-offset)*Math.sin(a),(5.145-offset)*Math.cos(a)];
  for(let j=0;j<24;j++){
    const a=j*Math.PI/24,c=(j+1)*Math.PI/24;
    const p=point(0,a),r=point(0,c),d=point(length,a),q=point(length,c);
    b.faces(["#5d352a","#703f31","#68392c"][j%3],[p,r,d,d,q,r]);
    for(const x of [.226,2.816,5.523,8.231,10.831]){
      const l=point(x,a,.08),h=point(x,c,.08);
      b.span(j%2 ? "#bc9366":"#a87c59",l,h,.174);
      b.span(gold,point(x+.124,a,.059),point(x+.124,c,.059),.034);
    }
  }
  for(const s of [-1,1]) {
    for(const x of [.226,2.816,5.523,8.231,10.831]) {
      b.box(cedar,[x,1.58,s*4.986],.24,3.19,.71);
      for(let j=0;j<9;j++)b.box(j%2 ? "#966548":"#a77951",[x,.216+j*.361,s*4.664],.215,.354,.289);
      b.box(cream,[x,3.148,s*4.794],.291,.214,.713);
      lit.box(warm,[x,1.814,s*4.508],.041,1.225,.049);
    }
    lit.box(warm,[mid,3.24,s*4.372],length-.2,.032,.068);
    b.box(oak,[mid,3.17,s*4.442],length-.1,.143,.186);
  }
}

function racks(k:Kit){
  const {b,lit,sign}=k;
  const rand=seeded(529);
  for(const s of [-1,1]) {
    for(const [i,x] of alcoves.entries()){
      const z=s*4.979;
      const c=wines[(i+(s>0 ? 1:0))%3];
      b.box(black,[x,1.639,z+.233*s],2.396,3.148,.274);
      b.box(cedar,[x,.314,z],2.429,.54,.938);
      for(const y of [.604,1.664,2.699,3.11]) {
        b.box(oak,[x,y,z],2.432,.082,.828);
        lit.box(warm,[x,y-.038,s*4.566],2.307,.023,.037);
      }
      sign(x,2.905,s*4.604,1.694,.364,s>0 ? Math.PI:0,c.name.toUpperCase(),String(c.year),c.foil);
      for(let j=-3;j<=3;j++)b.box(cedar,[x+j*.374,1.661,z],.036,2.023,.766);
      for(let j=0;j<=4;j++){
        if(j===2)continue;
        b.box(cedar,[x,.971+.344*j,z],2.295,.046,.777);
      }
      for(let row=0;row<6;row++)for(let col=0;col<6;col++){
        if(rand()<.124)continue;
        const a=x+(col-2.5)*.374,y=.797+row*.344;
        b.add(new T.CylinderGeometry(.129,.133,.34,8).rotateX(Math.PI/2),rand()<.56 ? "#304039":"#2c2423",[a,y,s*4.858]);
        b.add(new T.CylinderGeometry(.071,.071,.171,8).rotateX(Math.PI/2),rand()<.34 ? gold:c.foil,[a,y,s*4.608]);
      }
    }
  }
}

function endWall(k:Kit){
  const {b,lit,sign}=k;
  for(const s of [-1,1]) {
    for(let j=0;j<2;j++) {
      const z=s*(2.101+j*1.54);
      for(let i=0;i<2;i++){
        const y=1.023+i*1.47;
        b.box(black,[cabinet,y-.686,z],1.183,.116,1.533);
        b.add(new T.CylinderGeometry(.632,.632,1.042,32).rotateZ(Math.PI/2),oak,[cabinet,y,z]);
        for(let d=-3;d<=3;d++) {
          const length=Math.sqrt(.576**2-(.162*d)**2)*2;
          b.box(d%2 ? cedar:oak,[cabinet-.542,y+.162*d,z],.038,.154,length);
        }
        for(const d of [-1,1]){
          b.add(new T.TorusGeometry(.589,.047,6,32).rotateY(Math.PI/2),d<0 ? gold:black,[cabinet+.53*d,y,z]);
          b.add(new T.TorusGeometry(.632,.048,6,32).rotateY(Math.PI/2),black,[cabinet+.34*d,y,z]);
        }
        b.add(new T.CylinderGeometry(.064,.064,.066,12).rotateZ(Math.PI/2),gold,[cabinet-.574,y+.407,z]);
        sign(cabinet-.578,y,z,.881,.237,-Math.PI/2,"GH   /   "+(i ? 18+j:15+j));
      }
    }
    b.box(cedar,[cabinet-.215,1.707,s*1.211],1.108,3.456,.197);
    lit.box(warm,[cabinet-.796,1.826,s*1.216],.06,2.977,.062);
  }
  b.box(pine,[cabinet,1.95,0],.923,3.84,2.308);
  b.box(cedar,[9.993,.651,0],1.417,1.238,2.356);
  b.box(gold,[9.928,1.302,0],1.499,.081,2.423);
  b.box(black,[9.93,1.391,0],1.587,.12,2.441);
  sign(9.97,3.26,0,2.118,.501,-Math.PI/2,"RESERVE","GLASSHOUSE    /    LIBRARY");
  for(let j=-1;j<=1;j++) {
    const z=.707*j,c=wines[j+1];
    b.add(new T.CylinderGeometry(.249,.283,.127,20),gold,[9.63,1.518,z]);
    bottle(k,9.63,1.58,z,j+1,1.745);
    sign(9.159,1.111,z,.601,.23,-Math.PI/2,String(c.year),"",c.foil);
    b.add(new T.CylinderGeometry(.05,.051,.194,12),gold,[9.987,2.827,z]);
    b.box(gold,[10.104,2.911,z],.324,.043,.079);
    lit.add(new T.CylinderGeometry(.131,.178,.048,18),warm,[9.987,2.711,z]);
  }
}

function bottle({b}:Kit,x:number,y:number,z:number,i:number,r=1){
  const wine=wines[i];
  turn(b,i===1 ? "#4a6241":"#291e23",[x,y,z],[[.089*r,0],[.082*r,.301*r],[.034*r,.374*r],[.033*r,.52*r],[0,.52*r]],12);
  b.add(new T.CylinderGeometry(.038*r,.037*r,.115*r,12),wine.foil,[x,y+.47*r,z]);
  b.add(new T.CylinderGeometry(.088*r,.089*r,.141*r,12),wine.label,[x,y+.172*r,z]);
  ring(b,wine.foil,[x,y+.131*r,z],.089*r,.009*r);
  ring(b,gold,[x,y+.246*r,z],.087*r,.007*r);
  b.add(new T.SphereGeometry(.023*r,7,4),wine.foil,[x-.088*r,y+.195*r,z]);
}

function tasting(k:Kit){
  const {b,lit}=k;
  const {x,length,width}=table;
  soft(b,black,[x,.812,0],length,.164,width,.08);
  soft(b,gold,[x,.875,0],length+.014,.041,width+.013,.019);
  soft(b,"#d1a479",[x,.933,0],length+.021,.09,width+.018,.043);
  b.box(cedar,[x,.984,0],length-.02,.012,.544);
  flowers(b,x+.25,.998,0,.149,pine);
  for(const s of [-1,1]) {
    b.box(black,[x+1.325*s,.399,0],.29,.716,1.301);
    b.box(gold,[x+1.325*s,.153,0],.342,.079,1.381);
    planter(b,1.129,s*3.798,.481,.047);
    for(let j=-1;j<=1;j++){
      const u=x+1.366*j;
      for(const d of [-1,1])for(const a of [-1,1])
        b.box(oak,[u+.294*a,.281,1.169*s+.244*d],.062,.462,.062);
      soft(b,claret,[u,.584,s*1.176],.76,.205,.681,.101);
      soft(b,claret,[u,.938,s*1.487],.762,.772,.176,.077,s*.104);
      b.box(gold,[u,.847,s*1.57],.657,.035,.067);
      b.box(pine,[u,.984,s*.532],.776,.011,.447);
      b.add(new T.CylinderGeometry(.182,.172,.026,24),ivory,[u,1.004,s*.532]);
      soft(b,claret,[u,1.043,s*.532],.126,.043,.249,.021,0,.25);
      turn(b,"#cbcec5",[u+.289*s,.991,.413*s],[[.075,0],[.009,.019],[.008,.132],[.084,.196],[.081,.282],[.066,.316]],16);
      ring(b,gold,[u+.289*s,1.307,.413*s],.068,.006);
      if(s===1)bottle(k,u-.396,.996,0,j+1);
    }
  }
  for(const j of [-1,0,1]){
    const u=x+1.441*j;
    b.box(gold,[u,3.614,0],.027,.991,.031);
    ring(b,gold,[u,2.811,0],.554,.031);
    ring(lit,warm,[u,2.772,0],.536,.017);
    for(let i=0;i<10;i++) {
      const p=u+.518*Math.cos(i*.628),v=.518*Math.sin(i*.628);
      b.span(gold,[u,3.189,0],[p,2.829,v],.013);
      b.box(gold,[p,2.721,v],.018,.172,.017);
      lit.add(new T.OctahedronGeometry(.082).scale(1,2.245,1),warm,[p,2.564,v]);
    }
  }
}

export function reserve(){
  const k=kit(villa,1);
  arches(k);
  racks(k);
  endWall(k);
  tasting(k);
  const room=k.finish(`
      {
      vec3 p=deckPoint;
      float t=1.-smoothstep(.05,.613,p.y);
      float shadow=1.-smoothstep(0.,.8,length(max(abs(p.xz-vec2(5.35,0.))-vec2(2.11,1.41),0.)));
      float wall=smoothstep(3.77,4.67,abs(p.z))+smoothstep(9.12,10.11,p.x);
      float grain=sin(102.*p.y+1.53*sin(17.*p.z+9.*p.x)+.6*sin(45.*p.x));
      float highlight=exp(-3.*pow(abs(abs(p.z)-4.47),2.))*smoothstep(0.,2.,p.y);
      diffuseColor.rgb*=vec3(.77,.65,.58)*(.91+.06*grain+.24*highlight)*
        (1.-t*(.56*shadow+.43*wall));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.4)*highlight;
      }
    `);
  room.name=collectionName;
  room.position.set(cellar.entry,0,cellar.centre);
  return room;
}
