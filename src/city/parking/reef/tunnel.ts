import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {reef} from "../sites";
import {charcoal,ivory,gold,type Kit} from "../kit";
import {length,stations,rail} from "./plan";

const brass="#ce9e61",ink="#112632",lagoon="#0a4552",aqua="#93fff8";
type Point=[number,number,number];
export function acrylic(root:T.Group) {
  const r=1.923,h=1.026;
  const glass=mergeGeometries([
    new T.CylinderGeometry(r,r,length,48,1,true,0,Math.PI).rotateZ(Math.PI/2).translate(length/2,h,0),
    ...[-1,1].map(s=>new T.PlaneGeometry(length,h).translate(length/2,h/2,s*r)),
    new T.CircleGeometry(r,48,0,Math.PI).rotateY(Math.PI/2).translate(length,h,0),
    new T.PlaneGeometry(r*2,h).rotateY(Math.PI/2).translate(length,h/2,0),
  ]);
  const coat=new SceneShader({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 view,n,local;
      void main(){
        local=position;
        n=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        view=p.xyz;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      varying vec3 view,n,local;
      void main(){
        float rim=pow(1.-abs(dot(normalize(view),normalize(n))),3.);
        float streak=abs(fract(local.x/3.14+.36*local.y-.018*local.z)-.5);
        float sheen=smoothstep(.33,.49,streak);
        gl_FragColor=vec4(.21,.71,.88,.012+rim*(.078+sheen*.25));
        #include <colorspace_fragment>
      }
    `,
  });
  coat.forceSinglePass=true;
  root.add(new T.Mesh(glass,coat));
}

function hoop(k:Kit,x:number,r:number,w:number,luminous=false) {
  const b=luminous ? k.lit:k.b;
  const c=luminous ? aqua:w>.1 ? ink:brass;
  for(const s of [-1,1])b.box(c,[x,.513,r*s],w,1.037,w);
  const at=(i:number):Point=>[x,1.027+r*Math.sin(Math.PI*i/36),r*Math.cos(Math.PI*i/36)];
  for(let i=0;i<36;i++)b.span(c,at(i-.05),at(i+1.05),w);
}

export function reefFront(k:Kit){
  const {b,lit,sign}=k,{entry:x,centre:z,door}=reef;
  b.box(ink,[x,3.658,z],.866,1.54,4.776);
  for(const s of [-1,1]){
    const v=z+s*3.012;
    b.box(ink,[x-.109,2.143,v],.714,4.286,2.102);
    b.box(lagoon,[x-.46,2.195,v],.091,4.15,1.943);
    for(let j=-5;j<6;j++){
      const top=2.07+.337*Math.sin(j*.657);
      b.box(gold,[x-.521,.52+top/2,v+.148*j],.059,top,.043);
    }
    lit.box(aqua,[x-.563,2.061,v+s*.869],.038,3.878,.042);
    sign(x-.583,3.224,v,1.617,.717,-Math.PI/2,s<0 ? "B6":"REEF",s<0 ? "ALDER QUAY":"WALK THROUGH",aqua);
  }
  // Fill the curved spandrel between the first arch and the concrete wall.
  const at=(i:number,end=false):Point=>[x-.33,end ? 3.135:1.027+1.975*Math.sin(i*Math.PI/36),z+door*Math.cos(i*Math.PI/36)];
  for(let i=0;i<36;i++){
    b.faces(ink,[at(i),at(i+1),at(i,true),at(i,true),at(i+1),at(i+1,true)]);
  }
  for(const s of [-1,1])b.box(ink,[x-.255,.591,z+s*1.977],.216,1.202,.185);
  sign(x-.457,3.667,z,4.309,.932,-Math.PI/2,"A L D E R    R E E F","TIDAL OBSERVATORY     /     28 M",aqua);
  for(const s of [-1,1])lit.box(aqua,[x-.453,3.655+s*.511,z],.047,.06,4.244);
}

export function tunnel(k:Kit) {
  const {b,lit,sign}=k;
  b.box(ink,[.267,3.425,0],.111,1.016,5.321);
  for(const s of [-1,1])b.box(ink,[.267,.721,s*2.293],.111,4.564,.62);
  b.box(ink,[length/2,-.173,0],length+.034,.34,3.98);
  for(let i=0;i<41;i++){
    const x=(i+.5)*length/41;
    b.box(i%3===0 ? "#784939":"#8d5c43",[x,0,0],length/41-.012,.044,3.781);
    for(const s of [-1,1]){
      for(const d of [-1,1])b.add(new T.CylinderGeometry(.013,.013,.007,6),gold,[x+d*.078,.023,s*1.203]);
    }
  }
  for(let j=0;j<=4;j++){
    const x=j ? j*length/4:-.289;
    hoop(k,x,1.937,j ? .13:.231);
    for(const s of [-1,1])hoop(k,x+s*.065,1.87,.033);
    hoop(k,x,1.861,.03,true);
    if(j<4)continue;
    b.box(ink,[x,.166,0],.237,.332,3.811);
    lit.box(aqua,[x-.122,.238,0],.02,.033,3.741);
  }
  const mid=length*.5;
  for(const s of [-1,1]){
    const z=rail*s;
    b.box(ink,[mid,.121,1.788*s],length,.228,.334);
    lit.box(aqua,[mid,.163,1.613*s],length,.032,.017);
    b.box(gold,[mid,.027,s*1.266],length,.012,.019);
    b.box(brass,[mid,.383,z],length,.036,.036);
    b.add(new T.CylinderGeometry(.042,.042,length,12).rotateZ(Math.PI/2),"#d4b692",[mid,.898,z]);
    for(let i=0;i<=12;i++) {
      const x=.08+(length-.16)*i/12;
      b.box(ink,[x,.524,z],.049,.784,.058);
      b.box(brass,[x,.818,z],.063,.103,.067);
    }
    for(let j=0;j<4;j++) {
      const x=length/4*(j+.5);
      const names=s>0 ? ["STAGHORN","FAN CORAL","BLUE TANG","EAGLE RAY"]:["PLATE CORAL","BUTTERFLYFISH","KELP","REEF SHARK"];
      sign(x,.687,z-s*.038,1.174,.343,s>0 ? Math.PI:0,"0"+(j+1)+"   "+names[j],"ALDER    /    PACIFIC",aqua);
    }
  }
  for(const [i,station] of stations.entries()){
    const {x,z,label}=station;
    b.box(charcoal,[x,.519,z],.36,.995,.382);
    b.box(brass,[x,.413,z],.381,.077,.4);
    b.box(ink,[x,1.043,z],.471,.433,.747);
    b.box(brass,[x,1.242,z],.493,.039,.764);
    sign(x-.249,1.059,z,.686,.265,-Math.PI/2,label,"PRESS E",aqua);
    b.add(new T.CylinderGeometry(.144,.172,.042,24),gold,[x,1.277,z]);
    lit.add(new T.CylinderGeometry(.101,.121,.034,24),i ? aqua:"#ffbe67",[x,1.309,z]);
  }
  sign(.569,3.497,0,3.344,.471,Math.PI/2,"B6    /    LOBBY LIFT","",ivory);
}
