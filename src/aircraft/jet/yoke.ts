import * as T from "three";
import {model} from "../../city/harbor/model";
import {soft,turn} from "../../city/highlands/interiors/decor";
import {loft} from "../geometry";
import {axis,finish,place,ringX,silver,steel,type V} from "./shape";
import {columnAngle,columnX,floorY,hubHeight,hubReach,pressed,stationZ,wheelLimit,wheelSide,
  type WheelAction,type WheelDetail} from "./controlWheel";
import {wheelPrint,wheelTexture} from "./wheelPrint";
import type {Jet} from "./flight";
import type {Pilot} from "./ranges";

type Builder=ReturnType<typeof model>;
const black="#14181e",rubber="#222932",collar="#37424e",well="#080b10";

function pivot(b:Builder){
  turn(b,collar,[0,0,0],[[.047,.005],[.044,.012],[.042,.405],[.039,.43],[.039,.695]],24);
  for(const y of [.144,.422,.625])turn(b,black,[0,y,0],[[.04,0],[.045,.002],[.045,.009],[.04,.011]],24);
  // A harness emerges above the rudder carriages, with a pair of
  // ferrules below the clamp. Keep it out of both moving pedal slots.
  for(const z of [-.016,.016]){
    const curve=new T.CatmullRomCurve3([[.035,.193],[.06,.226],[.062,.312],[.064,.346]].map(([x,y])=>new T.Vector3(x,y,z)));
    b.addOwned(new T.TubeGeometry(curve,8,.007,7),black,[0,0,0]);
    turn(b,steel,[.064,.336,z],[[.008,0],[.012,.004],[.012,.013],[.011,.017]],8);
    turn(b,rubber,[.064,.353,z],[[.013,0],[.014,.038],[.012,.044]],12);
  }
  soft(b,collar,[.051,.4,0],.06,.038,.061,.007);
  const bearing:V=[0,hubHeight,0];
  b.addOwned(axis([[-.047,0],[-.045,.038],[-.035,.048],[.032,.049],[.04,.046],[.081,.046],[.088,.042],[.088,0]],24),collar,bearing);
  b.addOwned(axis([[.085,.04],[.09,.04],[.091,.034],[.11,.032]],24),black,bearing);
  for(const x of [.036,.079])b.addOwned(ringX(.046,.002,24),steel,[x,hubHeight,0]);
  for(let i=-5;i<=5;i++){
    const a=i*.109;
    b.box(i===0 ? silver:steel,[.063,hubHeight+.046*Math.cos(a),.046*Math.sin(a)],i%5 ? .009:.019,.002,.0017);
  }
}

function rim(b:Builder){
  // Y / half-span / half-depth / radius, mm. Sweep one uninterrupted
  // section around each heel and narrow the grip below the thumb rest.
  const profile=[
    [-103,0,14,20],[-103,48,14,19],[-103,87,14,18],[-102,99,14,18],
    [-98,110,14,18],[-91,119,15,18],[-81,125,16,17],[-62,134,18,17],
    [-43,142,19,17],[-26,149,18,16],[-16,152,17,16],[-5,154,17,16],
    [5,154,18,17],[15,152,19,18],[24,149,19,19],[32,145,18,21],
    [40,141,15,19],[46,139,8,15],[48,139,0,0]
  ];
  const path=profile.slice(1).reverse().map(([y,z,l,r])=>[y,-z,l,r]).concat(profile);
  const rows=path.map(([y,z,l,r],i)=>{
    const [y0,z0]=path[Math.max(0,i-1)],[y1,z1]=path[Math.min(i+1,path.length-1)];
    const a=Math.atan2(y1-y0,z1-z0);
    return Array.from({length:19},(_,j):V=>{
      const theta=Math.PI*(2*j/18-1),d=r*Math.sin(theta);
      return [.001*l*Math.cos(theta),.001*(y+d*Math.cos(a)),.001*(z-d*Math.sin(a))];
    });
  });
  b.addOwned(loft(rows,undefined,true),rubber,[0,0,0]);
  b.addOwned(axis([[-.042,.033],[-.036,.044],[-.021,.048],[.019,.048],[.029,.04],[.029,0]],32),black,[0,0,0]);
  b.addOwned(ringX(.046,.0017,26),collar,[-.023,0,0]);
  soft(b,black,[0,-.056,0],.049,.12,.065,.019);
  b.box(silver,[-.033,.045,0],.014,.002,.003);
  for(const side of [-1,1]){
    soft(b,black,[-.002,.014,side*.135],.04,.029,.045,.013);
    b.addOwned(axis([[.016,.009],[.02,.009],[.022,.007],[.022,0]],16),collar,[0,.014,side*.123]);
    b.box(well,[.022,.014,side*.123],.001,.0013,.008);
  }
}

function housings(b:Builder,side:number){
  // The trim pair and disconnect are on the outboard horn. The opposite
  // horn carries the three independent mechanical reminder wheels.
  soft(b,black,[0,.045,side*.141],.054,.058,.063,.012);
  soft(b,collar,[.024,.045,side*.141],.012,.055,.061,.007);
  soft(b,well,[.03,.045,side*.143],.006,.042,.037,.004);
  for(const y of [.023,.067])for(const z of [.116,.166]){
    b.addOwned(axis([[.029,.002],[.031,.002],[.031,0]],8),steel,[0,y,side*z]);
    b.box(well,[.031,y,side*z],.0006,.0006,.0025);
  }
  soft(b,black,[0,.011,side*.107],.033,.024,.048,.011);
  soft(b,black,[.006,.022,side*.091],.015,.026,.022,.003);
  b.addOwned(axis([[.009,.011],[.017,.012],[.018,.01],[.018,0]],18),collar,[0,.011,side*.09]);
  // Trigger and guard on the forward face of the casting.
  soft(b,black,[-.022,.007,side*.152],.019,.052,.023,.008);
  soft(b,steel,[-.03,.003,side*.152],.009,.036,.015,.004,0,0,.12);

  soft(b,black,[0,.042,-side*.142],.047,.05,.06,.012);
  soft(b,collar,[.02,.042,-side*.142],.012,.041,.057,.006);
  soft(b,well,[.025,.042,-side*.142],.005,.034,.05,.004);
  for(let i=-1;i<=1;i++){
    const z=-side*.142+i*.015;
    b.addOwned(new T.CylinderGeometry(.015,.015,.014,20).rotateX(Math.PI/2),black,[.019,.042,z]);
    for(const d of [-1,1])for(let j=-3;j<=3;j++){
      const a=j*.295;
      b.box(collar,[.019+.015*Math.cos(a),.042+.015*Math.sin(a),z+d*.006],.0012,.0011,.0019);
    }
  }
}

function switches(wheel:T.Group,metal:T.Material,side:number){
  const b=model();
  for(const d of [-1,1]){
    soft(b,steel,[0,0,d*.008],.017,.034,.0145,.003);
    for(const end of [-1,1]){
      soft(b,silver,[.009,.013*end,d*.008],.006,.009,.014,.002,0,0,end*.27);
      for(let j=-1;j<=1;j++)b.box(collar,[.012,.013*end+j*.0019,d*.008],.0007,.0007,.011);
    }
    b.box(black,[.0086,0,d*.008],.001,.003,.008);
  }
  const rocker=finish(wheel,b.finish(),metal,"Stabilizer trim switches");
  rocker.position.set(.036,.045,side*.143);
  const cap=model();
  cap.addOwned(axis([[-.009,.007],[.002,.009],[.005,.008],[.006,.005],[.006,0]],20),"#f12b18",[0,0,0]);
  const button=finish(wheel,cap.finish(),metal,"Autopilot disengage");
  button.position.set(.021,.011,side*.09);
  return {rocker,button};
}

function clipboard(b:Builder){
  // Follow the back of the inclined plate, keeping the entire bracket
  // behind the sheet even where the mount meets the lower crossbar.
  soft(b,black,[.029,-.051,0],.041,.122,.046,.007,0,0,.159);
  const end=(top:boolean,d:number,back:number):V=>{
    const y=top ? .062:-.131;
    return [.047-.16*y-back,y,d*(top ? .0475:.0325)];
  };
  for(const back of [0,.006]){
    const a=end(true,1,back),c=end(false,-1,back);
    b.faces(collar,[a,end(false,1,back),c,a,c,end(true,-1,back)]);
  }
  for(const d of [-1,1]){
    const a=end(true,d,0),c=end(false,d,.006);
    b.faces(steel,[a,end(false,d,0),c,a,c,end(true,d,.006)]);
    b.span(steel,a,end(false,d,0),.002);
  }
  for(const top of [true,false])b.span(collar,end(top,1,.003),end(top,-1,.003),.006);
  soft(b,black,[.042,.053,0],.012,.017,.072,.005,0,0,.16);
  b.addOwned(new T.CylinderGeometry(.0035,.0035,.064,14).rotateX(Math.PI/2),silver,[.05,.056,0]);
  for(const d of [-1,1]){
    soft(b,steel,[.048,.054,d*.029],.011,.012,.009,.003);
    b.span(silver,[.051,.055,d*.024],[.045,.042,d*.02],.0025);
  }
  b.span(silver,[.045,.042,-.02],[.045,.042,.02],.0025);
}

function station(root:T.Group,b:Builder,metal:T.Material,paper:T.Material,seat:Pilot){
  const side=wheelSide(seat),z=stationZ*side;
  // The floor gland stays fixed as the column pivots through it.
  const boot:[number,number][]=[[.055,0],[.055,.009]];
  for(let i=0;i<5;i++)boot.push([.052,.01+i*.013],[.054,.016+i*.013],[.048,.022+i*.013]);
  turn(b,black,[columnX,floorY,z],boot,20);
  const column=place(root,[columnX,floorY,z],"Control column");
  const shaft=model();
  pivot(shaft);
  finish(column,shaft.finish(),metal,"Column and wheel bearing");
  const wheel=place(column,[hubReach,hubHeight,0],"Yoke");
  const handle=model();
  rim(handle);
  housings(handle,side);
  clipboard(handle);
  const body=finish(wheel,handle.finish(),metal,"Control wheel");
  const {rocker,button}=switches(wheel,metal,side);
  const card=wheelPrint(wheel,side,paper);
  const targets=[body,card.face,rocker,button];
  function pick(ray:T.Raycaster,detail?:WheelDetail):WheelDetail|WheelAction|undefined{
    const hit=ray.intersectObjects(targets,false)[0];
    if(!hit)return;
    const {y,z}=wheel.worldToLocal(hit.point);
    const out=z*side;
    if(!detail)return out>.074 ? "switches":out<-.08 ? "memory":"checklist";
    if(detail==="switches"){
      if(out>.071 && out<.109 && Math.abs(y-.011)<.016)return "disconnect";
      if(out>.112 && out<.174 && y>.021 && y<.073)return y>.045 ? "down":"up";
    }
    if(detail==="memory" && Math.abs(y-.042)<.019 && Math.abs(out+.142)<.023){
      const dz=z+.142*side;
      return dz>.0075 ? 0:dz<-.0075 ? 2:1;
    }
  }
  function update(s:Jet){
    column.rotation.z=columnAngle(s.elevator);
    wheel.rotation.x=-s.aileron*wheelLimit;
    const w=s.wheels[seat];
    rocker.rotation.z=-w.direction*.36*pressed(s.elapsed-w.trimAt);
    button.position.x=.021-.003*pressed(s.elapsed-w.disconnectAt);
    card.update(w.digits);
  }
  return {wheel,pick,update};
}

export function controls(root:T.Group,b:Builder,metal:T.Material,paper=wheelTexture()){
  const pair=([0,1] as const).map(seat=>station(root,b,metal,paper,seat));
  return {pair,update(s:Jet,night:number){
    const lamp=s.dimmers.background/100;
    paper.color.setRGB(1-night*(.88-.87*lamp),1-night*(.85-.62*lamp),1-night*(.79-.31*lamp));
    for(const seat of pair)seat.update(s);
  }};
}
