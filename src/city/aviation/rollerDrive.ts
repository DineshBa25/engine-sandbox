import * as T from "three";
import {model} from "../harbor/model";
import type {Batch} from "./bayPavement";

const iron="#344446",paint="#276450",steel="#c1c2ae",yellow="#f3b33d";
const radius=.057,count=82,pitch=.12;

// A shared sleeve with a wear stripe and a keyed shaft facing the aisle.
// Mount once. The drive moves the sleeves in the room shader without
// rebuilding the instance buffer or turning the fruit shadows with them.
export function rollers(material:T.Material,z:number){
  const b=model();
  b.addOwned(new T.CylinderGeometry(radius,radius,1.081,14,1,true).rotateX(Math.PI/2),steel,[0,0,0]);
  b.box("#76877b",[0,radius-.003,0],.019,.008,1.076);
  b.addOwned(new T.CylinderGeometry(.033,.033,.136,10).rotateX(Math.PI/2),iron,[0,0,-.594]);
  b.addOwned(new T.CylinderGeometry(.022,.022,.018,6).rotateX(Math.PI/2),steel,[0,0,-.666]);
  b.box("#514d40",[0,.006,-.676],.009,.024,.006);
  const bed=new T.InstancedMesh(b.finish(),material,count);
  bed.name="Orchard Farm / driven rollers";
  const m=new T.Matrix4();
  for(let i=0;i<count;i++){
    m.makeRotationZ(i*2.4);
    m.setPosition((i-(count-1)/2)*pitch,.972,z);
    bed.setMatrixAt(i,m);
  }
  return bed;
}

// One fruit revolution per four diameters of travel. At the nip the
// top of each roller matches the bottom of the turning fruit.
export const appleSpin=Math.PI/(4*.061);
export const rollerSpin=-(1+appleSpin*.061)/radius;
export const buttonHeight=1.371;

export function driveCabinet(b:Batch,z:number){
  // Flanged reduction housing, cooling fins and motor on a cross bearer.
  b.box(iron,[1.74,.41,z],1.13,.086,1.03);
  for(const d of [-1,1]){
    b.span(iron,[1.23,.406,z+.446*d],[1.23,.899,z+.446*d],.067);
    b.span(iron,[1.23,.43,z+.446*d],[.65,.889,z+.446*d],.052);
  }
  const axis=z-.216;
  b.box(paint,[1.442,.61,axis],.342,.323,.382);
  b.addOwned(new T.CylinderGeometry(.129,.129,.558,16).rotateZ(Math.PI/2),paint,[1.89,.601,axis]);
  for(let i=0;i<9;i++)
    b.addOwned(new T.CylinderGeometry(.15,.15,.018,14).rotateZ(Math.PI/2),paint,[1.663+i*.049,.601,axis]);
  b.addOwned(new T.CylinderGeometry(.146,.146,.094,14).rotateZ(Math.PI/2),iron,[2.14,.601,axis]);
  b.box(yellow,[1.38,.771,z-.477],.223,.434,.128);
  b.addOwned(new T.CylinderGeometry(.112,.112,.13,14).rotateX(Math.PI/2),yellow,[1.38,.561,z-.477]);
  for(const x of [1.16,1.91])b.box(iron,[x,.799,z-.617],.045,.247,.043);
  b.box(iron,[1.535,.69,z-.617],.784,.047,.044);
  b.box(iron,[1.91,.69,z-.51],.163,.1,.221);

  // Clamp the pedestal to the aisle-side rail. The controls and run
  // lamp should both be above the bottom of a standing visitor's view.
  const y=buttonHeight;
  b.box(iron,[1.16,1.04,z-.699],.123,.344,.15);
  b.box(yellow,[1.16,.968,z-.779],.196,.16,.037);
  b.box(iron,[1.16,y,z-.73],.53,.409,.215);
  b.box("#e6e2c8",[1.16,y,z-.83],.493,.365,.045);
  for(const d of [-1,1]){
    const x=1.16+.119*d;
    for(const h of [-.147,.147])b.box(iron,[1.16+d*.208,y+h,z-.854],.023,.023,.009);
    b.addOwned(new T.CylinderGeometry(.098,.098,.023,18).rotateX(Math.PI/2),
      d>0 ? yellow:iron,[x,y,z-.86]);
    b.addOwned(new T.CylinderGeometry(.063,.063,.055,16).rotateX(Math.PI/2),iron,[x,y,z-.896]);
    if(d>0){
      b.addOwned(new T.CylinderGeometry(.079,.079,.057,20).rotateX(Math.PI/2),"#cd3824",[x,y,z-.93]);
      b.box("#fff4d7",[x,y,z-.96],.061,.061,.005);
    }else{
      b.addOwned(new T.CylinderGeometry(.06,.06,.037,16).rotateX(Math.PI/2),"#21a058",[x,y,z-.915]);
      b.faces("#fff4d7",[[x+.017,y+.034,z-.935],[x+.017,y-.034,z-.935],[x-.032,y,z-.935]]);
    }
  }
  b.box(iron,[1.16,y+.137,z-.855],.229,.052,.021);
  const pilot=new T.Mesh(new T.BoxGeometry(.19,.029,.013),new T.MeshBasicMaterial({color:"#89ff85"}));
  pilot.name="Orchard Farm / run lamp";
  pilot.position.set(1.16,y+.137,z-.87);
  pilot.visible=false;
  return pilot;
}
