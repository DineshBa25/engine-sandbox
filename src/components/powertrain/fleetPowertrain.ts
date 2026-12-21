import * as T from "three";
import { box, line, type Point } from "./bodyGeometry";
import { assemble } from "./integra/assembly";
import { unitsPerMetre as scale, type RoadLayout } from "./layout";
import { engineLabel, testDrives } from "./testDrives";
import { outlets, sideExit } from "./exhaust";
import type { Model } from "../../city/fleet/specs";
import type { DrivetrainTelemetry } from "../../engine";
import type { pickupDriveline } from "./pickup/driveline";
import { sticks } from "./manual";
import { stickModel } from "./stickModel";

const metal=(color:number)=>new T.MeshStandardMaterial({color,metalness:.65,roughness:.35});
function shaft(parent:T.Group,m:T.Material,p:Point,r:number,length:number,transverse=false) {
  const part=new T.Mesh(new T.CylinderGeometry(r,r,length,24),m);
  part.position.set(...p);
  if(transverse) part.rotation.x=Math.PI/2;
  else part.rotation.z=-Math.PI/2;
  parent.add(part);
  return part;
}

// A schematic moving long block, in metres. The crank axis is local X;
// turn the entire transaxle across the car for front-drive powertrains.
export function fleetPowertrain(kind:Model,parent:T.Group,layout:RoadLayout,label:Parameters<typeof pickupDriveline>[5]) {
  const spec=testDrives[kind],rearEngine=kind==="carrera";
  const front=layout.frontAxleX/scale,rear=layout.rearAxleX/scale;
  const driven=spec.frontDrive ? front:rear;
  const center=rearEngine ? rear+.36:front+(spec.frontDrive ? -.13:.06);
  const level=spec.radius+.038;
  const z=spec.frontDrive ? .15:0;
  const motor=new T.Group(),frame=new T.Group(),exhaust=new T.Group();
  motor.name=engineLabel(spec);
  motor.position.set(center,level,z);
  motor.rotation.y=spec.frontDrive ? Math.PI/2:rearEngine ? Math.PI:0;
  parent.add(motor,frame,exhaust);
  label(motor,motor.name+(spec.turbo ? " TURBO":""),[motor],new T.Vector3(0,1.9,0));
  const gold=metal(0xcb903f),iron=metal(0x474e5b),alloy=metal(0xc7cacf);
  const steel=metal(0x828d9c),black=metal(0x1b232e),hot=metal(0xad6046);
  const bore=new T.MeshStandardMaterial({color:0x6aabcc,transparent:true,opacity:.21,depthWrite:false});
  const banks=spec.cylinders===4 ? 1:2,n=spec.cylinders/banks;
  // Opposed cylinders need separate throws 180 degrees apart. Stagger
  // their bores axially; V engines put two rods on one shared journal.
  const boxer=spec.layout==="Flat";
  const spacing=boxer ? .125:.103;
  const length=n*spacing+.09;
  const bankAngle=spec.layout ? Math.PI/2:banks===1 ? 0:spec.cylinders===8 ? Math.PI/4:Math.PI/6;
  const crank=new T.Group(),parts:{pin:T.Group;rod:T.Mesh;piston:T.Group;phase:number}[]=[];
  motor.add(crank);
  shaft(crank,iron,[0,0,0],.026,length+.105);
  shaft(crank,black,[-length*.5-.045,0,0],.087,.04);
  box(motor,iron,[0,-.098,0],[length,.082,.225],.025);
  const phases=n===3 ? [0,2,4].map(i=>i*Math.PI/3):banks===1 ? [0,Math.PI,Math.PI,0]:[0,.5*Math.PI,1.5*Math.PI,Math.PI];
  const station=(i:number)=>(i-(n-1)*.5)*spacing;
  const offset=(j:number)=>banks===1 ? 0:(j ? -1:1)*(boxer ? .031:.013);
  const phase=(i:number,j:number)=>phases[i]+(boxer ? j*Math.PI:0);
  for(let i=0;i<n;i++) for(let j=0;j<(boxer ? 2:1);j++) {
    const throwArm=new T.Group();
    throwArm.position.x=station(i)+(boxer ? offset(j):0);
    throwArm.rotation.x=phase(i,j);
    crank.add(throwArm);
    const width=boxer ? .035:.068;
    shaft(throwArm,gold,[0,.042,0],.018,width);
    for(const dx of [-width/2,width/2]) box(throwArm,steel,[dx,0,0],[.016,.132,.056],.012);
    assemble(throwArm);
  }
  const manifold=new T.Vector3();
  for(let j=0;j<banks;j++) {
    const bank=new T.Group();
    const sign=j ? -1:1;
    bank.position.x=offset(j);
    bank.rotation.x=bankAngle*sign;
    motor.add(bank);
    box(bank,iron,[0,.266,0],[length,.066,.163],.017);
    box(bank,black,[0,.318,0],[length-.018,.045,.153],.018);
    for(let i=0;i<n;i++) {
      const x=station(i);
      const sleeve=new T.Mesh(new T.CylinderGeometry(.047,.047,.165,20,1,true),bore);
      sleeve.position.set(x,.152,0);
      bank.add(sleeve);
      const piston=new T.Group(),pin=new T.Group();
      piston.name="Piston "+(j*n+i+1);
      piston.position.x=pin.position.x=x;
      const crown=new T.Mesh(new T.CylinderGeometry(.042,.042,.06,20),alloy);
      const ring=new T.Mesh(new T.CylinderGeometry(.043,.043,.009,20),iron);
      ring.position.y=.017;
      piston.add(crown,ring);
      const rod=box(pin,gold,[0,0,0],[.021,.149,.024],.006);
      bank.add(piston,pin);
      parts.push({pin,rod,piston,phase:phase(i,j)-bank.rotation.x});
      box(bank,steel,[x,.343,0],[.036,.016,.063],.006);
      line(bank,hot,[[x,.264,.078*sign],[x,.25,.153*sign],[x,.18,.198*sign],[0,.13,.21*sign]],.017);
    }
    assemble(bank);
    manifold.set(0,.13,.21*sign).applyQuaternion(bank.quaternion).add(bank.position);
    if(spec.turbo) {
      const turbo=new T.Mesh(new T.TorusGeometry(.061,.031,10,22),steel);
      turbo.position.copy(manifold);
      motor.add(turbo);
      shaft(motor,gold,manifold.toArray(),.034,.083,true);
    }
    const start=manifold.clone().applyQuaternion(motor.quaternion).add(motor.position);
    const outlet:Point=[center+(rearEngine ? .19:.28),spec.radius-.066,.22*sign];
    line(exhaust,hot,[start.toArray(),[start.x,start.y-.082,start.z],outlet],.031);
    if(j) line(exhaust,steel,[outlet,[outlet[0],outlet[1],.22]],.032);
  }
  assemble(crank);
  assemble(motor);
  const gear=new T.Group();
  gear.position.set(length/2+.194,0,0);
  motor.add(gear);
  shaft(gear,steel,[0,0,0],.134,.384);
  for(let i=-2;i<=2;i++) shaft(gear,i===-2 ? gold:iron,[i*.072,0,0],.15,.019);
  if(!spec.gears.length) shaft(gear,gold,[0,.095,.11],.092,.25);
  assemble(gear);
  const stick=sticks[kind] && stickModel(kind);
  if(stick) {
    stick.root.position.x=length/2;
    motor.add(stick.root);
    label(stick.root,sticks[kind]!.gears.length+"-SPEED MANUAL",[stick.root],new T.Vector3(0,-1,0));
  }
  label(gear,spec.gears.length ? spec.gears.length+"-SPEED":"HYBRID TRANSAXLE",[gear],new T.Vector3(0,-1,0));
  const axle=new T.Group(),prop=new T.Group();
  axle.position.set(driven,spec.radius,0);
  parent.add(axle,prop);
  shaft(axle,steel,[0,0,0],.128,.26,true);
  // These links cannot be merged into the stationary frame. Each outer
  // joint follows the suspended hub, even when the body is removed.
  const bearings=parent.children.filter(child=>child.name==="wheel");
  const links:{hub:T.Object3D;strut:T.Mesh;start:T.Vector3;end:T.Vector3}[]=[];
  function link(hub:T.Object3D,start:T.Vector3,end:T.Vector3,drive=false) {
    const strut=shaft(frame,drive ? iron:steel,[0,0,0],drive ? .039:.023,1);
    strut.name=drive ? "Half shaft":"Control arm";
    links.push({hub,strut,start,end});
  }
  for(const hub of bearings) {
    const {x,z}=hub.position,side=Math.sign(z);
    const joint=new T.Vector3(0,-.04,-side*.12);
    for(const offset of [-.2,.2]) link(hub,new T.Vector3(x+offset,.23,.44*side),joint);
    if(Math.abs(x-driven)<.001)
      link(hub,new T.Vector3(driven,spec.radius,side*.105),new T.Vector3(),true);
  }
  const inv=new T.Matrix4(),dir=new T.Vector3(),axis=new T.Vector3(0,1,0),tip=new T.Vector3();
  function articulate() {
    parent.updateWorldMatrix(true,false);
    inv.copy(parent.matrixWorld).invert();
    for(const {hub,strut,start,end} of links) {
      // Use the mount, not the spinning rim's orientation.
      hub.parent!.updateWorldMatrix(true,false);
      tip.copy(hub.position).add(end).applyMatrix4(hub.parent!.matrixWorld).applyMatrix4(inv);
      strut.position.lerpVectors(start,tip,.5);
      strut.scale.y=dir.subVectors(tip,start).length();
      strut.quaternion.setFromUnitVectors(axis,dir.normalize());
    }
  }
  for(const side of [-1,1]) {
    box(axle,gold,[0,.12,side*.084],[.09,.026,.034],.008);
    shaft(axle,black,[0,0,side*.147],.071,.095,true);
    line(frame,iron,[[front-.06,.23,.44*side],[rear+.09,.23,.44*side]],.047);
  }
  for(const x of [front,rear,(front+rear)/2]) box(frame,iron,[x,.23,0],[.12,.081,.94],.017);
  const output=gear.position.clone().applyQuaternion(motor.quaternion).add(motor.position);
  const path=axle.position.clone().sub(output);
  prop.position.lerpVectors(output,axle.position,.5);
  prop.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),path.clone().normalize());
  shaft(prop,iron,[0,0,0],.042,path.length());
  box(prop,alloy,[0,.039,0],[path.length(),.009,.013]);
  for(const part of [prop,axle,frame]) assemble(part);
  label(axle,spec.frontDrive ? "FRONT DRIVE":"REAR DIFFERENTIAL",[axle],new T.Vector3(0,.9,0));

  const h=spec.radius-.066;
  const inlet:Point=[center+(rearEngine ? .19:.28),h,.22];
  const muffler:Point=[rearEngine ? inlet[0]:rear+.36,h,.22];
  if(!rearEngine) {
    line(exhaust,steel,[inlet,[front+.56,h,.22],[rear-.3,h,.22],[rear,h+.22,.22],muffler],.033);
    shaft(exhaust,hot,[front+.77,h,.22],.078,.32);
    shaft(exhaust,alloy,[front+1.31,h,.22],.067,.43);
  }
  const silencer=box(exhaust,steel,muffler,[.231,.14,.59],.06);
  silencer.name="Muffler";
  label(silencer,"EXHAUST",[exhaust],new T.Vector3(0,-.87,0));
  for(const [x,y,z] of outlets[kind]) {
    const end:Point=[x,y,z];
    const neck:Point=sideExit(kind) ? [x,y,z+.19]:[x-.16,y,z];
    line(exhaust,steel,[muffler,neck,end],.031);
    shaft(exhaust,black,sideExit(kind) ? [x,y,z+.002]:[x-.002,y,z],.028,.003,sideExit(kind));
  }
  assemble(exhaust);
  const shell=[motor,exhaust,axle,prop,frame];
  return (state:DrivetrainTelemetry,dt:number,angular:number,shown:boolean)=>{
    // Internal detail is only submitted to WebGL while inspecting it.
    for(const part of shell) part.visible=shown;
    if(!shown) return;
    articulate();
    crank.rotation.x=state.crankAngle;
    for(const {phase,pin,piston,rod} of parts) {
      const t=state.crankAngle+phase,y=.042*Math.cos(t),z=.042*Math.sin(t);
      const dy=Math.sqrt(.149**2-z*z);
      piston.position.y=y+dy;
      pin.position.y=y+dy*.5;
      pin.position.z=z*.5;
      rod.rotation.x=Math.atan2(-z,dy);
    }
    axle.rotation.z+=angular*dt;
    gear.visible=!state.manual;
    stick?.update(state,angular,dt);
    prop.rotateX(angular*(state.manual ? sticks[kind]!.final:spec.final)*dt);
  };
}
