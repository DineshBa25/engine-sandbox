import * as T from "three";
import { box } from "../bodyGeometry";
import { assemble } from "./assembly";
import { line, samples, sides, type Point } from "./surfaces";
import type { createIntegra } from "./index";

// Coordinates are in vehicle metres. The live rig already has the rotating
// assembly and CVT; only the standalone export needs stationary castings.
export function installBay(car:ReturnType<typeof createIntegra>, standalone:boolean) {
  const {m}=car;
  const bay=new T.Group();
  bay.name="EngineBay";
  car.fixed.add(bay);
  const plastic=(name:string,color:number)=>{
    const mat=new T.MeshStandardMaterial({color,roughness:.55});
    mat.name=name;
    return mat;
  };
  const yellow=plastic("service",0xffad0e),blue=plastic("washer",0x0665c4);
  const nylon=plastic("reservoir",0xdcd8c6);
  const block=(mat:T.Material,x:number,y:number,z:number,l:number,h:number,w:number,r=0)=>
    box(bay,mat,[x,y,z],[l,h,w],r);
  const disc=(mat:T.Material,x:number,y:number,z:number,r:number,h:number,n=20)=>{
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,n),mat);
    mesh.position.set(x,y,z);
    bay.add(mesh);
    return mesh;
  };
  const bolt=(x:number,y:number,z:number)=>{
    disc(m.alloy,x,y,z,.012,.004,10);
    disc(m.reflector,x,y+.005,z,.008,.009,6);
  };
  const hose=(mat:T.Material,r:number,...points:Point[])=>line(bay,mat,points,r);
  // Crossmember, radiator, air seals and the recessed hood catch.
  block(m.lining,-1.082,.509,0,.082,.688,1.37);
  block(m.seal,-1.526,.164,0,.958,.02,1.095);
  block(m.mesh,-2.012,.485,0,.073,.414,1.04,.016);
  block(m.black,-2.027,.708,0,.13,.058,1.29,.012);
  block(m.rubber,-2.068,.737,0,.021,.02,1.21,.009);
  block(m.seal,-2.037,.74,0,.069,.01,.109);
  block(m.rotor,-2.049,.746,0,.021,.008,.067);
  for(const s of sides) {
    block(m.black,-1.519,.487,s*.57,.882,.356,.034);
    block(m.paint,-1.517,.704,s*.625,.706,.043,.15,.018);
    disc(m.paint,-1.327,.741,s*.579,.12,.078);
    disc(m.satin,-1.327,.781,s*.579,.085,.009);
    disc(m.rubber,-1.327,.79,s*.579,.058,.022);
    disc(m.alloy,-1.327,.8,s*.579,.022,.017,8);
    for(let i=0;i<3;i++) {
      const a=i*2*Math.PI/3;
      bolt(-1.327+.072*Math.cos(a),.787,s*.579+.072*Math.sin(a));
    }
    for(const z of [.087,.284,.49,.602]) bolt(-2.005,.739,s*z);
    block(m.black,-1.153,.819,s*.39,.071,.056,.579,.015);
    hose(m.rubber,.016,[-1.15,.838,s*.57],[-1.173,.825,s*.37],[-1.164,.807,0]);
  }
  if(standalone) {
    block(m.rotor,-1.61,.53,.207,.268,.399,.542,.035);
    block(m.alloy,-1.6,.345,.207,.239,.154,.516,.034);
    block(m.rotor,-1.537,.47,-.234,.4,.33,.361,.094);
    for(let i=0;i<6;i++) block(m.alloy,-1.56,.479,-.385+.054*i,.386,.335,.014,.006);
    for(const z of [.025,.148,.27,.393]) disc(m.satin,-1.61,.712,z,.059,.081);
  }

  // Cam cover, plugs and the loom feeding the four ignition coils.
  block(m.satin,-1.608,.738,.207,.276,.067,.551,.022);
  block(m.black,-1.607,.781,.207,.248,.067,.542,.025);
  block(m.trim,-1.66,.814,.194,.096,.018,.393,.009);
  for(const x of [-1.695,-1.69,-1.63,-1.625]) block(m.alloy,x,.824,.194,.003,.003,.377);
  for(let i=0;i<4;i++) {
    const z=.021+.123*i;
    block(m.black,-1.539,.815,z,.052,.022,.062,.008);
    block(m.seal,-1.504,.812,z,.037,.022,.039);
    bolt(-1.54,.818,z-.039);
    hose(m.rubber,.008,[-1.5,.808,z],[-1.458,.802,z],[-1.44,.763,z-.03]);
    hose(m.black,.037,[-1.48,.681,z],[-1.374,.705,z],[-1.302,.608,z],[-1.3,.553,z]);
  }
  hose(m.rubber,.016,[-1.44,.762,.41],[-1.44,.76,.034],[-1.426,.704,-.12]);
  block(m.black,-1.293,.549,.195,.113,.096,.48,.042);
  disc(m.rubber,-1.61,.821,.434,.033,.024,12);
  block(m.black,-1.61,.834,.434,.018,.01,.057);
  for(const z of [-.033,.449]) for(const x of [-1.701,-1.506]) bolt(x,.811,z);
  // Individual raised letters, oriented to read from the nose.
  const glyphs=[
    [[0,0],[.5,1],[1,0],[.78,.44],[.22,.44]],
    [[1,1],[0,1],[0,0],[1,0]], [[0,1],[0,0],[1,0],[1,1]],
    [[0,0],[0,1],[1,1],[1,.53],[0,.53],[.5,.53],[1,0]],
  ];
  for(const [i,id] of [0,1,2,3,0].entries()) {
    const path=glyphs[id].map(([u,v])=>new T.Vector3(-1.679+.036*v,.824,.051+i*.062+.047*u));
    for(let j=1;j<path.length;j++) {
      const a=path[j-1],b=path[j],mid=a.clone().lerp(b,.5);
      block(m.reflector,mid.x,mid.y,mid.z,.004,.003,a.distanceTo(b)+.003).rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
    }
  }

  // Heat shield over the forward turbo, dipstick and coolant plumbing.
  block(m.rotor,-1.813,.636,.198,.17,.152,.25,.052);
  const shield=block(m.reflector,-1.816,.717,.203,.153,.052,.281,.025);
  shield.rotation.z=.27;
  for(const z of [.1,.132,.164,.196,.228,.26,.292]) block(m.satin,-1.814,.744,z,.104,.009,.007).rotation.z=.27;
  for(const z of [.093,.31]) bolt(-1.763,.758,z);
  hose(m.rotor,.006,[-1.704,.512,.386],[-1.768,.706,.363],[-1.766,.781,.36]);
  const handle=new T.Mesh(new T.TorusGeometry(.019,.006,7,20),yellow);
  handle.rotation.y=Math.PI/2;
  handle.position.set(-1.766,.786,.36);
  bay.add(handle);
  hose(m.rubber,.021,[-1.945,.632,.487],[-1.912,.686,.385],[-1.888,.617,.304],[-1.749,.569,.287]);
  hose(m.alloy,.012,[-1.858,.453,.19],[-1.934,.653,.197],[-1.933,.673,-.057],[-1.829,.644,-.174]);

  // Intake tract: pleated airbox, corrugated duct, clamp bands and sensor.
  block(m.black,-1.647,.706,-.229,.235,.159,.287,.025);
  block(m.seal,-1.647,.742,-.229,.247,.02,.3,.009);
  for(let i=0;i<9;i++) block(m.trim,-1.649,.786,-.334+.026*i,.18,.014,.012,.005);
  for(const z of [-.345,-.12]) block(m.satin,-1.767,.75,z,.011,.042,.022);
  hose(m.rubber,.048,[-1.648,.704,-.233],[-1.818,.709,-.224],[-1.841,.708,-.098],[-1.82,.664,.062]);
  for(const z of samples(-.182,-.029,15,x=>x)) {
    disc(m.black,-1.84,.706,z,.051,.006).rotation.x=Math.PI/2;
  }
  for(const z of [-.184,-.031]) disc(m.satin,-1.84,.706,z,.053,.01).rotation.x=Math.PI/2;
  block(m.seal,-1.821,.756,-.193,.028,.028,.05);
  hose(m.rubber,.006,[-1.814,.762,-.192],[-1.788,.751,-.307],[-1.67,.755,-.392],[-1.457,.755,-.389]);
  // Battery, fuse box, positive cable and ground strap.
  block(m.lining,-1.348,.664,-.255,.214,.208,.267,.013);
  block(m.black,-1.348,.77,-.255,.224,.033,.274,.009);
  block(m.trim,-1.348,.793,-.256,.213,.014,.02);
  block(nylon,-1.335,.788,-.313,.085,.004,.068);
  for(let i=0;i<6;i++) block(m.trim,-1.363+i*.01,.791,-.313,.003,.002,.05);
  block(m.red,-1.415,.791,-.161,.068,.043,.066,.01);
  block(nylon,-1.416,.813,-.161,.027,.002,.005);
  block(nylon,-1.416,.813,-.161,.005,.002,.027);
  bolt(-1.413,.79,-.357);
  hose(m.red,.009,[-1.417,.795,-.16],[-1.478,.79,-.084],[-1.556,.61,-.115]);
  hose(m.rubber,.009,[-1.414,.794,-.357],[-1.455,.774,-.412],[-1.347,.751,-.478]);
  block(m.black,-1.612,.771,-.487,.271,.084,.155,.011);
  block(m.trim,-1.611,.787,-.487,.28,.014,.16,.005);
  for(let i=0;i<3;i++) block(m.trim,-1.657+.056*i,.814,-.489,.038,.004,.123);

  // Brake fluid, expansion tank and washer filler neck.
  block(nylon,-1.275,.743,.366,.135,.125,.123,.023);
  disc(m.rubber,-1.275,.816,.366,.044,.025,14);
  disc(yellow,-1.275,.831,.366,.026,.005);
  block(nylon,-1.861,.634,.49,.162,.183,.115,.023);
  disc(m.black,-1.853,.737,.488,.035,.027,14);
  disc(yellow,-1.853,.752,.488,.025,.005);
  disc(nylon,-1.828,.687,-.536,.03,.122);
  disc(blue,-1.828,.756,-.536,.044,.017);
  block(blue,-1.869,.756,-.536,.036,.012,.034,.005);
  hose(m.rubber,.011,[-1.861,.69,.443],[-1.898,.719,.371],[-1.803,.746,.412],[-1.772,.649,.459]);
  assemble(bay);
  bay.visible=standalone;
  return bay;
}
