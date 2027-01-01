import * as T from "three";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import type {Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {surface} from "./bayPavement";
import {apiary} from "./meadowTrail";
import {hiveArt,combHeight,combWidth,windowY} from "./hiveArt";

const {x,z}=apiary;

// The bees behind the glass share one small mesh. Keeping the path
// inside one frame keeps the workers off the wooden divider.
function colony(frame:T.Group){
  const b=model();
  function oval(u:number,v:number,w:number,a:number,r:number,tone:string){
    const g=new T.SphereGeometry(1,6,4).scale(a,r,.0033);
    b.addOwned(g,tone,[u,v,w]);
  }
  oval(-.0038,0,0,.007,.00384,"#e89b2d");
  oval(.0041,0,0,.0045,.0042,"#6c3a12");
  oval(.0087,0,0,.0024,.0031,"#231c17");
  for(const u of [-.0068,-.0036,-.0005])
    b.addOwned(new T.CylinderGeometry(.00394,.00394,.00134,6).rotateZ(Math.PI/2),"#35261d",[u,0,0]);
  for(const side of [-1,1]){
    const g=new T.SphereGeometry(1,6,3).scale(.0062,.00187,.00072).rotateZ(-side*.49);
    b.addOwned(g,"#f5ead3",[-.0014,.0042*side,-.0041]);
  }
  const m=new T.MeshBasicMaterial({vertexColors:true});
  const swarm=new T.InstancedMesh(b.finish(),m,52);
  swarm.name="Meadow Trail / workers";
  swarm.instanceMatrix.setUsage(T.DynamicDrawUsage);
  swarm.boundingSphere=new T.Sphere(new T.Vector3(),.61);
  swarm.position.set(0,windowY,-.188);
  frame.add(swarm);
  const step=new T.Object3D();
  return (seconds:number,night:number)=>{
    m.color.setRGB(1-.32*night,1-.48*night,1-.58*night);
    for(let i=0;i<swarm.count;i++){
      const phase=i*2.39996,t=phase+seconds*(.32+.13*Math.sin(i*17.2));
      const u=(i%2 ? -1:1)*(.061+(combWidth*.5-.123)*((i*.75487766)%1));
      const v=(combHeight-.103)*((i*.56984029)%1-.5);
      const a=t+.5*Math.sin(t*2+phase);
      step.position.set(u+.042*Math.cos(a),v+.026*Math.sin(a*2+phase),0);
      step.rotation.z=Math.atan2(.052*Math.cos(a*2+phase),-.042*Math.sin(a));
      step.updateMatrix();
      swarm.setMatrixAt(i,step.matrix);
    }
    swarm.instanceMatrix.needsUpdate=true;
  };
}

export function* observationHive(area:T.Group,light:Lighting){
  const signs=yield* hiveArt(area,light);
  const frame=new T.Group();
  frame.position.set(x,0,z);
  frame.name="Meadow Trail / observation hive";
  area.add(frame);
  const shutters=[-1,1].map(sign=>{
    const b=model();
    b.box("#634025",[0,0,0],.557,.529,.043);
    for(let i=-2;i<=2;i++)
      b.box(i%2 ? "#377062":"#2a6155",[i*.11,0,-.025],.103,.516,.018);
    for(const j of [-1,1]){
      b.box("#f1cb85",[0,j*.218,-.039],.551,.058,.017);
      b.box("#555043",[sign*.184,j*.267,0],.114,.043,.06);
      for(const s of [-1,1])b.box("#694f2a",[s*.222,j*.218,-.051],.016,.016,.014);
      b.box("#ad8245",[-sign*.199,j*.061,-.059],.028,.022,.062);
    }
    b.box("#f8d084",[-sign*.199,0,-.09],.022,.152,.028);
    const mesh=surface(frame,b);
    mesh.name=sign<0 ? "Meadow Trail / north shutter":"Meadow Trail / south shutter";
    mesh.position.set(sign*.281,windowY,-.217);
    return {sign,mesh};
  });
  const bees=new T.Group();
  frame.add(bees);
  const crawl=colony(bees);
  let open=false,progress=0,last=0;
  return (a:number,b:number,time:number,p?:Pose):Encounter|undefined=>{
    const distance=(a-x)**2+(b-z)**2;
    frame.visible=distance<100**2;
    const elapsed=T.MathUtils.clamp(time-last,0,.25);
    last=time;
    if(distance>9**2)open=false;
    progress=T.MathUtils.clamp(progress+elapsed*(open ? 1.34:-1.34),0,1);
    signs(a,b,progress>0);
    if(!frame.visible)return;
    for(const {sign,mesh} of shutters){
      mesh.position.x=sign*(.281+.558*T.MathUtils.smootherstep(progress,0,1));
      mesh.material.emissive.setRGB(.105,.066,.018).multiplyScalar(light.lamps.value);
    }
    bees.visible=progress>0 && distance<5.2**2;
    if(bees.visible)crawl(time,light.lamps.value);
    if(!p || p.z>=z-.26 || Math.abs(p.height)>.22 || Math.hypot(p.x-x,p.z-z)>2.73)return;
    return {x,z:z-.18,pickHeight:windowY,name:"Meadow Trail",line:"Observation hive",action:open ? "Close shutters":"Open shutters",reply:"",
      use(){
        open=!open;
        return open ? "Watch the bees on the comb":"Shutters closed";
      }};
  };
}
