import * as T from "three";
import {model} from "../harbor/model";

type V=[number,number,number];
const sand="#fcf1d7",teak="#a06535",navy="#183340";
function yacht(stripe:string) {
  const b=model();
  const sections=[[-4.62,.031],[-3.44,.793],[-2,1.218],[0,1.366],[2.029,1.34],[3.654,1.193],[4.117,.967]];
  for(let j=1;j<sections.length;j++) {
    const [a,u]=sections[j-1],[d,v]=sections[j];
    for(const s of [-1,1]) {
      const side=(t:number,w:number,y:number):V=>[s*w*(.733+.253*y),y+.012*t*t,t];
      for(const [low,high,c] of [[-.529,.176,navy],[.176,.598,sand],[.598,.721,stripe],[.721,.94,sand]] as const)
        b.faces(c,[side(a,u,low),side(a,u,high),side(d,v,high),side(d,v,high),side(d,v,low),side(a,u,low)]);
      const t=side(a,u,.94),q=side(d,v,.94),k:V=[0,t[1],a],l:V=[0,q[1],d];
      b.faces(teak,[t,q,k,q,k,l]);
      b.span(sand,[t[0],t[1]+.397,a],[q[0],q[1]+.397,d],.024);
      b.span(sand,t,[t[0],t[1]+.4,a],.031);
    }
  }
  b.box(sand,[0,.671,4.111],1.842,.946,.062);
  b.box(sand,[0,1.107,-.073],1.837,.461,3.397);
  b.box(navy,[0,1.345,-.125],1.76,.286,2.937);
  b.box(sand,[0,1.531,-.116],1.879,.123,3.293);
  for(let j=-1;j<=1;j++) b.box(sand,[0,1.36,j*.818],1.812,.273,.061);
  b.box(teak,[0,5.829,0],.098,11.681,.113);
  b.span(teak,[0,2.074,0],[.811,2.176,3.932],.073);
  b.span(navy,[0,11.57,0],[0,1.117,-4.48],.026);
  // Cambered fabric panels sharing radial seams, not flat triangles.
  for(const s of [-1,1]) for(let i=0;i<10;i++) for(let j=0;j<6;j++) {
    const at=(row:number,k:number):V=>{
      const u=k/6,v=row/10,base=s>0 ? 2.137:1.564;
      return [(1-v)*(.56*Math.sin(Math.PI*u)+u*(s>0 ? .82:.096)),
        base+v*(s>0 ? 9.462:8.453),s*((1-v)*u*3.859+.097)];
    };
    b.faces(i===2 || s>0 && i===7 ? stripe:s>0 ? sand:"#f6e0b2",
      [at(i,j),at(i+1,j),at(i,j+1),at(i,j+1),at(i+1,j),at(i+1,j+1)]);
  }
  b.faces(stripe,[[0,11.786,0],[0,11.31,0],[.27,11.573,1.37]]);
  b.add(new T.CircleGeometry(1,22).rotateX(-Math.PI/2).scale(1.409,1,4.773),"#185269",[0,.056,0]);
  return b.finish();
}

export function regatta(world:T.Group,moorings:T.Vector2[]) {
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const designs=["#d25837","#29587e","#d39337"].map(yacht);
  const craft=moorings.map(({x,y:z},i)=>{
    const boat=new T.Mesh(designs[i%3],paint);
    boat.position.set(x,9,z);
    boat.scale.setScalar(.788+.07*(i%5));boat.name="Lake Alder / sloop";
    world.add(boat);
    return boat;
  });
  return (time:number,near:boolean)=>{
    for(const [i,b] of craft.entries()) {
      b.visible=near;
      if(!near)continue;
      const t=time*.618+i*1.761;
      b.rotation.set(.025*Math.cos(t),.132+.417*Math.sin(i*2.51)+.061*Math.sin(t*.24),.057*Math.sin(t));
      b.position.y=9.046+.032*Math.sin(t);
    }
  };
}
