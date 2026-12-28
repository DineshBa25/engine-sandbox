import * as T from "three";
import type {Passenger} from "../../aircraft/jet/arrivals";
import {model} from "../harbor/model";
import type {Batch} from "./bayPavement";
import {luminous} from "./boardingBridge";

const black="#202726",brass="#c88843",chrome="#abbbc1",cream="#f9f2df",bean="#552916",green="#0a5146";
const pi=Math.PI;
type V=[number,number,number];
function cap(b:Batch,at:V,r:number,h:number,paint:string){
  b.addOwned(new T.CylinderGeometry(r,r,h,16).rotateZ(pi/2),paint,at);
}

function grinder(b:Batch,z:number){
  const x=-.68;
  b.box(black,[x,.923,z],.43,.066,.217);
  b.addOwned(new T.CylinderGeometry(.092,.104,.318,14),green,[x+.06,1.111,z]);
  b.box(chrome,[x-.059,1.205,z],.184,.067,.112);
  b.box(black,[x-.144,1.15,z],.047,.072,.054);
  for(let i=0;i<3;i++)b.addOwned(new T.CylinderGeometry(.117,.117,.023,18),i===1 ? brass:black,[x+.06,1.282+i*.022,z]);
  b.addOwned(new T.CylinderGeometry(.106,.052,.146,16),bean,[x+.06,1.411,z]);
  b.addOwned(new T.CylinderGeometry(.11,.11,.026,16),black,[x+.06,1.492,z]);
}

// Two-group commercial machine, 711 × 584 × 521 mm. The left group
// pours into the cup. Everything except the liquid and cup stays batched.
export function espresso(root:T.Group,b:Batch,light:Batch){
  grinder(b,-.584);
  for(const s of [-1,1]){
    for(const x of [-.92,-.56])b.box(black,[x,.911,s*.296],.059,.042,.061);
    b.box(green,[-.675,1.139,s*.34],.47,.441,.031);
    b.box(brass,[-.91,1.143,s*.34],.016,.411,.033);
  }
  b.box(black,[-.63,1.159,0],.404,.445,.651);
  b.box(chrome,[-.829,1.12,0],.015,.282,.65);
  b.box(chrome,[-.72,.953,0],.584,.056,.711);
  for(let i=0;i<37;i++)b.box(black,[-.924,.982,.017*(i-18)],.145,.003,.009);
  b.box(green,[-.723,1.317,0],.565,.139,.69);
  b.box(brass,[-1.007,1.258,0],.008,.017,.687);
  b.box(chrome,[-.722,1.396,0],.559,.028,.707);
  for(const s of [-1,1]){
    const z=.127*s;
    b.box(black,[-1.01,1.32,z],.016,.062,.176);
    for(let j=-2;j<=2;j++){
      cap(b,[-1.023,1.319,z+.033*j],.012,.011,chrome);
      light.box(j===0 ? "#64ffba":"#ffce88",[-1.021,1.341,z+.033*j],.006,.004,.015);
    }
    cap(b,[-1.015,1.32,s*.275],.046,.02,brass);
    cap(b,[-1.041,1.32,s*.275],.038,.051,black);
    cap(b,[-1.069,1.32,s*.275],.01,.008,chrome);
    for(let k=0;k<3;k++){
      const y=1.229-k*.031;
      b.addOwned(new T.CylinderGeometry(.054,k===2 ? .038:.055,.032,18),k===1 ? black:chrome,[-.94,y,z]);
    }
    b.addOwned(new T.CylinderGeometry(.016,.009,.041,10),brass,[-.94,1.134,z]);
    b.span(black,[-.97,1.18,z],[-1.122,1.151,z+s*.06],.031);
    b.span(brass,[-.975,1.18,z],[-1.016,1.173,z+s*.018],.034);
    b.span(chrome,[-.895,1.26,s*.274],[-1.005,1.15,s*.309],.014);
    b.span(chrome,[-1.005,1.15,s*.309],[-1.005,1.049,s*.309],.013);
    for(let j=-1;j<=1;j++){
      const a=.135*j;
      b.addOwned(new T.CylinderGeometry(.035,.044,.069,12),cream,[-.722+s*.087,1.445,a]);
      b.addOwned(new T.TorusGeometry(.019,.004,6,10).rotateY(pi/2),cream,[-.722+s*.087,1.448,a+.043]);
    }
  }
  cap(b,[-1.016,1.322,0],.035,.021,brass);
  cap(b,[-1.028,1.322,0],.029,.006,cream);
  b.span(black,[-1.033,1.315,0],[-1.033,1.341,.012],.004);
  // Saucer, ceramic wall, rim, handle and crema are in cup coordinates.
  const vessel=new T.Group(),porcelain=model();
  root.add(vessel);
  porcelain.addOwned(new T.CylinderGeometry(.074,.061,.01,20),cream,[0,.005,0]);
  porcelain.addOwned(new T.CylinderGeometry(.046,.032,.078,24,1,true),cream,[0,.049,0]);
  porcelain.addOwned(new T.TorusGeometry(.044,.0025,5,24).rotateX(pi/2),cream,[0,.088,0]);
  porcelain.addOwned(new T.TorusGeometry(.023,.005,6,14).rotateY(pi/2),cream,[0,.054,.05]);
  porcelain.addOwned(new T.TorusGeometry(.045,.002,4,24).rotateX(pi/2),green,[0,.079,0]);
  porcelain.addOwned(new T.CylinderGeometry(.033,.033,.003,20),cream,[0,.013,0]);
  luminous(vessel,porcelain);
  const crema=new T.Mesh(new T.CylinderGeometry(.043,.031,.066,24),new T.MeshBasicMaterial({color:"#b96e2e"}));
  vessel.add(crema);
  const stream=new T.Mesh(new T.CylinderGeometry(.003,.004,.053,8),new T.MeshBasicMaterial({color:"#713415"}));
  stream.position.set(-.94,1.087,-.127);
  root.add(stream);
  return (p:Passenger)=>{
    vessel.visible=p.coffee!=="carrying";
    if(p.coffee==="served")vessel.position.set(4.664,.903,0);
    else vessel.position.set(-.94,.984,-.127);
    stream.visible=p.coffee==="brewing" && p.brew>.08;
    const level=Math.max(0,(p.brew-.08)/.92);
    crema.visible=level>0;
    crema.position.y=.014+.033*level;
    crema.scale.set(.76+.24*level,level,.76+.24*level);
  };
}
