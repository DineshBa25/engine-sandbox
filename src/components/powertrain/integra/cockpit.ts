import * as T from "three";
import { box } from "../bodyGeometry";
import { specBadge } from "./doors";
import { assemble } from "./assembly";
import { line, samples, sides, surface, type Body, type Point } from "./surfaces";

// Reference: dashboard and front compartment, https://www.carmax.com/car/29314575
// Both the GLB and simulator use physical bezels and controls. Only the
// contents of these two display planes are added by the running simulator.
export const integraScreens={
  cluster:[-.384,.872,.411,.253,.102,.236],
  nav:[-.479,.958,0,.188,.095,.236],
} as const;

function vent({detail,m}:Body,z:number,width:number) {
  const cy=.831,h=.021;
  const frame=(dy:number,dz:number):Point=>[-.397,cy+dy,z+dz];
  box(detail,m.satin,[-.418,cy,z],[.031,h*2+.019,width+.013],.015);
  box(detail,m.lining,[-.405,cy,z],[.013,h*2+.009,width+.004],.006);
  // Two clipped diagonal weaves within the perimeter, including at the ends.
  for(const s of sides) for(let i=-width/2-h;i<width/2+h;i+=.018) {
    const a=Math.max(-h,-width/2-i),b=Math.min(h,width/2-i);
    if(b-a<.002) continue;
    const v=frame(s*(a+b)/2,i+(a+b)/2);
    box(detail,m.alloy,v,[.002,.002,(b-a)*Math.SQRT2]).rotation.x=-s*Math.PI/4;
  }
  for(const side of width>.22 ? sides:[0]) {
    box(detail,m.trim,frame(0,side*.089),[.012,.04,.024],.006);
    box(detail,m.satin,[-.382,cy,z+side*.089],[.032,.009,.012],.004);
  }
}

function centreStack(body:Body) {
  const {detail,m}=body;
  box(detail,m.black,[-.645,.79,0],[.442,.229,1.499],.084);
  box(detail,m.seal,[-.703,.889,0],[.394,.045,1.528],.022);
  box(detail,m.seal,[-.864,.882,0],[.207,.073,1.507],.034);
  box(detail,m.trim,[-.432,.834,0],[.041,.096,1.404],.016);
  box(detail,m.satin,[-.412,.85,-.379],[.009,.009,.408],.004);
  box(detail,m.leather,[-.44,.714,-.425],[.052,.167,.42],.025);
  box(detail,m.trim,[-.41,.731,0],[.059,.103,.346],.028);
  box(detail,m.chrome,[-.397,.69,0],[.031,.004,.274]);
  vent(body,0,.362);
  for(const s of sides) vent(body,s*.628,.133);
  box(detail,m.trim,[-.386,.831,0],[.023,.043,.048],.01);
  const hazard:Point[]=[[-.374,.844,0],[-.374,.822,.012],[-.374,.822,-.012],[-.374,.844,0]];
  for(let i=0;i<3;i++) line(detail,m.stitch,[hazard[i],hazard[i+1]],.00185);
  // Knurled climate dials and dual controls on the sloped infotainment bezel.
  function dial(x:number,y:number,z:number,r:number) {
    for(const [radius,d,mat] of [[1,0,m.satin],[.89,.003,m.reflector],[.79,.005,m.trim]] as const) {
      const knob=new T.Mesh(new T.CylinderGeometry(radius*r,radius*r,.012,24),mat);
      knob.rotation.z=Math.PI/2;
      knob.position.set(x+d,y,z);
      detail.add(knob);
    }
    box(detail,m.reflector,[x+.0114,y+.54*r,z],[.001,.26*r,.18*r]);
  }
  for(const z of [-.096,0,.096]) dial(-.373,.741,z,.023);
  for(const s of sides) {
    for(const z of [.05,.14]) {
      box(detail,m.black,[-.379,.741,s*z],[.014,.026,.039],.006);
      box(detail,m.reflector,[-.371,.744,s*z],[.002,.003,.017]);
    }
    line(detail,m.reflector,[[-.4,.79,.191*s],[-.387,.712,.166*s],[-.38,.651,.143*s],
      [-.334,.524,.136*s],[-.118,.542,.121*s]],.005);
    dial(-.472,.944,.114*s,.012);
  }
  box(detail,m.trim,[-.511,.958,0],[.048,.141,.27],.016).rotation.z=.236;
  box(detail,m.tint,[-.486,.958,0],[.006,.104,.193],.003).rotation.z=.236;
  for(let k=-3;k<=3;k++) box(detail,m.satin,[-.471,.901,.027*k],[.006,.004,.015]);
  box(detail,m.trim,[-.443,.878,.411],[.086,.156,.334],.031).rotation.z=.236;
  box(detail,m.seal,[-.46,.955,.411],[.124,.024,.341],.012);
  box(detail,m.black,[-.361,.803,.411],[.151,.066,.098],.029).rotation.z=.291;
  for(const s of sides) {
    line(detail,m.seal,[[-.358,.799,.411],[-.36,.838,.411+s*.158]],.007);
    box(detail,m.trim,[-.36,.84,.411+s*.161],[.026,.025,.055],.012);
    box(detail,m.satin,[-.36,.84,.411+s*.179],[.0264,.0254,.003]);
  }
}

function consoleBox({detail,m}:Body) {
  box(detail,m.black,[-.093,.522,0],[.901,.262,.243],.066);
  box(detail,m.satin,[-.142,.645,0],[.49,.033,.218],.016);
  box(detail,m.trim,[-.145,.659,0],[.47,.014,.201],.007);
  box(detail,m.alloy,[-.193,.668,-.015],[.169,.009,.103],.004);
  box(detail,m.leather,[-.189,.681,-.019],[.15,.025,.086],.012);
  const lever=new T.Group();
  lever.name="Gear lever";
  lever.position.set(-.194,.68,-.019);
  detail.add(lever);
  box(lever,m.leather,[0,.04,0],[.075,.1,.055],.026).rotation.z=-.278;
  box(lever,m.leather,[-.011,.091,0],[.06,.048,.054],.022).rotation.z=-.278;
  assemble(lever);
  const clutch=box(detail,m.satin,[-.511,.459,.583],[.028,.098,.074],.011);
  clutch.name="Clutch pedal";
  clutch.rotation.z=.29;
  clutch.visible=false;
  for(let i=0;i<4;i++) {
    box(detail,m.alloy,[-.262+i*.042,.673,.069],[.035,.016,.041],.007);
    box(detail,i===0 ? m.stitch:m.reflector,[-.256+i*.042,.682,.069],[.004,.002,.017]);
  }
  for(const x of [-.041,.057]) {
    const well=new T.Mesh(new T.CylinderGeometry(.046,.044,.016,24),m.lining);
    well.position.set(x,.666,0);
    const lip=new T.Mesh(new T.TorusGeometry(.046,.003,6,32),m.satin);
    lip.rotation.x=Math.PI/2;
    lip.position.set(x,.674,0);
    detail.add(lip,well);
  }
  box(detail,m.leather,[.23,.67,0],[.25,.087,.206],.038);
  for(const s of sides) {
    line(detail,m.stitch,[[.138,.711,.076*s],[.318,.711,.076*s]],.0011);
    const z=s>0 ? .47:.322;
    box(detail,m.satin,[-.511,.459,z],[.028,.098,.074],.011).rotation.z=.29;
    for(let k=-2;k<=2;k++) box(detail,m.rubber,[-.494,.459,z+.012*k],[.004,.079,.006]).rotation.z=.29;
  }
  for(let k=0;k<14;k++) box(detail,m.seal,[-.301,.361,.194+.031*k],[.436,.009,.007]);
}

function steering(body:Body) {
  const {detail,m}=body;
  const column=new T.Group(),wheel=new T.Group();
  column.position.set(-.28,.812,.41);
  column.rotation.set(0,Math.PI/2,.29,"ZYX");
  detail.add(column);
  wheel.name="SteeringWheel";
  column.add(wheel);
  wheel.add(new T.Mesh(new T.TorusGeometry(.169,.018,12,64),m.leather));
  wheel.add(new T.Mesh(new T.TorusGeometry(.152,.0016,6,60),m.stitch));
  box(wheel,m.trim,[0,0,0],[.336,.052,.034],.016);
  box(wheel,m.leather,[0,0,.011],[.152,.127,.073],.035);
  box(wheel,m.trim,[0,.01,.047],[.052,.043,.006],.003);
  const curve=(a:number)=>Math.sign(a)*Math.abs(a)**.76;
  line(wheel,m.chrome,samples(0,Math.PI*2,36,t=>[.026*curve(Math.cos(t)),.01+.022*curve(Math.sin(t)),.05]),.0019);
  for(const s of sides) {
    surface(wheel,m.reflector,[
      [[.016*s,-.008,.051],[.011*s,-.008,.051]],
      [[.009*s,.011,.051],[0,.011,.051]],
      [[.003*s,.03,.051],[.001*s,.03,.051]],
    ]);
    box(wheel,m.satin,[.046*s,-.102,.002],[.019,.119,.025],.009).rotation.z=.345*s;
    box(wheel,m.leather,[s*.147,.071,.001],[.036,.044,.042],.016).rotation.z=s*.51;
    box(wheel,m.black,[s*.127,.036,-.031],[.03,.091,.013],.006);
    box(wheel,m.alloy,[s*.112,0,.016],[.069,.052,.014],.007);
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
      const x=s*(.111+.019*i);
      box(wheel,m.trim,[x,.015*j,.024],[.017,.013,.005]);
      box(wheel,i||j ? m.reflector:m.satin,[x,.015*j,.027],[.008,i||j ? .0017:.011,.002]);
    }
  }
  box(wheel,m.satin,[0,-.151,.004],[.071,.019,.025],.009);
  specBadge({...body,detail:wheel},(x,y,d)=>[x*.35,-.149+y*.35,.017+d*.35]);
  return wheel;
}

export function cockpit(body:Body) {
  centreStack(body);
  consoleBox(body);
  return steering(body);
}
