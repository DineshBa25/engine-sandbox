import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import type {model} from "../../harbor/model";
import {canvasMap} from "../../../aircraft/geometry";
import type {House} from "../houseKit";

export type Builder=ReturnType<typeof model>;
type V=[number,number,number];
export function soft(b:Builder,c:string,p:V,l:number,h:number,w:number,r:number,rx=0,ry=0,rz=0) {
  b.add(new RoundedBoxGeometry(l,h,w,1,r),c,p,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));
}
export function turn(b:Builder,c:string,p:V,profile:[number,number][],sides=16) {
  b.add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),sides),c,p);
}
export function ring(b:Builder,c:string,p:V,r:number,t:number) {
  b.add(new T.TorusGeometry(r,t,5,r<.1 ? 12:r<.26 ? 18:24).rotateX(Math.PI/2),c,p);
}
export function leaf(b:Builder,p:V,angle:number,length:number,rise:number,width:number,c:string) {
  const [x,y,z]=p,dx=Math.cos(angle),dz=Math.sin(angle);
  const tip:V=[x+dx*length,y+rise,z+dz*length];
  const a=x+dx*length*.57,v=z+dz*length*.57,t=y+rise*.77+length*.23;
  const left:V=[a-dz*width,t-width*.6,v+dx*width],right:V=[a+dz*width,t-width*.6,v-dx*width];
  const mid:V=[a,t,v];
  b.faces(c,[p,mid,left,p,right,mid,mid,tip,left,mid,right,tip]);
}
export function planter(b:Builder,x:number,z:number,r:number,y:number) {
  turn(b,"#48504c",[x,y,z],[[.68*r,0],[.78*r,.12*r],[r,1.65*r],[.96*r,1.74*r],[0,1.74*r]]);
  ring(b,"#c89c5a",[x,y+r*1.68,z],r,.025*r);
  for(let j=0;j<26;j++) {
    const a=2.4*j,t=j/26;
    const base:V=[x+.51*r*Math.cos(a),y+r*(1.71+.81*t),z+.51*r*Math.sin(a)];
    b.span("#426143",[x,y+1.68*r,z],base,.034*r);
    leaf(b,base,a,(1.85-1.05*t)*r,(t*3.5-.49)*r,.29*r,["#236048","#4f8446","#79964f","#354d35"][j%4]);
  }
}
export function flowers(b:Builder,x:number,y:number,z:number,r=.148,c="#a75839") {
  turn(b,c,[x,y,z],[[.66*r,0],[r,.54*r],[r,1.28*r],[.59*r,1.96*r],[.62*r,2.26*r],[0,2.26*r]]);
  ring(b,"#dba75c",[x,y+2.18*r,z],.618*r,.038*r);
  // The paint builder takes a snapshot of each placement.
  const petals=new T.DodecahedronGeometry(r*.372), center=new T.IcosahedronGeometry(.21*r);
  for(let j=0;j<19;j++) {
    const a=j*2.4,t=(j+1)/19,d=r*(1-t)*2.1;
    const p:V=[x+Math.cos(a)*d,y+r*(3.37+1.44*t+.35*Math.cos(j)),z+Math.sin(a)*d];
    b.span("#3c6349",[x,y+2.16*r,z],p,.042*r);
    leaf(b,[x,y+2.3*r,z],a,r*1.55,r*(.53+.54*t),.34*r,j%2 ? "#305b3b":"#738841");
    b.add(petals,["#fcdec2","#f7ae79","#fff7e4","#d66860"][j%4],p);
    b.add(center,"#dd9c3e",[p[0],p[1]+.241*r,p[2]]);
  }
}
export function volumes(b:Builder,x:number,y:number,z:number) {
  for(let i=0;i<3;i++) {
    const a=i*.19-.11;
    for(const d of [-1,0,1]) b.add(new T.BoxGeometry(d ? .37:.35,d ? .007:.044,d ? .28:.264).rotateY(a),
      d ? ["#284548","#984a32","#c4a373"][i]:"#f1dbb9",[x,y+.03+.06*i+d*.026,z]);
  }
}

// A woven runner, drawn at a constant motif size even for very long rugs.
export function rug(h:Pick<House,"room"|"inside">,x:number,z:number,l:number,w:number,y=.074,field="#8f4033",edge="#204246") {
  const count=Math.round(l/w*1.56),width=count*234+84;
  const map=canvasMap(width,448,c=>{
    const cream="#e9cf9e",gold="#c78d52";
    for(const [i,color] of [edge,cream,field,gold,edge,cream,field].entries()){
      const d=[0,5,9,18,21,35,39][i];
      c.fillStyle=color;c.fillRect(d,d,width-2*d,448-2*d);
    }
    function star(a:number,v:number,r:number,color:string) {
      c.fillStyle=color;c.beginPath();
      for(let i=0;i<16;i++) {
        const d=i%2 ? .49*r:r;
        c.lineTo(a+Math.sin(i*Math.PI/8)*d,v+Math.cos(i*Math.PI/8)*d);
      }
      c.closePath();c.fill();
    }
    for(let j=0;j<count;j++) {
      const a=159+j*234;
      for(const d of [-1,1]) {
        for(let i=0;i<9;i++) star(a+(i-4)*26,224+d*196,6,cream);
        for(const k of [-1,1]) {
          star(a+k*75,224+d*121,37,edge);
          star(a+k*75,224+d*121,23,gold);
          star(a+k*75,224+d*121,13,cream);
        }
        star(a,224+d*145,19,cream);
      }
      for(const [i,color] of [gold,cream,edge,field,cream,edge,gold].entries())
        star(a,224,[114,109,101,78,66,55,32][i],color);
    }
    c.fillStyle="#ffeac321";
    for(let i=0;i<448;i+=3)c.fillRect(0,i,width,1);
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(l,w).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map,roughness:1}));
  mesh.position.set(x,y,z);mesh.receiveShadow=true;
  h.room.add(mesh);
  for(const s of [-1,1]) for(let i=0;i<w*22;i++)
    h.inside.box("#d7bc8e",[x+s*(l/2+.033),y-.004,z-w/2+i/22],.075,.007,.028);
}
