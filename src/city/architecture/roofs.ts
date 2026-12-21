import * as T from "three";
import { instances, model } from "../harbor/model";
import { seeded } from "../plan";
import type { City } from "../scenery";

const iron="#384247", zinc="#a6b5b7", pine="#2d5144";
function waterTank() {
  const {box,span,add,finish}=model();
  for(const d of [-1,1]) for(const t of [-1,1]) {
    span(iron,[d*1.79,0,t*1.79],[d*1.35,4.1,t*1.35],.205);
    span(iron,[d*1.79,0,t*1.79],[-d*1.35,4.1,t*1.35],.086);
    span(iron,[d*1.79,0,t*1.79],[d*1.35,4.1,-t*1.35],.086);
    box("#836451",[d*1.79,.17,t*1.79],.55,.34,.55);
  }
  box(iron,[0,4,0],4.61,.22,4.61);
  add(new T.CylinderGeometry(.14,.14,4,8),zinc,[0,2,0]);
  add(new T.CylinderGeometry(2.34,2.34,4.61,18),"#ad7046",[0,6.38,0]);
  for(let i=0;i<6;i++) add(new T.CylinderGeometry(2.39,2.39,.129,18),iron,[0,4.32+i*.818,0]);
  add(new T.ConeGeometry(2.633,1.459,18),"#596664",[0,9.407,0]);
  return finish();
}

function condenser() {
  const {box,add,finish}=model();
  box(iron,[0,.17,0],5.34,.34,2.63);
  box(zinc,[0,.93,0],5.6,1.34,2.85);
  for(const d of [-1,1]) {
    box(iron,[0,.946,d*1.433],5.29,1.11,.038);
    for(let i=0;i<5;i++) box("#70818a",[0,.49+i*.215,d*1.46],5.18,.062,.062);
    add(new T.CylinderGeometry(1.135,1.135,.173,12),iron,[1.365*d,1.65,0]);
    add(new T.CylinderGeometry(.26,.26,.119,8),"#809599",[1.365*d,1.78,0]);
    for(let i=0;i<3;i++) {
      add(new T.BoxGeometry(1.966,.059,.14),"#596568",[1.365*d,1.756,0],
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),i*Math.PI/3));
    }
  }
  return finish();
}

function panels() {
  const {box,add,finish}=model();
  const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-.35);
  for(const x of [-2.6,0,2.6]) {
    for(const z of [-3.6,3.6]) box(iron,[x-.91,.562,z],.087,1.124,.084);
    add(new T.BoxGeometry(2.31,.139,8.84),zinc,[x,.85,0],tilt);
    for(let i=0;i<7;i++) add(new T.BoxGeometry(2.236,.048,1.19),
      i%2 ? "#1d375b":"#27476d",[x+.029,.935,1.25*(i-3)],tilt);
  }
  return finish();
}

function terrace() {
  const {box,add,finish}=model();
  box("#be9063",[0,.097,0],9,.194,10);
  for(const d of [-1,1]) {
    box("#65453b",[d*4.08,.5,0],.85,.71,10.06);
    box("#587e40",[d*4.08,1.14,0],.78,.63,9.86);
    for(const z of [-4.18,3.84]) {
      box("#71462f",[4*d,1.36,z],.18,2.387,.213);
      add(new T.DodecahedronGeometry(1.35).scale(.83,1.32,.83),d===1 ? pine:"#8ca448",[d*4,2.797,z]);
    }
    add(new T.CylinderGeometry(.129,.129,2.71,8),iron,[0,1.476,2.326*d]);
    add(new T.ConeGeometry(1.98,.76,10),d===1 ? "#d56036":"#fff1bc",[0,3.03,2.326*d]);
    add(new T.CylinderGeometry(.889,.889,.09,8),"#924b2b",[0,1.05,2.326*d]);
    for(const t of [-1,1]) {
      box("#ffce80",[1.29*t,.49,2.326*d],.51,.531,1.923);
      box("#945336",[1.52*t,.89,2.326*d],.096,.64,1.932);
    }
  }
  return finish();
}

type Kit="waterTank"|"panels"|"terrace"|"condenser";
type Mount={x:number;y:number;z:number;matrix:T.Matrix4};
export function rooftops(city:City) {
  // An independent stream keeps changes to roof layouts from moving tenants,
  // their parked vehicles or the service calls attached to those vehicles.
  const random=seeded(737021);
  const furniture={waterTank:waterTank(),panels:panels(),terrace:terrace(),condenser:condenser()};
  for(const shape of Object.values(furniture)) shape.computeBoundingBox();
  const mounts:Record<Kit,Mount[]>={waterTank:[],panels:[],terrace:[],condenser:[]};
  const beacons:T.Matrix4[]=[];
  function build(x:number,z:number,length:number,width:number,h:number,top:number) {
    const stepped=h!==top;
    const l=stepped ? length*.78:length,w=stepped ? width*.78:width;
    const y=top+(stepped ? .7:.58);
    const obstacles:{x:number;z:number;w:number;d:number}[]=[];
    const tint=random();
    const trim=tint<.34 ? "#39474f":tint<.68 ? "#606b6c":"#8c8b84";
    if(!stepped) city.box(trim,x,h+.47,z,l-1,.22,w-1);
    else {
      city.solids.add(x,z,l,w,y+.54,h);
      city.box(iron,x,y+1.52,z,3.44,3.04,3.52);
      city.box("#87969e",x,y+8,z,.43,16,.43);
      for(const d of [-1,1]) {
        city.box("#e2e0dc",x+d*.42,y+10,z,.326,3.814,.429);
        city.box("#c45235",x,y+13.7+d*1.4,z,.449,1.44,.449);
      }
      city.solids.add(x,z,3.44,3.52,y+3.04,y);
      obstacles.push({x,z,w:3.44,d:3.52});
      city.solids.add(x,z,1.2,.846,y+16.613,y+3.04);
      beacons.push(new T.Matrix4().makeTranslation(x,y+16.19,z));
    }
    for(const s of [-1,1]) {
      city.box(trim,x+s*(l/2-.13),y+.236,z,.27,.59,w);
      city.box(trim,x,y+.236,z+s*(w/2-.13),l-.54,.59,.27);
    }
    function mount(kit:Kit,u:number,v:number) {
      const px=x+u,pz=z+v;
      const {max,min}=furniture[kit].boundingBox!;
      const a=max.x-min.x,b=max.z-min.z;
      mounts[kit].push({x:px,y,z:pz,matrix:new T.Matrix4().makeTranslation(px,y,pz)});
      city.solids.add(px+(max.x+min.x)/2,pz+(max.z+min.z)/2,a,b,y+max.y,y+min.y);
      obstacles.push({x:px+(max.x+min.x)/2,z:pz+(max.z+min.z)/2,w:a,d:b});
      // Contact shadows stay visible in the plane's high, wide view.
      city.box("#354247",px+.32,y+.009,pz-.26,a+.39,.016,b+.31);
    }
    const d=random()<.5 ? -1:1;
    const t=random()<.5 ? -1:1;
    const u=d*l*.247,v=t*w*.228;
    mount("condenser",u,v);
    if(random()<.74) mount("condenser",u,v-3.73*t);
    const kind=random();
    if(kind<.23 && top<48) mount("waterTank",-u,-v);
    else if(kind<.55) mount("panels",-u,-v);
    else if(kind<.82 && !stepped) mount("terrace",-u,-v);
    else mount("condenser",-u,-v);
    const px=x-u,pz=z+v;
    city.box("#9a9389",px,y+1.355,pz,4.21,2.71,3.64);
    city.box("#565c60",px,y+2.755,pz,4.53,.19,3.91);
    city.box(iron,px+2.127,y+1.14,pz, .103,2.28,1.21,true);
    city.solids.add(px,pz,4.53,3.91,y+2.85,y);
    obstacles.push({x:px,z:pz,w:4.53,d:3.91});
    return {y,obstacles};
  }

  function finish() {
    const frame=new T.MeshLambertMaterial({vertexColors:true});
    const rows=(Object.keys(mounts) as Kit[]).map(name=>{
      const list=mounts[name];
      const mesh=instances(city.world,furniture[name],list.length,frame);
      mesh.name="Roof / "+name;
      return {batch:city.view.batch(mesh),list,name};
    });
    const bulbs=new T.InstancedMesh(new T.SphereGeometry(.423,7,5),
      new T.MeshBasicMaterial({color:"#ff3224",toneMapped:false}),beacons.length);
    city.world.add(bulbs);
    bulbs.name="Aviation beacons";
    beacons.forEach((m,i)=>bulbs.setMatrixAt(i,m));
    bulbs.computeBoundingSphere();
    let px=Infinity,pz=Infinity,py=Infinity;
    return (x:number,z:number,y:number,time:number)=>{
      bulbs.visible=time%1.6<.32;
      const refresh=Math.hypot(px-x,pz-z,py-y)>=20;
      if(refresh) { px=x;py=y;pz=z; }
      for(const {batch,list,name} of rows) {
        if(refresh) {
          const range=name==="waterTank" ? 1140:Math.min(1360,406+2.85*y);
          batch.candidates.length=0;
          for(const item of list) {
            if((item.x-x)**2+(item.z-z)**2+(item.y-y)**2<range**2) batch.candidates.push(item.matrix);
          }
        }
        batch.draw(refresh);
      }
    };
  }
  return {build,finish};
}
