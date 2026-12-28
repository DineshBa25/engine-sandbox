import * as T from "three";
import {model} from "../../city/harbor/model";
import {axis,finish,place,shadow,silver,steel,tire} from "../jet/shape";
import {bodyGear,trucks} from "./dimensions";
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
  // The forward body axle is under the inboard wing door when down.
  // Move it aft before swinging that door. Reverse on extension.
  return {travel,door:open*close,wingDoor:smooth((travel-.318)/.129)*close,strut:close,
    fold:smooth((travel-.145)/.71),wingFold:smooth((travel-.452)/.403)};
}

function pair(radius:number){
  const b=model();
  b.box(shadow,[0,0,0],.29,.28,1.22*radius);
  for(const s of [-1,1]){
    const wheel=(col:string,profile:[number,number][])=>{
      const g=axis(profile,20).rotateY(-Math.PI/2*s).scale(radius,radius,radius);
      b.addOwned(g,col,[0,0,radius*.672*s]);
    };
    wheel(tire,[[-.31,.406],[-.352,.807],[-.247,.97],[-.186,1],[.186,1],[.247,.97],[.352,.807],[.31,.406]]);
    wheel(silver,[[-.32,.01],[-.32,.431],[.323,.445],[.323,.34],[.268,.318],[.266,0]]);
    wheel(steel,[[.28,.18],[.388,.14],[.39,.002]]);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      b.box(shadow,[Math.cos(a)*radius*.252,Math.sin(a)*radius*.252,s*.946*radius],.057,.06,.024);
    }
    b.box("#d99a58",[0,.534*radius,s*.998*radius],.037,.11,.036);
  }
  return b.finish();
}

type Doors=ReturnType<ReturnType<typeof wheelWells>["fit"]>;
// Keep the moving slider, both scissor arms and pin in the same draw as
// the fixed barrel. Solve the two equal-length links about the moving knee.
function shock(oleo:ReturnType<typeof model>,r:number,reach:number){
  const first=oleo.vertices,upper=-reach+.78,lower=-reach+.09,length=.65;
  oleo.addOwned(new T.CylinderGeometry(.209*r,.209*r,reach-.13,16),"#c7d2d9",[0,-(reach+.13)*.5,0]);
  const arms=oleo.vertices;
  for(const y of [upper,lower]){
    for(const side of [-1,1])oleo.box(steel,[length*.5,y,side*r*.193],length,.072,y===upper ? .064:.049);
  }
  const pin=oleo.vertices;
  oleo.addOwned(new T.CylinderGeometry(.07,.07,.612*r,12).rotateX(Math.PI/2),shadow,[0,0,0]);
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
      position.setXY(i,.1+x*cos-y*sin,(top ? upper:lower-stroke)+x*sin+y*cos);
      const nx=normals[3*i],ny=normals[3*i+1];
      normal.setXY(i,nx*cos-ny*sin,nx*sin+ny*cos);
    }
    for(let i=pin;i<position.count;i++)
      position.setXY(i,points[3*i]+.1+length*cos,points[3*i+1]+upper-half);
    position.needsUpdate=normal.needsUpdate=true;
  }
  slide(0);
  geometry.computeBoundingSphere();
  geometry.boundingSphere!.radius+=.5;
  return {geometry,slide};
}

// AC A380 §2-3. Nose leg folds forward, wings fold inboard, body
// trucks fold aft. The axle beams counter-rotate beneath the oleos.
export function landingGear(root:T.Group,metal:T.Material,doors:Doors){
  const count=trucks.reduce((n,t)=>n+(t.z ? t.axles.length:0),0);
  const main=new T.InstancedMesh(pair(trucks[1].radius),metal,count);
  main.name="Twin tires and hubs";
  main.castShadow=main.receiveShadow=true;
  main.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // This sphere contains the four trucks at both limits and all the
  // intermediate positions. Culling must not depend on the first pose.
  main.boundingSphere=new T.Sphere(new T.Vector3(bodyGear,2,0),9.5);
  root.add(main);
  const pose=new T.Object3D();
  let next=0;
  const legs=trucks.map(({x,z,radius:r,axles})=>{
    const nose=!z,wing=Math.abs(z)>4,height=nose ? 3.89:3.77,reach=height-r;
    const pivot=place(root,[x,height,z],"Gear trunnion");
    const oleo=model();
    const tube=(color:string,radius:number,top:number,bottom:number)=>{
      oleo.addOwned(new T.CylinderGeometry(radius,radius,top-bottom,16),color,[0,(top+bottom)*.5,0]);
    };
    tube(silver,.306*r,0,.71*r-reach);
    tube(steel,.339*r,.83*r-reach,.69*r-reach);
    const offset=nose ? .51:wing ? -.87:-.96;
    oleo.span(shadow,[offset,-.1,0],[0,-reach*.64,0],r*.193);
    oleo.span(steel,[offset,-.1,0],[offset*.62,-reach*.27,0],r*.267);
    for(const y of [.37,.49,.67]){
      oleo.addOwned(new T.CylinderGeometry(.36*r,.36*r,.081,12),shadow,[0,-reach*y,0]);
    }
    if(nose)oleo.box(steel,[-.084,-reach*.55,0],.132,.121,.53);
    for(const sign of [-1,1]){
      oleo.span("#996d39",[0,-reach*.12,sign*r*.317],[0,-reach*.71,sign*r*.317],.032);
      oleo.span(shadow,[-.088,-reach*.17,sign*r*.28],[-.088,-reach*.77,sign*r*.28],.024);
      oleo.span(shadow,[-.088,-reach*.77,sign*r*.28],[0,-reach*.95,sign*r*.297],.024);
      if(nose){
        const lamp:[number,number,number]=[-.247,-reach*.55,sign*.184];
        oleo.addOwned(axis([[.135,.068],[.07,.104],[0,.104],[0,.088],[.026,.081]],16),steel,lamp);
        oleo.addOwned(axis([[.011,.09],[-.006,.06],[-.01,0]],16),"#fff5d4",lamp);
      }
    }
    const damper=shock(oleo,r,reach);
    const leg=finish(pivot,damper.geometry,metal,"Oleo, torque links and drag brace");
    const carrier=place(root,[x,r,z],axles.length*2+" wheel bogie");
    const beam=model();
    beam.box(steel,[0,0,0],.44+axles[axles.length-1]*2,.31,.32);
    for(const x of axles)beam.box("#617182",[x,.13,0],.34,.15,.37);
    finish(carrier,beam.finish(),metal,"Axle beam");
    const noseWheels=nose ? finish(carrier,pair(r),metal,"Twin tires and hubs"):undefined;
    const first=next;
    if(!nose)next+=axles.length;
    return (motion:ReturnType<typeof gearMotion>,steer:number,distance:number,state?:Leg)=>{
      pivot.visible=carrier.visible=motion.travel<1;
      const fold=wing ? motion.wingFold:motion.fold;
      const angle=fold*Math.PI/2;
      if(wing)pivot.rotation.x=Math.sign(z)*angle;
      else pivot.rotation.z=nose ? -angle:angle;
      const length=reach-(nose ? .86:0)*fold;
      leg.scale.y=length/reach;
      const stroke=state?.extension??0;
      damper.slide(stroke);
      carrier.position.set(0,-length-stroke,0).applyQuaternion(pivot.quaternion).add(pivot.position);
      carrier.rotation.set(-(state?.roll??0),0,state?.tilt??0,"XZY");
      if(noseWheels){
        const nose=state?.axles[0];
        noseWheels.rotation.set(0,nose?.yaw??steer*(1-fold),(nose?.distance??distance)/r,"YXZ");
        return;
      }
      for(let i=0;i<axles.length;i++){
        // Only the aft body axle steers, opposite the nose in tight turns.
        const axle=state?.axles[i],yaw=axle?.yaw??(!wing && i===2 ? -.25*steer*(1-fold):0);
        pose.position.set(axles[i],0,0).applyQuaternion(carrier.quaternion).add(carrier.position);
        pose.rotation.set(0,yaw,(axle?.distance??distance)/r,"YXZ");
        pose.quaternion.premultiply(carrier.quaternion);
        pose.updateMatrix();
        main.setMatrixAt(first+i,pose.matrix);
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
    for(let i=0;i<legs.length;i++)legs[i](motion,steer,distance,state?.legs[i]);
    main.visible=down>0;
    main.instanceMatrix.needsUpdate=true;
  }
  update(1,0);
  return update;
}
