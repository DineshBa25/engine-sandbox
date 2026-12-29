import * as T from "three";
import {model} from "../../city/harbor/model";
import {loft,mesh} from "../geometry";
import {axis,type V} from "../jet/shape";
import {edge,fascia,ivory,round,rubber,trim} from "./panel";
import type {Circuit} from "./circuit";

type Batch=ReturnType<typeof model>;
const grip="#252d38";
function station(scene:T.Scene,paint:T.Material,b:Batch,side:number){
  const x=side*.994;
  round(b,trim,[x,-.393,-.302],[.299,.028,.445],.012);
  round(b,fascia,[x,-.376,-.405],[.276,.012,.207],.005);
  for(const dx of [-.122,.122])for(const dz of [-.082,.082])
    b.addOwned(new T.CylinderGeometry(.005,.005,.003,8),edge,[x+dx,-.369,-.405+dz]);
  // Circular mounting plate and folded gaiter under the grip. The
  // ball fills the collar at full diagonal stick travel.
  const socket=side*.967;
  b.addOwned(axis([[0,.069],[.009,.068],[.012,.055],[.012,.043],[.024,.042],
    [.028,.036],[.031,.042],[.036,.035],[.04,.039],[.045,.03],[.046,.023]],24)
    .rotateZ(Math.PI/2),rubber,[socket,-.38,-.171]);
  b.addOwned(new T.TorusGeometry(.056,.002,5,24).rotateX(Math.PI/2),edge,[socket,-.367,-.171]);
  b.addOwned(new T.SphereGeometry(.025,16,10),trim,[socket,-.336,-.171]);
  const stick=model();
  // Palm swell, finger recesses and a wider thumb shelf. Mirror the
  // ergonomics for the opposite hand, but keep the two sticks uncoupled.
  const rows=[
    [-.008,.016,.016,0,0],[.023,.018,.022,0,-.004],[.032,.029,.034,0,-.005],
    [.041,.028,.032,0,-.006],[.048,.018,.025,0,-.007],[.069,.017,.023,0,-.009],
    [.105,.02,.025,.003,-.016],[.127,.021,.024,.005,-.021],[.133,.03,.03,.012,-.021],
    [.149,.035,.03,.016,-.02],[.17,.033,.028,.015,-.024],[.179,.026,.023,.013,-.027],
    [.181,.001,.001,.013,-.027],
  ];
  stick.addOwned(loft(rows.map(([y,w,d,dx,z])=>Array.from({length:19},(_,i):V=>
    [w*Math.cos(i*Math.PI/9)-side*dx,y,z+d*Math.sin(i*Math.PI/9)]))),grip,[0,0,0]);
  for(let i=0;i<3;i++)round(stick,rubber,[-side*.002,.063+i*.019,-.031-i*.003],[.029,.009,.012],.004);
  round(stick,trim,[0,.118,-.046],[.025,.03,.017],.007);
  const button:V=[-side*.028,.156,-.001];
  stick.addOwned(new T.CylinderGeometry(.014,.015,.008,18).rotateX(Math.PI/2),edge,button);
  stick.addOwned(new T.CylinderGeometry(.011,.011,.008,18).rotateX(Math.PI/2),"#ef392c",[button[0],button[1],.005]);
  const handle=mesh(scene,stick.finish(),paint,[socket,-.336,-.171]);
  handle.name=side<0 ? "Captain sidestick":"First officer sidestick";

  // Steering tiller and pedal disconnect. Only steering turns this
  // handle. The rudder check leaves the wheels on the taxi centreline.
  b.addOwned(axis([[0,.077],[.01,.071],[.014,.048],[.025,.044],[.025,.031],[.044,.031]],24)
    .rotateZ(Math.PI/2),rubber,[x,-.371,-.405]);
  const lever=model();
  round(lever,trim,[0,.007,0],[.174,.032,.045],.012);
  for(const k of [-1,1]){
    round(lever,grip,[k*.086,.015,.014],[.039,.041,.083],.016);
    lever.box(edge,[k*.086,.036,.009],.017,.003,.007);
  }
  lever.addOwned(new T.CylinderGeometry(.027,.033,.025,24),grip,[0,.019,0]);
  lever.addOwned(new T.CylinderGeometry(.018,.018,.007,20),ivory,[0,.033,0]);
  const tiller=mesh(scene,lever.finish(),paint,[x,-.327,-.405]);
  return {handle,tiller};
}

function pedals(scene:T.Scene,paint:T.Material,b:Batch,side:number){
  const shoes=model(),carriage=model();
  // Linked left or right pedals share a slide. Keep the rails fixed
  // beneath each shoe and rotate only the toe plates for braking.
  for(const seat of [-1,1]){
    const x=seat*.523+side*.105;
    b.box(trim,[x,-1.245,-.65],.09,.047,.41);
    b.box(fascia,[x,-1.219,-.65],.035,.013,.37);
    carriage.box(trim,[x,-.101,-.022],.055,.017,.113);
    for(const dx of [-.051,.051])carriage.span(trim,[x+dx*.44,-.097,-.049],[x+dx,0,-.012],.019);
    round(shoes,edge,[x,.052,0],[.119,.166,.026],.009);
    round(shoes,rubber,[x,.053,.016],[.108,.142,.012],.005);
    for(let j=0;j<7;j++)shoes.box(fascia,[x,-.003+j*.019,.024],.096,.006,.006);
    shoes.addOwned(new T.CylinderGeometry(.014,.014,.134,12).rotateZ(Math.PI/2),trim,[x,0,0]);
  }
  const slide=mesh(scene,carriage.finish(),paint);
  const shoe=mesh(slide,shoes.finish(),paint);
  return (yaw:number,brake:number)=>{
    slide.position.set(0,-1.109,-.625-.071*side*yaw);
    shoe.rotation.x=-.11-.24*brake;
  };
}

export function inceptors(scene:T.Scene,paint:T.Material,b:Batch){
  const captain=station(scene,paint,b,-1),officer=station(scene,paint,b,1);
  const left=pedals(scene,paint,b,-1),right=pedals(scene,paint,b,1);
  return (s:Circuit)=>{
    const input=s.manual?.inputs??s.check;
    captain.handle.rotation.set(.28*input.pitch,0,-.32*input.roll);
    captain.tiller.rotation.y=officer.tiller.rotation.y=1.21*s.steering;
    const yaw=s.manual || s.check.axis ? input.yaw:s.controls.yaw;
    const brake=s.manual?.inputs.brakes??0;
    left(yaw,brake);right(yaw,brake);
  };
}
