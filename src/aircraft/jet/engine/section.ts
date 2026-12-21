import * as T from "three";
import {model} from "../../../city/harbor/model";
import {seeded} from "../../../city/plan";
import {alloy,axis,finish,place,ringX,shadow,silver,steel} from "../shape";
import {colours,fan,spools} from "./rotor";
import {housing} from "./nacelle";
import type {Turbofan} from "../engines";

export const stations=[
  {x:.477,y:.698,name:"Fan",tone:colours.fan,title:"Split the air",text:"The fan accelerates a wide, cool stream around the core. This bypass stream produces most of the thrust."},
  {x:.861,y:.386,name:"Booster",tone:colours.low,title:"Raise inlet pressure",text:"Three low-pressure stages turn with the fan. Fixed vanes straighten the core stream between rotating rows."},
  {x:1.54,y:.344,name:"Compressor",tone:colours.high,title:"Compress the core",text:"Nine stages on the faster N2 shaft squeeze air into a narrowing passage. Pressure and temperature rise together."},
  {x:2.196,y:.301,name:"Combustor",tone:colours.burn,title:"Add heat",text:"Fuel nozzles spray into an annular flame. Compressed air feeds and cools the liner. Hot gas expands into the turbine."},
  {x:2.469,y:.333,name:"HP turbine",tone:colours.hot,title:"Power the compressor",text:"One hot turbine stage extracts energy to turn the nine-stage compressor through the outer, high-speed shaft."},
  {x:2.917,y:.417,name:"LP turbine",tone:colours.lp,title:"Drive the fan",text:"Four stages turn the inner N1 shaft through the hollow N2 shaft. They drive the fan and booster at a lower speed."},
  {x:3.479,y:.217,name:"Exhaust",tone:"#ff8542",title:"Turn flow into thrust",text:"Core exhaust exits around the tail cone. The cooler fan stream has already left the shorter outer nozzle. Both accelerate air aft."},
];
export type Inspection={selected:number;flow:boolean;paused:boolean;slow:boolean;mounted:boolean};
export const inspection=():Inspection=>({selected:0,flow:true,paused:false,slow:true,mounted:false});

function burner(){
  const b=model();
  for(const d of [-1,1]){
    const r=d<0 ? .165:.367;
    b.add(axis([[1.934,.302+d*.041],[2.093,r],[2.324,r+d*.016],[2.45,.298+d*.044]],32,Math.PI/2,Math.PI),
      "#ab7454",[0,0,0]);
    for(let j=0;j<6;j++){
      b.add(new T.TorusGeometry(r+.01,.008,6,24,Math.PI).rotateZ(-Math.PI/2).rotateY(Math.PI/2),
        "#d7a168",[2.095+j*.047,0,0]);
    }
  }
  for(let j=0;j<=10;j++){
    const a=j*Math.PI/10;
    const point=(x:number,r:number):[number,number,number]=>[x,r*Math.cos(a),-r*Math.sin(a)];
    b.span(steel,point(2.07,.448),point(1.975,.292),.024);
    b.add(new T.CylinderGeometry(.021,.034,.088,10).rotateZ(Math.PI/2),shadow,point(2.031,.293));
    for(let k=0;k<10;k++)b.add(new T.SphereGeometry(k%2 ? .008:.011,6,4),shadow,point(2.104+k*.025,.38));
  }
  return b.finish();
}

function streams(parent:T.Group){
  const count=640;
  const rand=seeded(738);
  const traces=Array.from({length:count},(_,i)=>({
    offset:rand(),u:rand(),bypass:i%5<3,side:i%2 ? -1:1
  }));
  const geometry=new T.SphereGeometry(.01,6,4);
  const material=new T.MeshBasicMaterial({toneMapped:false});
  const particles=new T.InstancedMesh(geometry,material,count);
  particles.frustumCulled=false;particles.name="Core and bypass flow";
  parent.add(particles);
  const matrix=new T.Matrix4(),colour=new T.Color();
  const cool=new T.Color("#67ebff"),compressed=new T.Color("#1695f0"),hot=new T.Color("#ff5121"),lit=new T.Color("#ffe880");
  return (phase:number,active:boolean,e:Turbofan)=>{
    particles.visible=active && e.n1>1;
    if(!particles.visible)return;
    for(let i=0;i<count;i++){
      const {offset,u,bypass,side}=traces[i];
      const x=((offset+phase)%1)*5.19-.69;
      const mix=(a:number,b:number)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
      let r:number;
      colour.copy(cool);
      if(bypass){
        const inner=.419+.199*mix(.64,1.47)-.19*mix(2.05,4.5);
        const outer=.737+(side<0 ? .092:.139)*mix(.89,2.06)-.148*mix(2.06,4.5);
        r=inner+(outer-inner)*u;
      }else{
        r=.246+.08*u+.043*mix(.85,2.02)-.059*mix(2,2.27)+.051*mix(2.45,3.1);
        r+=.116*(1-mix(-.465,.724))-.156*mix(3.2,4.49);
        colour.lerp(compressed,.91*mix(.59,1.83));
        if(x>2.049 && e.lit)colour.copy(hot).lerp(lit,x<2.48 ? .3+.69*u:.18*u);
      }
      const y=r*side,z=bypass ? .073+.04*u:.38;
      const tip=x>2 && !bypass && e.lit;
      matrix.makeScale(tip ? 4.3:2.45,.73,.73).setPosition(x,y,z);
      particles.setMatrixAt(i,matrix);
      particles.setColorAt(i,colour);
    }
    particles.instanceMatrix.needsUpdate=true;
    particles.instanceColor!.needsUpdate=true;
  };
}

export function section(parent:T.Group){
  const root=place(parent,[0,0,0],"CFM56-7B / longitudinal section");
  const matte=alloy(.345,.518),colour=alloy(.401,.271);
  finish(root,housing(true),matte);
  const parts=spools();
  const front=finish(root,fan(false),matte);
  const n1=finish(root,parts.low,colour,"N1 / inner shaft");
  const n2=finish(root,parts.high,colour,"N2 / hollow shaft");
  finish(root,parts.fixed,matte,"Fixed stators");
  finish(root,burner(),matte,"Fuel nozzles / liner");
  const hot=new T.MeshBasicMaterial({color:"#ff9341",transparent:true,opacity:.68,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const flame=finish(root,axis([[2.039,.29],[2.129,.338],[2.187,.241],[2.273,.28],[2.425,.267]],26,Math.PI/2,Math.PI),hot);
  const frame=model();
  for(const d of [-1,1]){
    for(const [x,y] of [[.296,.801],[1.911,.946],[1.286,.541],[2.812,.468]]){
      frame.add(new T.CylinderGeometry(.009,.013,.069,10),silver,[x,y*d,0]);
    }
    frame.span(steel,[.354,d*.773,0],[.645,d*.77,0],.023);
    frame.span(silver,[1.303,d*.86,0],[1.935,d*.911,0],.022);
    frame.span(shadow,[.781,d*.386,0],[1.14,d*.797,0],.043);
    frame.span(steel,[1.092,d*.443,0],[1.22,d*.774,0],.037);
  }
  frame.add(ringX(.331,.013),steel,[1.99,0,0]);
  finish(root,frame.finish(),matte);
  const flow=streams(root);
  const rotation=new T.Quaternion();
  const marker=finish(root,new T.RingGeometry(.046,.062,32),new T.MeshBasicMaterial({
    depthTest:false,transparent:true,side:T.DoubleSide,toneMapped:false,
  }),"Inspection point");
  marker.renderOrder=21;
  marker.castShadow=marker.receiveShadow=false;
  return {root,marker,update:(e:Turbofan,phase:number,opts:Inspection,camera:T.Camera)=>{
    n1.rotation.x=front.rotation.x=e.fanAngle;
    n2.rotation.x=e.coreAngle;
    flame.visible=e.lit;
    hot.opacity=.38+.36*Math.sin(phase*176)**2;
    flow(phase,opts.flow,e);
    const active=stations[opts.selected];
    marker.position.set(active.x,active.y,.21);
    marker.material.color.set(active.tone);
    marker.quaternion.copy(root.getWorldQuaternion(rotation).invert()).multiply(camera.quaternion);
  }};
}
