import * as T from "three";
import {seeded,type obstacles} from "../plan";
import type {Batch} from "./bayPavement";
import {fieldRise,meadowGate as opening,orchardLane,yards} from "./farmGround";

// The tractor lane passes between two trees in the shelterbelt. Keep its
// whole width available all the way from the workshop to the far swale.
const yard=yards[0];
export const shelterRow=(x:number,z:number,side:number)=>Array.from({length:7},(_,i)=>({x:x-47+i*8,z:z+side*43}));

// The unmown strip crosses the low point halfway down the field.
// Share its individual plants with the soil's contact and daylight maps.
export function meadowHedge(plant:(x:number,z:number,h:number,angle:number,i:number)=>void){
  const rng=seeded(38091);
  for(let i=0;i<148;i++){
    const x=opening.x-52+100*rng();
    if(Math.abs(x-opening.x)<3.7)continue;
    const z=opening.z+14.5+(rng()-.5)*4.3;
    const h=.36+rng()*.73+.49*(.5+.5*Math.cos(x*.47));
    plant(x,z,h,rng()*Math.PI,i);
  }
}

export const runs=[-1,1].map(side=>Array.from({length:15},(_,i)=>{
  const x=opening.x+side*(opening.half+3*i);
  return {x,y:fieldRise(x,opening.z)-.09};
}));

// The baler has made three passes. Use the local slope under the full
// contact patch, so the uphill ends sit against the grass.
export const rolls=[
  [-36,34.8,.03],[-22.6,35.1,.27],[-12.1,34.5,1.19],[6,35,-.76],[22,34.1,.18],[31,35.5,-.1],
  [-30,50,.14],[-16,50.9,.32],[10,49.2,.75],[26,48.3,-.21],
  [-39,68.5,-.33],[-23,67,.26],[4.3,68,-.5],[17,68.9,.22],[34,69.6,.33],
].map(([u,v,angle])=>hayRoll(yard.x+u,yard.z+v,angle));

// Leave the apple rows and the gap for a baler between the two lots.
export const roadsideHay=[
  [974,26,.14],[988,18,.38],[1003,17,-.28],[1010,29,.17],
  [982,44,-.49],[994,42,.4],[1012,46,-.31],[1001,59,.58],
  [1134,27,.31],[1143,17,.18],[1163,15,-.49],[1176,22,.37],
  [1138,44,.23],[1152,33,-.44],[1167,36,.02],[1179,41,-.82],
  [1158,51,.31],[1187,53,-.3]
].map(([x,d,angle])=>hayRoll(x,orchardLane(x)-d,angle));

function hayRoll(x:number,z:number,angle:number){
  const normal=new T.Vector3(fieldRise(x-.73,z)-fieldRise(x+.73,z),1.46,
    fieldRise(x,z-.73)-fieldRise(x,z+.73)).normalize();
  const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal);
  const center=new T.Vector3(x,fieldRise(x,z)-.09,z).addScaledVector(normal,.752);
  const transform=new T.Matrix4().makeRotationFromQuaternion(rotation)
    .multiply(new T.Matrix4().makeRotationY(angle)).setPosition(center);
  return {center,transform};
}

export function hayMeadow(b:Batch,solids:ReturnType<typeof obstacles>){
  const z=opening.z;
  for(const run of runs)for(const [i,{x,y}] of run.entries()){
    const post=i===0 ? .225:.155,top=i===0 ? 1.51:1.313+.025*Math.cos(i*1.24);
    b.box(i%3 ? "#89613d":"#765138",[x,y+top/2-.046,z],post,top+.092,post);
    b.box("#b88d58",[x,y+top+.012,z],post+.012,.024,post+.012);
    solids.add(x,z,post,post,y+top);
    if(!i){
      for(const h of [1.38,.24])b.box("#4c5352",[x,y+h,z],.237,.092,.239);
      b.box("#e7b755",[x,y+1.17,z-.119],.121,.23,.019);
      b.box("#fff2bc",[x,y+1.17,z-.131],.091,.061,.009);
      continue;
    }
    const prev=run[i-1],mid=(x+prev.x)/2,base=(y+prev.y)/2;
    const tilt=Math.atan((y-prev.y)/(x-prev.x));
    for(let k=0;k<3;k++){
      const h=.378+k*.366;
      const plank=new T.BoxGeometry(2.99/Math.cos(tilt),.144,.05).rotateZ(tilt);
      b.addOwned(plank,k===1 ? "#a87143":"#99623b",[mid,base+h,z-.105]);
      b.box("#524639",[x,y+h,z-.142],.041,.04,.027);
    }
    if(i===1 || i===run.length-1){
      b.span("#845631",[prev.x,prev.y+.314,z+.109],[x,y+1.15,z+.109],.089);
    }
    solids.add(mid,z-.105,3,.056,Math.max(y,prev.y)+1.19);
  }
  for(const crop of [rolls,roadsideHay])for(const {center:{x,y,z}} of crop)solids.add(x,z,1.61,1.61,y+.78);
}
