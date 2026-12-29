import * as T from "three";
import {model} from "../../city/harbor/model";
import {finish,place,shadow,silver,steel} from "../jet/shape";
import {noseLights} from "./forwardLights";
import {mountingAngle,wheelSet} from "./wheel";
import {bogie} from "./bogie";
import {dragstays} from "./dragstay";
import {bodyGear,bodyJournal,mainTrunnion,noseGear,trucks} from "./dimensions";
import type {wheelWells} from "./bays";
import type {Leg,Undercarriage} from "./undercarriage";

const smooth=(v:number)=>{
  const u=Math.min(1,Math.max(0,v));
  return u*u*(3-2*u);
};
// Parameterise both directions by one reversible actuator. Reversing the
// handle mid-cycle cannot close a powered door on a passing truck.
export function gearMotion(down:number){
  const travel=1-down,open=smooth(travel/.138),close=smooth((1-travel)/.138);
  const door=open*close;
  // The centre panel folds into the well for the extended leg. Its
  // opposite fairing stays tucked until all three axles have passed.
  const centre=1-smooth((travel-.088)/.137);
  const fairing=(1.84+1.628*door)*(1-smooth((travel-.674)/.178));
  // The forward body axle is under the inboard wing door when down.
  // Move it aft before swinging that door. Reverse on extension.
  return {travel,door,centre,fairing,wingDoor:smooth((travel-.318)/.129)*close,strut:close,
    fold:smooth((travel-.145)/.71),wingFold:smooth((travel-.452)/.403)};
}

type Doors=ReturnType<ReturnType<typeof wheelWells>["fit"]>;
// Keep the moving slider, both scissor arms and pin in the same draw as
// the fixed barrel. Solve the two equal-length links about the moving knee.
function shock(oleo:ReturnType<typeof model>,r:number,reach:number,body:boolean){
  const first=oleo.vertices,upper=-reach+(body ? .55:.78),lower=-reach+.09;
  const length=body ? .458:.65,offset=body ? .042:.1;
  oleo.addOwned(new T.CylinderGeometry(.209*r,.209*r,reach-.13,16),"#c7d2d9",[0,-(reach+.13)*.5,0]);
  const arms=oleo.vertices;
  for(const y of [upper,lower]){
    for(const side of [-1,1])oleo.box(steel,[length*.5,y,side*r*.193],length,.072,y===upper ? .064:.049);
  }
  const pin=oleo.vertices,pinRadius=body ? .046:.07;
  oleo.addOwned(new T.CylinderGeometry(pinRadius,pinRadius,.612*r,12).rotateX(Math.PI/2),shadow,[0,0,0]);
  const geometry=oleo.finish(),{position,normal}=geometry.attributes;
  const points=position.array.slice(),normals=normal.array.slice();
  let last=Infinity;
  function slide(stroke:number){
    if(last===stroke)return;
    last=stroke;
    const half=(upper-lower+stroke)*.5,sine=half/length,cos=Math.sqrt(1-sine*sine);
    for(let i=first;i<arms;i++){
      if(points[3*i+1]<-reach+.01)position.setY(i,-reach-stroke);
    }
    for(let i=arms;i<pin;i++){
      const top=i<(arms+pin)/2,sin=top ? -sine:sine;
      const x=points[3*i],y=points[3*i+1]-(top ? upper:lower);
      position.setXY(i,offset+x*cos-y*sin,(top ? upper:lower-stroke)+x*sin+y*cos);
      const nx=normals[3*i],ny=normals[3*i+1];
      normal.setXY(i,nx*cos-ny*sin,nx*sin+ny*cos);
    }
    for(let i=pin;i<position.count;i++)
      position.setXY(i,points[3*i]+offset+length*cos,points[3*i+1]+upper-half);
    position.needsUpdate=normal.needsUpdate=true;
  }
  slide(0);
  geometry.computeBoundingSphere();
  geometry.boundingSphere!.radius+=.5;
  return {geometry,slide};
}

// AC A380 §2-3. Nose leg folds forward, wings fold inboard, body
// trucks fold aft. The axle beams counter-rotate beneath the oleos.
export function landingGear(root:T.Group,metal:T.Material,doors:Doors,parked=false){
  const count=trucks.reduce((n,t)=>n+(t.z ? t.axles.length:0),0);
  const main=wheelSet(trucks[1],metal,count*2,parked);
  const front=wheelSet(trucks[0],metal,2,parked);
  // This sphere contains the four trucks at both limits and all the
  // intermediate positions. Culling must not depend on the first pose.
  main.boundingSphere=new T.Sphere(new T.Vector3(bodyGear,2,0),9.5);
  front.boundingSphere=new T.Sphere(new T.Vector3(noseGear-1,2,0),4);
  root.add(main,front);
  const stay=dragstays(root,metal);
  const pose=new T.Object3D();
  const halfTurn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
  let next=0;
  const legs=trucks.map(truck=>{
    const {x,z,radius:r,axles,track}=truck;
    const nose=!z,wing=Math.abs(z)>4,height=nose ? 3.89:mainTrunnion,reach=height-r;
    const body=x===bodyGear,journal=body ? bodyJournal:0;
    const pivot=place(root,[x,height+journal,z],"Gear trunnion");
    const oleo=model();
    const tube=(color:string,radius:number,top:number,bottom:number)=>{
      oleo.addOwned(new T.CylinderGeometry(radius,radius,top-bottom,16),color,[0,(top+bottom)*.5,0]);
    };
    tube(silver,.306*r,0,.71*r-reach);
    tube(steel,.339*r,.83*r-reach,.69*r-reach);
    if(!body){
      const offset=nose ? .51:-.87;
      oleo.span(shadow,[offset,-.1,0],[0,-reach*.64,0],r*.193);
      oleo.span(steel,[offset,-.1,0],[offset*.62,-reach*.27,0],r*.267);
    }
    for(const y of [.37,.49,.67]){
      oleo.addOwned(new T.CylinderGeometry(.36*r,.36*r,.081,12),shadow,[0,-reach*y,0]);
    }
    if(nose)noseLights(oleo,height);
    for(const sign of [-1,1]){
      oleo.span("#996d39",[0,-reach*.12,sign*r*.317],[0,-reach*.71,sign*r*.317],.032);
      oleo.span(shadow,[-.088,-reach*.17,sign*r*.28],[-.088,-reach*.77,sign*r*.28],.024);
      oleo.span(shadow,[-.088,-reach*.77,sign*r*.28],[0,-reach*.95,sign*r*.297],.024);
    }
    const damper=shock(oleo,r,reach,body);
    const leg=finish(pivot,damper.geometry,metal,"Oleo, torque links and drag brace");
    // Put the short body scissors in the space between the tires. An
    // aft-facing knee would pass through the roof as the leg rotates.
    if(body)leg.rotation.y=-Math.sign(z)*Math.PI/2;
    const carrier=place(root,[x,r,z],axles.length*2+" wheel bogie");
    const swivel=bogie(carrier,metal,truck);
    const wheels=nose ? front:main;
    const first=nose ? 0:next;
    // B3 bakes these angles into the merged wheels after flattening
    // the tires. In motion the shader cancels spin on the rubber only.
    const initial=axles.map((_,i)=>parked ? 0:mountingAngle(first+i,nose));
    if(!nose)next+=axles.length;
    return (motion:ReturnType<typeof gearMotion>,steer:number,distance:number,pitch:number,state?:Leg)=>{
      pivot.visible=carrier.visible=motion.travel<1;
      const fold=wing ? motion.wingFold:motion.fold;
      const angle=fold*Math.PI/2;
      // The nose trunnion travels just past horizontal to tuck the tire above the forward doors.
      if(wing)pivot.rotation.x=Math.sign(z)*angle;
      else pivot.rotation.z=nose ? -angle-.012*fold:angle;
      const length=reach-(nose ? .86:0)*fold;
      leg.scale.y=length/reach;
      const tilt=state?.tilt??0,roll=state?.roll??0;
      // Physics stores the centre axle height. The sliding piston ends
      // at the journal, so account for the arc between them as it rocks.
      const stroke=(state?.extension??(parked ? truck.squash:0))+journal*(1-Math.cos(tilt)*Math.cos(roll));
      damper.slide(stroke);
      carrier.position.set(0,-length-stroke,0).applyQuaternion(pivot.quaternion).add(pivot.position);
      carrier.rotation.set(-roll,0,tilt,"XZY");
      if(journal)carrier.translateY(-journal);
      for(let i=0;i<axles.length;i++){
        // Only the aft body axle steers, opposite the nose in tight turns.
        const axle=state?.axles[i],yaw=axle?.yaw??(nose ? steer*(1-fold):!wing && i===2 ? -.25*steer*(1-fold):0);
        if(i===axles.length-1)swivel?.(yaw);
        const spin=(axle?.spin??distance/r)+initial[i],split=axle?.split??0;
        const turn=spin+tilt-pitch,flex=axle?.deflection??0;
        wheels.load?.(2*(first+i),turn-split,flex);
        wheels.load?.(2*(first+i)+1,-turn-split,flex);
        pose.rotation.set(0,yaw,spin-split,"YXZ");
        pose.quaternion.premultiply(carrier.quaternion);
        pose.position.set(axles[i],0,0).applyQuaternion(carrier.quaternion).add(carrier.position);
        pose.translateZ(track[i]/2);
        pose.updateMatrix();
        wheels.setMatrixAt(2*(first+i),pose.matrix);
        pose.translateZ(-track[i]);
        if(split)pose.rotateZ(2*split);
        pose.quaternion.multiply(halfTurn);
        pose.updateMatrix();
        wheels.setMatrixAt(2*(first+i)+1,pose.matrix);
      }
    };
  });
  let lastDown=-1,lastSteer=0,lastDistance=0,lastState:Undercarriage|undefined,lastRevision=-1;
  function update(down:number,steer:number,distance=0,state?:Undercarriage){
    if(down===lastDown && (!down || (steer===lastSteer && distance===lastDistance &&
      lastState===state && lastRevision===(state?.revision??-1))))return;
    lastState=state;lastRevision=state?.revision??-1;
    lastDown=down;lastSteer=steer;lastDistance=distance;
    const motion=gearMotion(down);
    doors(motion);
    stay(motion.fold,down);
    for(let i=0;i<legs.length;i++)legs[i](motion,steer,distance,state?.pitch??0,state?.legs[i]);
    if(!parked)for(const wheel of [main,front])wheel.geometry.attributes.rollingFrame.needsUpdate=true;
    main.visible=front.visible=down>0;
    main.instanceMatrix.needsUpdate=front.instanceMatrix.needsUpdate=true;
  }
  update(1,0);
  return Object.assign(update,{front,main});
}
