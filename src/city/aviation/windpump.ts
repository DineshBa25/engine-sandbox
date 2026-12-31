import * as T from "three";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import type {obstacles,Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {Lamp} from "./bayLights";
import {surface} from "./bayPavement";
import {windmill} from "./farmGround";
import {fitLamps,lightMill,millBase} from "./yardLamps";
import type {FarmDetail} from "./farmDetail";

const {x,z,span,hub,radius}=windmill;
const zinc="#a5b7b9",steel="#647879",iron="#344745",enamel="#a53924",cream="#fff3cd";
type V=[number,number,number];

function tower(root:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,lamp:Lamp){
  const m=model();
  const point=(i:number,j:number,y:number):V=>{
    const r=span-(span-.246)*y/9.45;
    return [i*r,y,j*r];
  };
  for(const i of [-1,1])for(const j of [-1,1]){
    const a=i*span,b=j*span;
    m.box("#8c897e",[a,.071,b],.397,.364,.397);
    m.box(iron,[a,.272,b],.33,.047,.33);
    for(const dx of [-.116,.116])for(const dz of [-.116,.116]){
      m.addOwned(new T.CylinderGeometry(.025,.025,.033,6),zinc,[a+dx,.309,b+dz]);
    }
    m.span(steel,point(i,j,.21),point(i,j,9.58),.09);
    for(let k=0;k<5;k++){
      const y=.33+k*1.782,next=y+1.782;
      const u=i===j ? -i:i,v=i===j ? j:-j;
      m.span(steel,point(i,j,next),point(u,v,next),.055);
      m.span(zinc,point(i,j,y),point(u,v,next),.032);
      m.span(zinc,point(i,j,next),point(u,v,y),.032);
      m.box(iron,point(i,j,next),.134,.121,.134);
    }
  }
  // Access ladder and service deck below the gearbox.
  for(const dir of [-1,1])m.span(iron,[span,.38,dir*.236],[.35,9.16,dir*.236],.041);
  for(let i=0;i<28;i++)m.box(zinc,[span-i*.0353,.439+i*.313,0],.042,.039,.539);
  for(const d of [-1,1]){
    m.box(steel,[0,9.067,d*.45],1.43,.085,.086);
    m.span(iron,[.52,8.31,d*.23],[.856,9.073,d*.45],.058);
  }
  for(let i=0;i<8;i++)m.box(i%2 ? "#ad8050":"#bf9157",[.286,9.16,(i-3.5)*.16],1.37,.079,.151);
  m.addOwned(new T.CylinderGeometry(.148,.155,.66,12),iron,[0,9.51,0]);
  // A concrete wellhead and cast iron delivery line.
  m.addOwned(new T.CylinderGeometry(.51,.562,.237,16),"#948e7d",[0,.045,0]);
  for(const [y,r,h] of [[.574,.139,.844],[.21,.211,.054],[.96,.199,.074],[1.048,.083,.148]])
    m.addOwned(new T.CylinderGeometry(r,r,h,14),steel,[0,y,0]);
  m.span(iron,[.048,.78,0],[2.728,.78,0],.096);
  m.span(iron,[2.728,.78,0],[2.728,-.04,0],.099);
  for(const a of [.22,1.36,2.66])m.box(zinc,[a,.78,0],.067,.138,.138);
  m.box(iron,[0,4.04,0],.34,.154,.34);
  for(const j of [-1,1])m.span(steel,[0,4.04,0],point(j,j,3.894),.054);
  m.box(iron,[-span,.972,span],.245,.483,.151);
  m.box("#d6a154",[-span,.946,span+.081],.206,.38,.028);
  for(let i=0;i<5;i++)m.box(iron,[-span,1.02+i*.019,span+.098],i===4 ? .109:.073,.007,.009);
  m.box(steel,[-span,1.686,span],.132,1.222,.119);
  for(const i of [-1,1]){
    m.box(iron,[-span+i*.068,.878,span+.148],.038,.121,.144);
    for(const h of [.787,1.109])
      m.addOwned(new T.CylinderGeometry(.014,.014,.014,6).rotateX(Math.PI/2),zinc,[-span+i*.082,h,span+.1]);
  }
  m.addOwned(new T.CylinderGeometry(.033,.033,.221,10).rotateZ(Math.PI/2),zinc,[-span,.878,span+.18]);
  m.span(iron,[-span,2.053,span],point(-1,1,2.121),.055);
  m.span(steel,[-span,.98,span],[0,9.533,0],.018);
  const finishes=fitLamps(m,solids,lamp);
  const frame=surface(root,m);
  frame.name="Orchard Farm / well tower";
  lightMill(frame,light,finishes);
  return frame;
}

function windwheel(parent:T.Group){
  const m=model(),sails=18,tooth=2*Math.PI/sails;
  const point=(angle:number,r:number,h:number):V=>[r*Math.cos(angle),r*Math.sin(angle),h];
  for(const r of [.77,1.577])
    m.addOwned(new T.TorusGeometry(r,.019,5,54),steel,[0,0,.073]);
  for(let i=0;i<sails;i++){
    const a=tooth*i;
    if(i%3===0){
      m.span(steel,[0,0,.158],point(a,1.58,.073),.046);
      m.span(iron,[0,0,-.23],point(a,.773,.073),.039);
    }
    // The galvanised sails twist and cup into the wind. Connect each
    // panel to both rims, with a narrow painted strip at its outer end.
    const vane=(t:number,r:number)=>point(a+t*tooth*.41,r,.109*t-.043*t*t);
    for(const [lo,hi] of [[.68,1.721],[1.721,radius]])for(let j=0;j<4;j++){
      const t=j*.5-1,u=t+.5;
      const p=vane(t,lo),q=vane(u,lo),r=vane(u,hi),s=vane(t,hi);
      m.faces(hi===radius ? enamel:i%3 ? "#dbe1d9":"#c4cecc",[p,q,r,p,r,s]);
    }
  }
  m.addOwned(new T.CylinderGeometry(.168,.139,.56,16).rotateX(Math.PI/2),enamel,[0,0,-.012]);
  m.addOwned(new T.CylinderGeometry(.09,.09,.092,12).rotateX(Math.PI/2),cream,[0,0,-.314]);
  const rotor=surface(parent,m);
  // Keep the inside rim clear of the service deck throughout a full
  // quarter turn of the head, including crosswinds over the ladder.
  rotor.position.z=-1.35;
  rotor.name="Orchard Farm / wind wheel";
  return rotor;
}

function millHead(group:T.Group){
  const m=model(),vane=model();
  m.addOwned(new T.CylinderGeometry(.25,.307,.533,12),enamel,[0,-.087,0]);
  m.addOwned(new T.SphereGeometry(.257,12,8),enamel,[0,.127,0]);
  m.addOwned(new T.CylinderGeometry(.092,.092,1.058,12).rotateX(Math.PI/2),iron,[0,0,-.75]);
  for(const dir of [-1,1])vane.span(iron,[0,.087*dir,.078],[0,.396*dir,2.73],.061);
  for(const [a,b] of [[1.603,2.646],[2.646,2.842]]){
    const fin=(u:number,d:number):V=>[0,d*(.191+.176*u),u];
    const p=fin(a,-1),q=fin(b,-1),r=fin(b,1),s=fin(a,1);
    vane.faces(b>2.7 ? enamel:cream,[p,q,r,p,r,s]);
  }
  for(const d of [-1,1])vane.span(enamel,[0,.473*d,1.603],[0,.694*d,2.842],.052);
  surface(group,vane).name="Orchard Farm / tail vane";
  const head=new T.Group();
  head.name="Orchard Farm / gearbox";
  surface(head,m);
  group.add(head);
  return head;
}

// The vane stays downwind as the wheel turns sideways to unload it.
// Follow the gearbox through a full three wheel turns per pump stroke.
// Speed governor and linkage lengths are illustrative, in SI units.
export function windpump(area:T.Group,light:Lighting,solids:ReturnType<typeof obstacles>,lamp:Lamp,detail?:FarmDetail){
  const y=millBase;
  const frame=new T.Group(),bearing=new T.Group();
  frame.position.set(x,y,z);
  area.add(frame);
  // The crates, yard lights and tower share one static mesh. Only trim
  // these parts. The moving wheel, rod and brake use separate transforms.
  const fixed=tower(frame,light,solids,lamp);
  detail?.(fixed,frame);
  frame.add(bearing);
  bearing.position.y=hub;
  const head=millHead(bearing),wheel=windwheel(head);
  const piston=model(),brake=model();
  piston.addOwned(new T.CylinderGeometry(.036,.036,8.84,8),zinc,[0,5.34,0]);
  for(const h of [1.41,3.64,7.62])piston.box(enamel,[0,h,0],.104,.164,.104);
  const rod=surface(frame,piston);
  rod.name="Orchard Farm / sucker rod";
  lightMill(rod,light);
  brake.box(enamel,[0,.268,0],.061,.548,.053);
  const grip=(x:number,y:number,r:number,w:number,color:string)=>
    brake.addOwned(new T.CylinderGeometry(r,r,w,12).rotateZ(Math.PI/2),color,[x,y,0]);
  grip(0,0,.052,.093,iron);
  grip(0,.532,.05,.287,"#e04a24");
  for(const side of [-1,1]){
    grip(side*.15,.532,.054,.021,cream);
    grip(side*.169,.532,.05,.018,enamel);
  }
  const lever=surface(frame,brake);
  lever.name="Orchard Farm / mill brake";
  lever.position.set(-span,.878,span+.18);
  lever.rotation.x=.51;
  lightMill(lever,light);
  solids.add(x,z,span*2+.39,span*2+.39,y+2.12);
  solids.add(x,z,2.28,2.28,y+9.39,y+2.12);
  solids.add(x,z,4.11,4.11,y+hub+radius,y+hub-radius);
  solids.add(x+2.03,z,1.47,.124,y+.85);
  let last=0,furl=0,locked=false,turn=0,speed=0;
  return (u:number,v:number,t:number,walker?:Pose):Encounter|undefined=>{
    const dt=T.MathUtils.clamp(t-last,0,.25);
    last=t;
    frame.visible=(u-x)**2+(v-z)**2<1250**2;
    if(!frame.visible)return;
    const wind=light.front.wind,air=Math.hypot(wind.x,wind.z);
    if(air>.03)bearing.rotation.y=Math.atan2(wind.x,wind.z);
    const target=locked ? 1:T.MathUtils.smoothstep(air,9,15);
    furl+=T.MathUtils.clamp(target-furl,-dt*.58,dt*.58);
    head.rotation.y=-Math.PI/2*furl;
    lever.rotation.x=T.MathUtils.damp(lever.rotation.x,locked ? 2.47:.51,13,dt);
    const thrust=Math.max(0,air*Math.cos(head.rotation.y)-.47);
    speed=T.MathUtils.damp(speed,locked ? 0:Math.min(5.3,1.32*thrust/radius),locked ? 2.2:.72,dt);
    if(locked && speed<.015)speed=0;
    turn=(turn+speed*dt)%(Math.PI*6);
    wheel.rotation.z=turn;
    rod.position.y=.105*Math.cos(turn/3);
    if(!walker || Math.abs(walker.height-y)>.56)return;
    const a=x-span,b=z+span;
    if(walker.z>b && Math.hypot(walker.x-a,walker.z-b)<2.14)
      return {x:a,z:b,name:"Orchard Farm",line:"Wind pump",reply:"",
        action:locked ? "Release brake":"Stop windmill",
        use(){
          locked=!locked;
          return locked ? "Brake set · Wheel turning out of the wind":"Brake released · Wheel facing the wind";
        }};
  };
}
