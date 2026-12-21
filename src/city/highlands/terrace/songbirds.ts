import * as T from "three";
import {instances,model} from "../../harbor/model";
import {type House,ink,white} from "../houseKit";
import {upper} from "../floors";
import {positions,perch,bowl} from "./plan";

const feather="#353637",sand="#e0c392";
type Finch=typeof positions[number];

// The origin is between the feet. The bill points along local +X.
function bird(h:House,{color,bib,kind}:Finch,i:number){
  const b=model();
  const oval=(x:number,y:number,z:number,a:number,t:number,w:number,c:string,angle=0)=>
    b.add(new T.SphereGeometry(1,13,9).scale(a,t,w).rotateZ(angle),c,[x,y,z]);
  oval(-.014,.105,0,.127,.081,.079,color,.342);
  oval(.024,.098,0,.086,.068,.073,bib,.241);
  oval(.077,.178,0,.072,.069,.066,color);
  oval(.11,.153,0,.046,.038,.055,bib);
  if(i===0)oval(.097,.215,0,.057,.034,.061,ink,-.37);
  if(i===2)b.add(new T.ConeGeometry(.052,.086,9).rotateZ(.571),color,[.052,.244,0]);
  for(const s of [-1,1]){
    oval(.102,.187,s*.061,.015,.015,.008,ink);
    oval(.107,.192,s*.069,.004,.004,.002,white);
    oval(-.156,.083,s*.026,.108,.013,.029,feather,.178);
    oval(-.222,.075,s*.026,.014,.009,.026,white,.178);
    b.span("#784326",[-.022,.068,s*.029],[.017,.011,s*.029],.01);
    for(let j=-1;j<=1;j++)b.span("#9f643a",[.011,.007,s*.029],[.049,.003,s*.029+j*.016],.006);
  }
  b.add(new T.ConeGeometry(.025,.069,9).rotateZ(-1.46),"#d19231",[.166,.162,0]);
  const mesh=h.movable(h.room,b,"Bird feeder / "+kind,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));
  mesh.visible=false;
  return mesh;
}

function plumage(h:House){
  const b=model();
  for(let j=0;j<6;j++) {
    const v=j*.015;
    b.add(new T.SphereGeometry(1,9,6).scale(.103-j*.004,.018,.017).rotateZ(.149+j*.042),
      j%2 ? "#40404b":feather,[-.066,-v*.626,v*.351]);
    b.add(new T.SphereGeometry(1,7,5).scale(.016,.019,.016),j<4 ? sand:white,
      [-.079+j*.003,-v*.626,v*.351]);
  }
  b.add(new T.SphereGeometry(.049,11,7).scale(1.5,.78,.451),feather,[-.015,-.005,0]);
  const wings=instances(h.room,b.finish(),positions.length*2,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
  wings.name="Bird feeder / flight feathers";
  wings.visible=false;
  // A mirrored instance would invert its winding. Use the same wing on
  // both sides and rotate it from folded to outstretched.
  wings.boundingSphere=new T.Sphere(new T.Vector3(bowl.x+5,perch+2,bowl.z),15);
  return wings;
}

export function flock(h:House){
  const bodies=positions.map((p,i)=>bird(h,p,i));
  const wings=plumage(h),joint=new T.Object3D(),matrix=new T.Matrix4();
  const seeds=model();
  for(let i=0;i<96;i++){
    const r=.317*Math.sqrt((i+.5)/96);
    seeds.add(new T.IcosahedronGeometry(.014).scale(1.25,.58,.864),i%2 ? sand:"#76422c",
      [bowl.x+Math.cos(i*2.4)*r,upper+1.076-r*.035,bowl.z+Math.sin(i*2.4)*r]);
  }
  const meal=h.movable(h.room,seeds,"Bird feeder / sunflower seed");
  meal.visible=false;
  let start=-Infinity,clock=0,last=-1,departure=0;
  const feeding=()=>clock<departure && start!==-Infinity;
  function scatter(){
    if(feeding()){
      // Even a quick second tap lets the last bird finish its approach.
      departure=Math.min(departure,Math.max(start+4.9,clock));
      return "The birds will leave after their last peck.";
    }
    if(clock-departure<4.4 && start!==-Infinity)return "Wait for the feeder to clear.";
    start=clock;
    departure=start+24;
    return "Sunflower seed scattered. Watch the birds land.";
  }
  function update(t:number,near:boolean){
    clock=t;
    const elapsed=t-start;
    const active=near && start!==-Infinity && t<departure+4.4;
    meal.visible=active && feeding();
    wings.visible=active;
    if(!active){
      last=-1;
      for(const body of bodies)body.visible=false;
      return;
    }
    if(last===Math.floor(t*40))return;
    last=Math.floor(t*40);
    let n=0;
    for(const [i,p] of positions.entries()){
      const body=bodies[i],arrive=elapsed-.31-i*.768,leave=t-departure-.717*i;
      body.visible=arrive>0 && leave<2.76;
      if(!body.visible)continue;
      const away=T.MathUtils.clamp(Math.max(1-arrive/2.68,leave/2.76),0,1);
      const flying=T.MathUtils.smoothstep(away,0,.136);
      const twinge=Math.sin(5.42*t+i*2.611);
      const peck=(1-flying)*Math.pow(Math.max(0,twinge),4);
      const yaw=(leave>0 ? 0:Math.PI)+(1-i)*.425;
      const turn=Math.atan2(Math.sin(yaw-p.angle),Math.cos(yaw-p.angle));
      const distance=away*(3.2+7.7*away);
      body.position.set(p.x+distance,perch+away*(1.23+2.9*away)+flying*.137*Math.sin(13*t+i),
        p.z+(i-1)*distance*.451+.262*Math.sin(away*7)*flying);
      body.rotation.set(0,p.angle+turn*flying+(1-flying)*.137*Math.sin(t*2.78+i),
        -.679*peck+flying*(leave>0 ? .147:-.207),"YXZ");
      body.updateMatrix();
      for(const s of [-1,1]){
        joint.position.set(-.016,.137,s*.066);
        joint.rotation.set(-s*flying*(.59+Math.sin(t*34+i)*.984),s*flying*1.184,s*.04,"XZY");
        joint.scale.set(1+flying*.63,1+.41*flying,1);
        joint.updateMatrix();
        wings.setMatrixAt(n++,matrix.multiplyMatrices(body.matrix,joint.matrix));
      }
    }
    wings.count=n;
    wings.instanceMatrix.needsUpdate=true;
  }
  return {update,scatter,feeding,get song(){return feeding() ? clock-start:undefined;}};
}
