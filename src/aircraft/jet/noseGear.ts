import * as T from "three";
import {model} from "../../city/harbor/model";
import {finish,place,shadow,silver,steel} from "./shape";
import {noseDoors,noseHeight,noseTrunnion} from "./noseWell";
import type {Jet} from "./flight";
import {lightSwitches} from "./lightSwitches";

const radius=.343;
const travel=noseHeight-radius;

export function steeringAngle(s:Pick<Jet,"steer"|"gear">){
  return s.steer*Math.min(1,Math.max(0,(s.gear-.94)/.06));
}

// One mobile-budget beam centered between the two fork lamps. Keep
// the light attached to the plane so stowing the gear does not change
// the renderer’s light count. Both mounts face along local negative X.
const lampHeight=.616;
export const lampY=radius+lampHeight,lampOffset=.184;
const lightPower=(s:Jet,night:number)=>s.gearDown && s.gear===1 && lightSwitches(s).taxi ? night:0;
export function aimNoseLight(light:T.SpotLight,s:Jet,night:number){
  const c=Math.cos(s.steer),d=Math.sin(s.steer);
  light.position.set(noseTrunnion-lampOffset*c,lampY+s.compression,-lampOffset*d);
  light.target.position.set(noseTrunnion-68*c,0,-68*d);
  // The ground shader supplies the long throw. Retain one short lamp
  // for nearby equipment and signs without bleaching the foreground.
  light.intensity=1900*lightPower(s,night);
}

// The upper cylinder folds forward around a fixed trunnion. Only the
// lower fork steers. Shock travel moves the axle inside the upper tube.
export function noseGear(parent:T.Group,mat:T.Material,tire:T.BufferGeometry,lite:boolean){
  const doors=noseDoors(parent,mat,lite);
  const pivot=place(parent,[noseTrunnion,noseHeight,0],"Nose gear");
  const top=model();
  const rod=(y:number,r:number,h:number,colour:string)=>{
    top.addOwned(new T.CylinderGeometry(r,r,h,14),colour,[0,y,0]);
  };
  rod(-.416,.093,.808,steel);
  rod(-.939,.066,.348,"#e1edf9");
  for(const y of [-.172,-.47,-.653,-.797])rod(y,.109,.055,silver);
  for(const d of [-1,1]){
    top.box(steel,[.063,-.653,.092*d],.13,.096,.056);
    top.addOwned(new T.CylinderGeometry(.043,.043,.076,12).rotateX(Math.PI/2),silver,[.099,-.653,d*.121]);
    if(!lite){
      top.span(shadow,[-.078,-.117,.077*d],[-.078,-.8,.077*d],.012);
      for(const y of [-.316,-.773])top.box(silver,[-.072,y,.066*d],.035,.023,.058);
    }
  }
  finish(pivot,top.finish(),mat,"Nose cylinder");

  // Extend the paired support rods to fixed clevises on the rear wall.
  const braces=[-1,1].map(side=>{
    const b=model();
    b.addOwned(new T.CylinderGeometry(.03,.03,1,10),steel,[0,0,0]);
    b.addOwned(new T.CylinderGeometry(.041,.041,.424,10),silver,[0,.277,0]);
    const bar=finish(parent,b.finish(),mat,"Nose drag brace");
    const end=new T.Vector3(noseTrunnion+.793,noseHeight-.332,side*.156);
    const up=new T.Vector3(0,1,0),axis=new T.Vector3();
    return ()=>{
      bar.position.set(.099,-.653,side*.121).applyQuaternion(pivot.quaternion).add(pivot.position);
      axis.subVectors(end,bar.position);
      bar.position.addScaledVector(axis,.5);
      bar.scale.y=axis.length();
      bar.quaternion.setFromUnitVectors(up,axis.normalize());
      bar.visible=pivot.visible;
    };
  });

  const fork=place(pivot,[0,-travel,0],"Nose steering");
  const lower=model(),lenses=model();
  lower.addOwned(new T.CylinderGeometry(.072,.072,.385,14).rotateX(Math.PI/2),steel,[0,0,0]);
  lower.box(steel,[0,.185,0],.115,.39,.044);
  lower.addOwned(new T.CylinderGeometry(.093,.082,.381,14),steel,[0,.545,0]);
  for(const y of [.372,.668,.724]){
    lower.addOwned(new T.CylinderGeometry(.103,.103,.033,14),silver,[0,y,0]);
  }
  for(const d of [-1,1]){
    const z=d*.062;
    lower.span(shadow,[-.059,.392,z],[-.245,.536,z],.033);
    lower.span(steel,[-.245,.536,z],[-.068,.691,z],.035);
    lower.addOwned(new T.CylinderGeometry(.033,.033,.05,10).rotateX(Math.PI/2),silver,[-.245,.536,z]);
    lower.box(shadow,[-.119,lampHeight,d*.119],.098,.124,.111);
    lenses.addOwned(new T.CylinderGeometry(.044,.044,.019,14).rotateZ(Math.PI/2),silver,[-.174,lampHeight,d*.119]);
  }
  finish(fork,lower.finish(),mat,"Nose strut");
  const lamps=new T.MeshBasicMaterial({toneMapped:false});
  const glass=finish(fork,lenses.finish(),lamps,"Nose lamps");
  glass.castShadow=glass.receiveShadow=false;
  const tires=[-1,1].map(side=>{
    const wheel=finish(fork,tire,mat,"Tire");
    wheel.position.z=side*radius*.43;
    return wheel;
  });
  return (s:Jet,night=0)=>{
    const power=lightPower(s,night);
    lamps.color.setRGB(.21+.79*power,.245+.65*power,.28+.43*power);
    doors(s.gear);
    pivot.visible=s.gear>0;
    pivot.rotation.z=-(1-s.gear)*Math.PI*.5;
    for(const pose of braces)pose();
    fork.position.y=-travel+s.compression;
    fork.rotation.y=-steeringAngle(s);
    for(const t of tires)t.rotation.z=(s.noseRoll+s.noseSpin.offset)/radius;
  };
}
