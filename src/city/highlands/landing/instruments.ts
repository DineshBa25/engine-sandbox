import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {model} from "../../harbor/model";
import type {House} from "../houseKit";

const steel="#d9dfdf",leather="#462319",ivory="#f7deb4";
const offset=.464;
const face=(max:number,units:string)=>canvasMap(320,320,c=>{
  c.fillStyle="#fbf5d8";c.fillRect(0,0,320,320);
  c.translate(160,160);
  c.fillStyle="#19363f";c.textAlign="center";
  for(let j=0;j<=30;j++) {
    const a=-2.277+j*4.554/30;
    c.save();c.rotate(a);
    c.fillStyle=j>25 ? "#a12d20":"#183841";
    c.fillRect(-2,-149,4,j%5 ? 13:26);
    c.restore();
    if(j%5===0){
      c.font="bold 28px sans-serif";
      c.fillText(String(j*max/30),101*Math.sin(a),9-101*Math.cos(a));
    }
  }
  c.font="italic 34px Georgia,serif";c.fillText("Vesper",0,-34);
  c.font="bold 23px sans-serif";c.fillText(units,0,59);
  c.strokeStyle="#c39258";c.lineWidth=3;c.beginPath();c.arc(0,0,154,0,Math.PI*2);c.stroke();
});
export function instruments(h:House,hull:T.Group,metal:T.Material){
  const gauges=model(),rim=model(),spokes=model(),dial=model();
  const needles:T.Mesh[]=[];
  for(const [i,z] of [-.23,.026,.25,.462,.674,.858].entries()){
    const r=i===0 || i===3 ? .116:.08;
    const map=face(i===0 ? 30:i===3 ? 60:120,i===0 ? "KNOTS":i===3 ? "RPM x100":["","TEMP","FUEL","","OIL","VOLTS"][i]);
    const front=new T.Mesh(new T.CircleGeometry(r,36).rotateY(-Math.PI/2),new T.MeshBasicMaterial({map}));
    front.position.set(.975,.77,z);
    hull.add(front);
    gauges.add(new T.TorusGeometry(r,.009,6,30).rotateY(-Math.PI/2),steel,[.976,.77,z]);
    gauges.add(new T.CylinderGeometry(.012,.012,.031,14).rotateZ(1.571),steel,[.964,.77,z]);
    const needle=new T.Mesh(new T.BoxGeometry(.007,r*.794,.008).translate(0,r*.309,0),
      new T.MeshBasicMaterial({color:"#ba301b"}));
    needle.position.set(.965,.77,z);needle.rotation.x=-2.277;
    hull.add(needle);
    needles.push(needle);
  }
  gauges.add(new T.CylinderGeometry(.053,.073,.404,18).rotateZ(Math.PI/2),steel,[.808,.593,offset]);
  gauges.span(steel,[.521,.532,.893],[.632,.719,.876],.026);
  dial.add(new T.SphereGeometry(.041,14,8),leather,[.632,.719,.876]);
  const wheel=new T.Group();
  wheel.position.set(.59,.593,offset);wheel.rotation.z=-.29;
  hull.add(wheel);
  for(let j=0;j<3;j++){
    const a=1.047+j*2.094;
    spokes.span(steel,[0,0,0],[0,.19*Math.cos(a),.19*Math.sin(a)],.027);
  }
  rim.add(new T.TorusGeometry(.188,.016,9,48).rotateY(-Math.PI/2),leather,[0,0,0]);
  spokes.add(new T.TorusGeometry(.188,.006,7,48).rotateY(-Math.PI/2),steel,[-.013,0,0]);
  spokes.add(new T.CylinderGeometry(.054,.054,.061,24).rotateZ(Math.PI/2),steel,[0,0,0]);
  rim.add(new T.CylinderGeometry(.043,.043,.01,22).rotateZ(Math.PI/2),ivory,[-.033,0,0]);
  rim.faces("#164448",[[-.039,.02,.029],[-.039,.02,-.029],[-.039,-.029,0]]);
  h.movable(wheel,rim,"Vesper / wheel",new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
  h.movable(wheel,spokes,"Vesper / spokes",metal);
  h.movable(hull,gauges,"Vesper / gauge bezels",metal);
  h.movable(hull,dial,"Vesper / throttle");
  return (speed:number,steer:number,active:boolean)=>{
    const tach=active ? 8.41+3.12*speed:0;
    const values=[speed*1.94384/30,active ? .546:0,.791,tach/60,active ? .433:0,.671];
    for(let j=0;j<values.length;j++)needles[j].rotation.x=-2.277+4.554*values[j];
    wheel.rotation.set(steer,0,-.29,"ZXY");
  };
}
