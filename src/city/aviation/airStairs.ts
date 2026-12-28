import * as T from "three";
import {entryX,apronZ,foot,stair,stairMotion,type AlderAccess} from "../../aircraft/jet/alderArrival";
import {model} from "../harbor/model";
import {surface} from "./bayPavement";
import {luminous} from "./boardingBridge";
import {sign} from "./concourse";

const rail="#ebf3f2",steel="#8395a5",rubber="#202936",yellow="#ffbd32",teal="#057881";

// Passenger stair in L1 coordinates. X runs from the sill down the steps.
// The same pitch, platform and run drive the walking camera.
function vehicle(root:T.Group){
  const chassis=new T.Group(),feet=new T.Group(),wheels:T.Group[]=[];
  root.add(chassis);chassis.add(feet);
  const b=model(),lit=model(),legs=model(),wheel=model(),gate=model();
  const {platform,height,width,tread,riseCount}=stair;
  const rise=height/riseCount;
  b.box(steel,[(platform+.08)/2,height-.091,0],platform-.08,.18,width+.15);
  b.box(rubber,[(platform+.08)/2,height-.009,0],platform-.08,.018,width);
  b.box(rubber,[.063,height-.074,0],.119,.139,1.41);
  b.box(yellow,[.122,height+.003,0],.066,.006,width);
  for(let i=1;i<riseCount;i++){
    const x=platform+tread*(i-.5),y=height-i*rise;
    b.box(rail,[x,y-.082,0],tread,.16,width);
    b.box(rubber,[x,y-.01,0],tread+.009,.023,width);
    b.box(yellow,[x+tread*.401,y+.005,0],.056,.011,width);
    for(let j=-1;j<=1;j++)b.box("#606979",[x-.023+j*.049,y+.003,0],.011,.005,width);
  }
  b.box(steel,[2.64,.47,0],4.26,.25,1.42);
  b.box(rail,[1.56,.87,0],1.64,.62,1.34);
  b.box(teal,[1.56,.98,0],1.66,.14,1.36);
  b.span(steel,[.87,.55,0],[3.24,1.99,0],.23);
  b.span(rail,[3.17,1.96,0],[3.87,1.51,0],.17);
  const axles=[1.22,4.31];
  for(const x of axles)b.box(rubber,[x,.331,0],.18,.15,1.56);
  for(const side of [-1,1]){
    const z=side*width*.5;
    for(const x of [.52,1.77]){
      b.box(rail,[x,1.726,z*.73],.143,2.42,.15);
      b.box(teal,[x,1.75,z*.73],.157,.14,.16);
    }
    b.span(steel,[.56,.54,z*.73],[1.71,2.93,z*.73],.097);
    b.span(steel,[1.89,.54,z*.73],[3.59,1.73,z*.73],.115);
    const front=side>0 ? 1.18:.39;
    const mid=(platform+front)/2,length=platform-front;
    b.box(teal,[mid,height+.23,z],length,.64,.087);
    b.box(rail,[mid,height+.541,z],length,.06,.114);
    b.box(rail,[front,height+.49,z],.083,1.039,.115);
    if(side>0){
      gate.box(rail,[.39,height+.49,z-.091],.081,1.039,.084);
      gate.box(teal,[.798,height+.23,z-.091],.857,.64,.069);
      for(const y of [.52,.96])gate.box(rail,[.798,height+y,z-.091],.841,.064,.071);
    }
    for(let i=0;i<=4;i++){
      const x=platform+(foot-platform)*i/4,y=height-rise*(.5+4*i);
      b.box(rail,[x,y+.484,z],.074,1.178,.078);
      lit.box("#ffefc4",[x,y+.217,z*.944],.062,.067,.041);
    }
    for(const h of [-.028,.193,.408,.607,1.051]){
      const thick=h<.5 ? .23:h<1 ? .094:.059;
      const color=h<0 ? steel:h<.5 ? teal:rail;
      b.span(color,[platform,height-.5*rise+h,z],[foot,.5*rise+h,z],thick);
      if(h>=.6)b.span(rail,[front,height-.5*rise+h,z],[platform,height-.5*rise+h,z],thick);
    }
    for(const x of [.59,4.86]){
      b.box(steel,[x,.48,side*.85],.19,.36,.23);
      legs.box(steel,[x,.196,side*.85],.104,.33,.104);
      legs.box(rubber,[x,.042,side*.85],.32,.084,.29);
      lit.box(yellow,[x,.59,side*.978],.127,.089,.054);
    }
    for(const [r,d,color] of [[.326,.206,rubber],[.193,.215,steel],[.083,.22,rubber]] as const)
      wheel.addOwned(new T.CylinderGeometry(r,r,d,24).rotateX(Math.PI/2),color,[0,0,side*.788]);
    wheel.box(rail,[0,0,side*.904],.033,.34,.016);
    sign(chassis,[mid,height+.234,side*.899],length-.08,.45,side>0 ? "J1":"ALDER AIR","",side>0 ? 0:Math.PI,teal);
  }
  const guard=surface(chassis,gate);
  const tyres=surface(chassis,wheel);
  for(const x of axles){
    const axle=new T.Group();
    axle.position.set(x,.326,0);axle.add(x===axles[0] ? tyres:tyres.clone());chassis.add(axle);
    wheels.push(axle);
  }
  surface(feet,legs);
  surface(chassis,b).castShadow=true;
  luminous(chassis,lit);
  return (a:AlderAccess,extension:number)=>{
    const motion=stairMotion(extension);
    const offset=8.3*motion.travel;
    const at=a.along(offset);
    chassis.position.set(at.x,0,at.z);
    chassis.rotation.y=a.heading-1.5*Math.PI;
    for(const axle of wheels)axle.rotation.z=-offset/.326;
    feet.position.y=.213*motion.feet;
    guard.position.x=.835*motion.guard;
  };
}

// Temporary barriers protect the turn off the aircraft and stop before
// the columns of the public canopy. No barriers remain during pushback.
function lanes(a:AlderAccess){
  const b=model(),[turn,elbow]=a.path.slice(1);
  const corners=[a.along(foot+.08),turn,elbow,a.path[3],{x:entryX,z:apronZ}];
  for(let j=0;j<corners.length-1;j++){
    const start=corners[j],end=corners[j+1],dx=end.x-start.x,dz=end.z-start.z;
    const len=Math.hypot(dx,dz),u=dx/len,v=dz/len;
    const pos=(t:number,d:number,h:number):[number,number,number]=>[start.x+t*u-v*d,h,start.z+t*v+u*d];
    for(let k=0;k<Math.floor(len/1.64);k++){
      const t=.59+k*1.64;
      b.span("#dde4d9",pos(t,-.91,.002),pos(t,.91,.002),.015);
    }
    for(const side of [-1,1]){
      const d=side*1.35,lo=j===0 ? .04:1.37,hi=len-(j===3 ? .47:1.37);
      if(hi<=lo)continue;
      const n=Math.ceil((hi-lo)/3.42);
      for(let i=0;i<=n;i++){
        const t=lo+(hi-lo)*i/n;
        b.addOwned(new T.CylinderGeometry(.152,.221,.075,10),rubber,pos(t,d,.039));
        b.box("#ef6b2c",pos(t,d,.482),.089,.918,.089);
        for(const y of [.34,.718,.931])b.box(rail,pos(t,d,y),.098,.095,.098);
      }
      b.span(yellow,pos(lo,d,.835),pos(hi,d,.835),.045);
      b.span(rail,pos(lo,d,.028),pos(hi,d,.028),.054);
    }
    if(j===0)continue;
    for(let k=2;k<len-1.5;k+=4.45){
      // Paint the arrow flush rather than using a raised solid beam.
      const points=[[-.44,-.059],[.04,-.059],[.04,-.302],[.447,0],[.04,.302],[.04,.059],[-.44,.059]];
      for(let i=0;i<points.length;i++){
        const [x,z]=points[i],[xx,zz]=points[(i+1)%points.length];
        b.faces(yellow,[pos(k+.048,0,.014),pos(k+x,z,.014),pos(k+xx,zz,.014)]);
      }
    }
  }
  return b.finish();
}

export function airStairs(root:T.Group){
  const roll=vehicle(root);
  const path=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide}));
  path.receiveShadow=true;
  root.add(path);
  let previous:AlderAccess|undefined;
  return (a:AlderAccess,extension:number)=>{
    roll(a,extension);
    path.visible=extension>.73;
    if(path.visible && previous!==a){
      path.geometry.dispose();
      path.geometry=lanes(a);
      previous=a;
    }
  };
}
