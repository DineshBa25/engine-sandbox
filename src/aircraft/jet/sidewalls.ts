import * as T from "three";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {deckPoint} from "./body";
import {flightDeckWindows} from "./livery";
import {steeringAngle} from "./noseGear";
import {towing} from "./pushback";
import {maxSteer} from "./taxi";
import {finish,paint,place,silver,steel,type V} from "./shape";
import type {Jet} from "./flight";

type Builder=ReturnType<typeof model>;
const rim="#151c23",rubber="#222932",panel="#566372",edge="#354354",liner="#808c98";

// Use the lower edges of windows 2 and 3 as the upper boundary of the
// lining. The two consoles taper into the instrument panel and reach the
// flight deck floor. Keeping the trim below the sill preserves the side view.
function ledge(b:Builder,side:number){
  const [,sliding,aft]=flightDeckWindows;
  const sill=[sliding[6],sliding[5],sliding[4],sliding[3],aft[3],aft[2]];
  const width=[1.087,1.137,1.137,1.137,1.172,1.31];
  const sections=sill.map(([x,u],i)=>{
    const outer=deckPoint(x,u+.017,side,.039);
    const z=width[i]*side;
    const row:V[]=[outer,[x,outer[1]-.045,outer[2]-.048*side],
      [x,3.697,outer[2]-.088*side],[x,3.697,z+.018*side],
      [x,3.679,z],[x,3.38,z],[x,3.303,z+.057*side],[x,2.959,z+.057*side]];
    return row;
  });
  const colors=[rim,liner,panel,edge,edge,panel,rubber];
  for(let i=1;i<sections.length;i++){
    const p=sections[i-1],q=sections[i];
    for(let k=0;k<colors.length;k++){
      const [a,c]=side===1 ? [p,q]:[q,p];
      b.faces(colors[k],[a[k],c[k],a[k+1],a[k+1],c[k],c[k+1]]);
    }
    b.span(steel,p[1],q[1],.013);
  }
  // Inner latch, trigger and running track of the sliding window.
  const start=deckPoint(-15.81,2.014,side,.076);
  const grip:V=[-15.77,3.839,1.253*side];
  b.span(edge,start,grip,.047);
  b.span(steel,grip,[-15.713,3.937,1.273*side],.026);
  b.span(rim,[-15.716,3.934,1.273*side],[-15.596,3.93,1.333*side],.038);
  b.span(silver,[-15.699,3.91,1.27*side],[-15.626,3.908,1.31*side],.009);

  // Slotted warm air duct, recessed chart tray and an aft cup recess.
  b.box(rim,[-15.237,3.699,1.378*side],.525,.006,.046);
  for(let i=0;i<14;i++)b.box(panel,[-15.476+i*.037,3.704,1.378*side],.009,.007,.048);
  b.box(edge,[-14.982,3.699,1.237*side],.383,.008,.129);
  b.box(rim,[-14.982,3.705,1.237*side],.354,.005,.099);
  b.box(rubber,[-14.982,3.708,1.237*side],.333,.004,.079);
  b.addOwned(new T.CylinderGeometry(.05,.05,.008,20),rim,[-14.674,3.7,1.299*side]);
  b.addOwned(new T.TorusGeometry(.053,.005,5,20).rotateX(Math.PI/2),steel,[-14.674,3.706,1.299*side]);

  // Sidewall map and chart light rotaries and the mask stowage door.
  const front=1.137*side;
  b.box(panel,[-15.169,3.557,front-.009*side],.109,.234,.022);
  for(const j of [-1,1]){
    const y=3.557+j*.052;
    b.addOwned(new T.CylinderGeometry(.032,.032,.008,16).rotateX(Math.PI/2),rim,[-15.169,y,1.113*side]);
    b.addOwned(new T.CylinderGeometry(.021,.021,.031,12).rotateX(Math.PI/2),steel,[-15.169,y,1.096*side]);
    b.box(paint,[-15.169,y+.009,1.079*side],.004,.018,.003);
    for(const d of [-1,1])b.box(silver,[-15.169+d*.044,3.557+j*.105,1.115*side],.007,.007,.006);
  }
  soft(b,rim,[-14.926,3.54,1.126*side],.304,.247,.036,.013);
  for(const d of [-1,1])b.box(panel,[-14.926+d*.07,3.54,1.107*side],.135,.225,.016);
  b.box(rubber,[-14.926,3.537,1.095*side],.109,.155,.019);
  b.box("#cc4735",[-14.926,3.537,1.079*side],.068,.099,.024);
  b.box(paint,[-14.926,3.611,1.083*side],.068,.008,.006);
  b.box(steel,[-14.838,3.46,1.091*side],.053,.018,.017);
}

export function sidewalls(root:T.Group,b:Builder,mat:T.Material){
  for(const side of [-1,1])ledge(b,side);
  // Captain's steering wheel. The index and hoop share one moving mesh.
  // Follow the existing nose fork rather than commanding a separate axis.
  const x=-15.408,y=3.545;
  soft(b,panel,[x,y,1.118],.339,.306,.048,.014);
  b.addOwned(new T.CylinderGeometry(.111,.111,.017,32).rotateX(Math.PI/2),edge,[x,y,1.088]);
  b.addOwned(new T.CylinderGeometry(.068,.068,.066,24).rotateX(Math.PI/2),rim,[x,y,1.056]);
  for(let i=-4;i<=4;i++){
    const a=i*maxSteer/4;
    const at=(r:number):V=>[x-r*Math.sin(a),y+r*Math.cos(a),1.09];
    b.span(i===0 ? "#ffc065":paint,at(i%4===0 ? .113:.123),at(.138),.006);
  }
  const tiller=place(root,[x,y,1.002],"Nose wheel steering tiller");
  const wheel=model();
  wheel.addOwned(new T.CylinderGeometry(.041,.041,.059,24).rotateX(Math.PI/2),rubber,[0,0,0]);
  wheel.addOwned(new T.CylinderGeometry(.026,.026,.005,20).rotateX(Math.PI/2),steel,[0,0,-.03]);
  wheel.addOwned(new T.TorusGeometry(.105,.016,8,26,Math.PI*1.18).rotateZ(.91*Math.PI),rim,[0,0,0]);
  wheel.span(rubber,[-.105,0,0],[.105,0,0],.028);
  wheel.span(rubber,[0,-.104,0],[0,0,0],.024);
  // Read the pointer against the fixed scale, close to the panel so it
  // still aligns when viewed obliquely from the captain's seat.
  wheel.span(steel,[0,.066,.065],[0,.099,.065],.013);
  wheel.box("#ffbe55",[0,.102,.058],.011,.027,.006);
  finish(tiller,wheel.finish(),mat);
  return (s:Jet)=>{
    tiller.rotation.z=towing(s) ? 0:steeringAngle(s);
  };
}
