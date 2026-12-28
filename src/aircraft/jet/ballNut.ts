import * as T from "three";
import {model} from "../../city/harbor/model";
import {axis,shadow,silver,steel,type V} from "./shape";

// The thread crests are 17 mm off axis. Even the flats between the
// vertices of the two wipers must stay outside that radius.
const bore=.0186;
function housing(){
  const b=model();
  const band=(x:number,end:number,outer:number,colour:string,start:number,finish:number)=>{
    b.addOwned(axis([[x,start],[x,outer],[end,outer],[end,finish]],16),colour,[0,0,0]);
  };
  // Sleeves and scraper seals. The outer track has the least spare
  // screw at Flaps 40 so most of the body sits forward of the axle.
  band(-.044,-.04,.021,shadow,bore,.022);
  band(-.04,-.035,.024,steel,.022,.023);
  b.addOwned(axis([[-.035,.023],[.012,.023]],16),"#b78748",[0,0,0]);
  band(.012,.016,.024,steel,.023,.022);
  band(.016,.019,.021,shadow,.022,bore);
  b.addOwned(axis([[.019,bore],[-.044,bore]],16),shadow,[0,0,0]);
  b.addOwned(axis([[-.029,.0231],[-.024,.0231]],16),"#f9c75a",[0,0,0]);
  // External return and saddle. Keep the passage between the fork legs.
  const path=[[-.026,-.021],[-.026,-.028],[-.022,-.032],[-.006,-.032],[-.002,-.028],[-.002,-.021]];
  const points=path.map(([x,y])=>new T.Vector3(x,y,0));
  b.addOwned(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.0034,6,false),silver,[0,0,0]);
  b.box(steel,[-.012,-.028,0],.009,.014,.013);
  b.box("#506077",[-.012,-.035,0],.009,.002,.014);
  // Short opposing trunnions leave the bore clear.
  for(const side of [-1,1]){
    const pin=(z:number,r:number,l:number,c:string)=>{
      const at:V=[0,0,side*z];
      b.addOwned(new T.CylinderGeometry(r,r,l,10,1,true).rotateX(Math.PI/2),c,at);
    };
    pin(.023,.011,.005,steel);
    pin(.031,.008,.012,shadow);
  }
  return b.finish();
}

// The nut translates and pivots on the shaft but cannot spin with it.
// Batch the three supports on a wing, including the two flexible bays.
export function ballNuts(parent:T.Group,material:T.Material){
  const nuts=new T.InstancedMesh(housing(),material,3);
  nuts.name="Flap ball nuts";
  nuts.receiveShadow=true;
  nuts.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(nuts);
  const pose=new T.Matrix4();
  const previous=new T.Matrix4();
  return (i:number,axle:T.Vector3,angle:number,bay:T.Group)=>{
    pose.makeRotationZ(angle).setPosition(axle);
    if(bay!==parent)pose.premultiply(bay.matrix);
    nuts.getMatrixAt(i,previous);
    for(let k=0;k<16;k++){
      if(Math.fround(pose.elements[k])===previous.elements[k])continue;
      nuts.setMatrixAt(i,pose);
      nuts.instanceMatrix.needsUpdate=true;
      nuts.boundingSphere=null;
      break;
    }
  };
}
