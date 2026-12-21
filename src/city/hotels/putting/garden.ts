import * as T from "three";
import {gold,ivory} from "../../parking/kit";
import {ring,soft,turn,type Builder} from "../../highlands/interiors/decor";
import {seeded} from "../../plan";
import type {Suite} from "../kit";

const cedar="#83432a",varnish="#9c281d",wood="#33211c",slate="#363d3c",linen="#ffdb95";
type V=[number,number,number];

export function pine(b:Builder,x:number,y:number,z:number,size:number){
  const rand=seeded(118);
  const p=(u:number,t:number,v:number):V=>[x+size*u,y+t*size,z+v*size];
  const limb=[p(0,0,0),p(.14,.32,0),p(.05,.56,-.03),p(.19,.79,-.04),p(.13,.96,0)];
  for(let i=1;i<limb.length;i++)b.span(wood,limb[i-1],limb[i],(.139-i*.021)*size);
  for(const [u,t,v,i] of [[-.26,.58,.16,1],[.31,.65,.22,2],[.44,.81,-.11,2],[-.13,.83,-.15,3],[.12,1.03,0,4]]){
    b.span(wood,limb[i],p(u,t,v),size*.049);
    for(let j=0;j<9;j++){
      const a=j*2.4,r=j*.024;
      b.add(new T.DodecahedronGeometry(size*(.12+rand()*.05)).scale(1,.66,.947),
        ["#3e6638","#72904a","#2e533e","#284838"][Math.floor(j*.43)],p(u+r*Math.cos(a),t+.05-.42*r,v+r*Math.sin(a)));
    }
  }
}

export function lantern(b:Builder,lit:Builder,x:number,y:number,z:number,r:number){
  const profile:[number,number][]=[[.83,0],[.84,.17],[.26,.33],[.29,1.24],[.78,1.49],[.78,1.61],[0,1.61]];
  turn(b,slate,[x,y,z],profile.map(([u,v])=>[r*u,r*v]),8);
  lit.box(linen,[x,y+r*1.99,z],r*.85,.87*r,.84*r);
  for(const s of [-1,1])for(const t of [-1,1])
    b.box(wood,[x+s*r*.43,y+r*2,z+t*r*.43],.094*r,.879*r,.094*r);
  b.add(new T.CylinderGeometry(r*.377,r*1.19,.549*r,4).rotateY(Math.PI/4),slate,[x,y+2.66*r,z]);
  b.add(new T.SphereGeometry(.214*r,10,6),gold,[x,y+r*3.06,z]);
}

// The far end of the gallery: a floating moon, handrails and the
// arched footbridge over a narrow trough of gravel and water.
export function moonGarden(k:Suite){
  const {b,lit,half,solid,sign}=k;
  const x=half-.72,z=2.87;
  b.box(wood,[x,2.61,z],.19,5.17,5.52);
  solid(x-.608,z,1.45,5.47);
  for(let j=-15;j<=15;j++){
    b.box(j%3 ? cedar:"#a96337",[x-.117,2.63,z+j*.173],.152,5.19,.099);
  }
  lit.add(new T.CircleGeometry(1.863,72).rotateY(-Math.PI/2),linen,[x-.207,2.548,z]);
  for(let i=0;i<3;i++)b.add(new T.TorusGeometry(1.879+.068*i,.036,6,72).rotateY(Math.PI/2),i===1 ? gold:wood,[x-.246,2.548,z]);
  b.box("#434538",[x-.787,.18,z],1.31,.338,5.473);
  lit.box("#26777e",[x-.805,.332,z],1.261,.076,5.409);
  b.box(wood,[x-1.381,.212,z],.163,.367,5.489);
  lit.box(linen,[x-1.465,.286,z],.021,.043,5.117);
  const rand=seeded(25);
  for(let j=0;j<129;j++){
    const s=j%2 ? 1:-1;
    const u=x-.411-rand()*.814,v=z+s*(1.22+rand()*1.38);
    b.add(new T.IcosahedronGeometry(.089+.148*rand()),["#414844","#b19779","#526141"][j%3],[u,.399+rand()*.122,v]);
  }
  pine(b,x-.762,.41,z-1.768,1.591);
  lantern(b,lit,x-.698,.446,z+1.827,.426);
  const at=(u:number,t:number,i:number):V=>[x-.815+u,.463+t+.438*(1-(i/10)**2),z+.158*i];
  for(let i=-10;i<=10;i++){
    b.add(new T.BoxGeometry(.772,.086,.166).rotateX(.053*i),i%3 ? cedar:wood,at(0,0,i));
    for(const s of [-1,1]){
      const d=s*.409;
      if(i%2===0){
        b.box(varnish,at(d,.235,i),.055,.588,.064);
        b.add(new T.SphereGeometry(.059,10,6),gold,at(d,.546,i));
      }
      if(i<10)for(const h of [0,.236,.462])b.span(varnish,at(d,h,i),at(d,h,i+1),h===.236 ? .033:.068);
    }
  }
  b.box(wood,[0,4.267,6.082],4.297,.93,.18);
  for(const s of [-1,1])b.box(gold,[s*1.737,4.837,6.082],.049,.568,.049);
  sign(0,4.267,6.18,4.218,.87,0,"CLOUD NINE   >","JAPANESE GARDEN  /  PUTTING CLUB","#f39b55");
}

export function caddie(k:Suite){
  const {b,lit,solid}=k;
  const x=3.803,z=1.459;
  solid(x,z,1.017,1.186,1.79);
  turn(b,"#a4512f",[x,.061,z],[[0,0],[.269,0],[.284,.08],[.242,.858],[.336,1.06],[.323,1.19],[.264,1.21],[.26,.81],[0,.812]],24);
  for(const y of [.121,.199,.954,1.154,1.241])ring(b,gold,[x,y,z],y<1 ? .274:.322,.019);
  soft(b,cedar,[x-.245,.474,z],.272,.591,.426,.067);
  for(const s of [-1,1]){
    b.box(wood,[x-.372,.49,z+s*.088],.049,.56,.046);
    b.box(gold,[x-.397,.565,z+s*.088],.013,.085,.062);
  }
  for(let i=0;i<7;i++) {
    const a=i*2.4;
    const end:V=[x+.29*Math.cos(a),1.365+.061*i,z+.29*Math.sin(a)];
    b.span("#b0c6c6",[x,.641,z],end,.024);
    soft(b,i%2 ? gold:"#d3d6d2",[end[0],end[1],end[2]+.071],.069,.104,.218,.027,.26,a*.21);
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const u=5.047+i*2.79;
      b.box(wood,[u,.34,2.504+1.808*s],.249,.597,.282);
      lit.box(ivory,[u,.613,2.504+1.808*s],.228,.231,.245);
      soft(b,gold,[u,.742,2.504+1.808*s],.284,.062,.293,.023);
    }
  }
}

export function shrine(b:Builder,x:number,y:number,z:number,r:number){
  for(const s of [-1,1]){
    const u=.397*s*r;
    b.add(new T.CylinderGeometry(.058*r,.074*r,r*1.09,10),varnish,[x+u*.6,y+.545*r,z+u*.8]);
    b.box(gold,[x+u*.6,y+.072*r,z+u*.8],r*.156,r*.145,r*.162);
  }
  for(let i=-7;i<7;i++)for(const h of [0,.076]){
    const top=(j:number):V=>[x+.0624*r*j,y+r*(1.082+h+.103*(j/7)**2),z+.0832*r*j];
    b.span(h ? slate:varnish,top(i),top(i+1),r*.091);
  }
  b.span(varnish,[x-.37*r,y+.824*r,z-.493*r],[x+.37*r,y+.824*r,z+.493*r],.099*r);
  b.box(gold,[x,y+.947*r,z],.139*r,.22*r,.15*r);
}
