import * as T from "three";
import {model} from "../../harbor/model";
import {gold,ivory,charcoal,type Kit} from "../kit";
import {vault} from "../sites";
import {lockName} from "./plan";

type V=[number,number,number];
const {entry,centre,door}=vault;
const axis=1.619,radius=1.867;
const nickel="#8b9c9c",black="#182329",teal="#184448",champagne="#ffdc94";
const tau=Math.PI*2;

export function vaultFront({b,lit,sign,root}:Kit){
  // Radial jamb: the edge of each sector is projected to the rectangular
  // wall opening. A low threshold cuts the circle flush with the deck.
  const at=(x:number,a:number,r:number):V=>[entry+x,axis+r*Math.sin(a),centre+r*Math.cos(a)];
  const span=(a:number)=>Math.min(door/Math.abs(Math.cos(a)),2.28/Math.abs(Math.sin(a)));
  for(let i=0;i<80;i++) {
    const a=i*tau/80,d=(i+1)*tau/80;
    for(const offset of [-.283,1.073]){
      const p=at(offset,a,radius),q=at(offset,d,radius),e=at(offset,a,span(a)+.109),f=at(offset,d,span(d)+.109);
      b.faces(teal,[p,q,e,e,q,f]);
    }
    const p=at(-.284,a,radius),q=at(-.284,d,radius),e=at(1.074,a,radius),f=at(1.074,d,radius);
    b.faces(i%2 ? "#44565d":"#3c4b55",[p,q,e,e,q,f]);
    b.span(i%2 ? gold:nickel,at(-.417,a,1.924),at(-.418,a,i%4===0 ? 2.142:2.043),.049);
    for(const x of [-.307,.179,.948])b.span(gold,at(x,a,radius),at(x,d,radius),.059);
    for(const x of [-.372,1.108])lit.span(champagne,at(x,a,1.882),at(x,d,1.882),.037);
    if(i%4===0)b.add(new T.CylinderGeometry(.049,.049,.089,6).rotateZ(1.571),ivory,at(-.477,a,2.108));
  }
  b.box(teal,[entry+.337,4.126,centre],1.55,.649,4.591);
  b.box(charcoal,[entry-.463,3.917,centre],.121,.578,4.89);
  sign(entry-.533,3.917,centre,4.637,.547,-Math.PI/2,"ALDER    R E S E R V E","",gold);
  for(const s of [-1,1]){
    const v=centre+3.11*s;
    b.box(black,[entry-.29,2.149,v],.421,4.298,1.987);
    b.box(teal,[entry-.518,2.212,v],.067,3.996,1.821);
    for(let j=-6;j<=6;j++) {
      const z=v+.134*j;
      const high=4.151-Math.abs(j)*.118;
      b.box(gold,[entry-.568,high/2,z],.043,high,.031);
      if(j%3===0)lit.box(champagne,[entry-.596,2.883,z],.021,high-2.86,.036);
    }
    for(const h of [.36,.533,2.356])b.box(gold,[entry-.611,h,v],.066,.049,1.831);
    b.box(black,[entry-.632,1.534,v],.111,1.189,1.66);
    sign(entry-.695,1.768,v,1.529,.674,-Math.PI/2,s>0 ? "B9":"THE VAULT",s>0 ? "41 M   BELOW":"GEM GALLERY",gold);
    lit.box("#91eac6",[entry-.697,1.212,v],.031,.033,.874);
    for(const d of [1.284,1.56]){
      b.box(gold,[entry-2.841,.022,centre+s*d],5.751,.015,.042);
      lit.box(ivory,[entry-2.827,.025,centre+s*(d+.064)],5.611,.014,.027);
    }
  }
  for(let j=0;j<6;j++){
    for(const s of [-1,1])b.span(gold,[entry-.97-j*.713,.033,centre],[entry-1.245-j*.713,.033,centre+s*.579],.041);
  }
  const lock=new T.Group();
  lock.name=lockName;
  lock.position.set(entry+.453,axis,centre);
  root.add(lock);
  const body=model(),handle=model();
  const disc=(r:number,h:number,x:number,color:string)=>body.add(
    new T.CylinderGeometry(r,r,h,64).rotateZ(Math.PI/2),color,[x,0,0]);
  disc(1.849,.497,0,black);
  for(const s of [-1,1]){
    disc(1.792,.061,.269*s,nickel);
    disc(1.516,.074,.322*s,gold);
    disc(1.463,.058,.37*s,teal);
    disc(1.193,.044,.402*s,black);
    disc(1.125,.049,.423*s,"#4a6266");
    disc(.814,.063,.44*s,"#182f3a");
    disc(.193,.283,.479*s,gold);
    const radial=(a:number,r:number,x=.487):V=>[x*s,r*Math.sin(a),r*Math.cos(a)];
    for(let j=0;j<48;j++){
      const a=tau*j/48;
      body.span(j%3 ? gold:champagne,radial(a,.832),radial(a,j%3 ? .991:1.101),.034);
      if(j%2===0)body.add(new T.CylinderGeometry(.046,.046,.076,6).rotateZ(1.571),black,radial(a,1.659,.341));
      if(j%6===0){
        const pin=radial(a,1.361,.394);
        body.add(new T.CylinderGeometry(.102,.102,.139,12).rotateZ(1.571),gold,pin);
        body.add(new T.CylinderGeometry(.062,.062,.097,6).rotateZ(1.571),nickel,radial(a,1.361));
        handle.span(gold,radial(a,.018,.613),radial(a,.612,.613),.049);
      }
    }
    handle.add(new T.TorusGeometry(.601,.056,10,48).rotateY(1.571),gold,[s*.618,0,0]);
    handle.add(new T.CylinderGeometry(.125,.125,.097,12).rotateZ(1.571),ivory,[s*.685,0,0]);
  }
  for(const [shape,name] of [[body,"Disc"],[handle,"Wheel"]] as const){
    const m=new T.Mesh(shape.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.325,
      metalness:.312,emissive:"#271e14",emissiveIntensity:.53}));
    m.name=name;
    lock.add(m);
  }
}
export function positionLock(lock:T.Group,t:number){
  const u=T.MathUtils.smoothstep(t,.216,1);
  lock.position.z=centre+3.965*u;
  lock.children[0].rotation.x=2.14*u;
  lock.children[1].rotation.x=2.14*u+tau*.875*T.MathUtils.smoothstep(t,0,.243);
}
