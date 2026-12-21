import * as T from "three";
import { bridges, halfRoad, river } from "../../city/plan";
import { unitsPerMetre as scale, type RoadLayout } from "./layout";
import type { Chassis } from "./dynamics";
import type { WheelLifts } from "./terrainRide";

export type Ride={pitch:number;roll:number;heave:number};

export function bridgeJoint(x:number,z:number) {
  const d=Math.min(Math.abs(x-river.north),Math.abs(x-river.south));
  if(d>.65 || !bridges.some(center=>Math.abs(z-center)<halfRoad)) return 0;
  return .012*(1+Math.cos(d*Math.PI/.65));
}

// Mount an unmodified hub (including its steering/spin axes) or solid
// axle on the road side of the suspension, regardless of model scale.
export function suspension(assembly:T.Group,hubs:T.Object3D[],layout:RoadLayout,c:Chassis) {
  const pivot=new T.Vector3((layout.frontAxleX+layout.rearAxleX)/2,
    layout.wheelCenterY-layout.rollingRadius+c.cg*scale,0);
  assembly.updateWorldMatrix(true,true);
  const inv=assembly.matrixWorld.clone().invert();
  const contacts=new Set(hubs.map(h=>h.parent!.userData.solidAxle ? h.parent!:h));
  const mounts=Array.from(contacts,part=>{
    const parent=part.parent!;
    const base=inv.clone().multiply(parent.matrixWorld);
    const local=base.clone().invert();
    const mount=new T.Group();
    mount.matrixAutoUpdate=false;
    parent.add(mount);
    mount.add(part);
    const axle=part.userData.solidAxle;
    return {base,local,mount,axle,front:axle ? axle==="front":part.position.x<0,left:part.position.z>0};
  });
  const springs=coilovers(assembly,layout);
  const inverse=new T.Matrix4(),road=new T.Matrix4();
  const flat={fl:0,fr:0,rl:0,rr:0};
  return (ride:Ride,lifts:WheelLifts=flat)=>{
    assembly.rotation.set(ride.roll,0,ride.pitch);
    assembly.position.copy(pivot).applyQuaternion(assembly.quaternion).negate().add(pivot);
    assembly.position.y+=ride.heave*scale;
    assembly.updateMatrix();
    inverse.copy(assembly.matrix).invert();
    for(const contact of mounts) {
      const left=scale*(contact.front ? lifts.fl:lifts.rl);
      const right=scale*(contact.front ? lifts.fr:lifts.rr);
      if(contact.axle) {
        // The pickup's differential and both hubs move as a rigid unit.
        const angle=Math.asin(T.MathUtils.clamp((right-left)/(2*layout.wheelCenterZ),-.99,.99));
        const y=layout.wheelCenterY;
        road.makeRotationX(angle).setPosition(0,(left+right)*.5+y*(1-Math.cos(angle)),-y*Math.sin(angle));
      } else road.makeTranslation(0,contact.left ? left:right,0);
      contact.mount.matrix.copy(contact.local).multiply(inverse).multiply(road).multiply(contact.base);
      contact.mount.matrixWorldNeedsUpdate=true;
    }
    return springs(inverse,lifts);
  };
}

function coilovers(parent:T.Group,layout:RoadLayout) {
  const finish=(color:string)=>new T.MeshStandardMaterial({color,metalness:.6,roughness:.37});
  const steel=finish("#a8afbd"),shock=finish("#394250"),spring=finish("#a64521");
  const points=Array.from({length:97},(_,i)=>{
    const t=i/96,phase=12*Math.PI*t;
    return new T.Vector3(.061*Math.cos(phase),t,.061*Math.sin(phase));
  });
  const coil=new T.TubeGeometry(new T.CatmullRomCurve3(points),96,.009,6);
  const piston=new T.CylinderGeometry(.018,.018,.216,12);
  const sleeve=new T.CylinderGeometry(.036,.036,.213,14);
  const mount=new T.CylinderGeometry(.078,.078,.015,18);
  const travel:WheelLifts={fl:0,fr:0,rl:0,rr:0};
  const struts:{strut:T.Group;rod:T.Mesh;body:T.Mesh;seat:T.Mesh;wire:T.Mesh;cap:T.Mesh;top:T.Vector3;bottom:T.Vector3;
    key:keyof WheelLifts;rest:number}[]=[];
  for(const x of [layout.frontAxleX,layout.rearAxleX]) for(const sign of [-1,1]) {
    const strut=new T.Group();
    strut.name="Coilover";
    strut.scale.setScalar(scale);
    const track=x===layout.frontAxleX ? layout.wheelCenterZ : layout.rearTrackHalf??layout.wheelCenterZ;
    const bottom=new T.Vector3(x,layout.wheelCenterY-.055*scale,sign*(track-.205*scale));
    const top=bottom.clone().add(new T.Vector3(0,.371*scale,-sign*.038*scale));
    const rod=new T.Mesh(piston,steel),body=new T.Mesh(sleeve,shock),wire=new T.Mesh(coil,spring);
    wire.name="Spring";
    const cap=new T.Mesh(mount,steel),seat=new T.Mesh(mount,shock);
    strut.add(rod,body,cap,seat,wire);
    parent.add(strut);
    const key=x===layout.frontAxleX ? sign>0 ? "fl":"fr":sign>0 ? "rl":"rr";
    struts.push({strut,rod,body,seat,wire,cap,top,bottom,key,rest:top.distanceTo(bottom)/scale});
  }
  const axis=new T.Vector3(0,1,0),direction=new T.Vector3();
  return (inverse:T.Matrix4,lifts:WheelLifts)=>{
    for(const {strut,rod,body,seat,wire,cap,top,bottom,key,rest} of struts) {
      strut.position.copy(bottom);
      strut.position.y+=scale*lifts[key];
      strut.position.applyMatrix4(inverse);
      direction.subVectors(top,strut.position);
      const length=direction.length()/scale;
      strut.quaternion.setFromUnitVectors(axis,direction.normalize());
      cap.position.y=length;
      // Keep both halves engaged at full droop and clear of the cap in bump.
      const sleeveLength=Math.min(.213,length*.88);
      body.scale.y=sleeveLength/.213;
      body.position.y=sleeveLength*.5;
      rod.scale.y=(length-sleeveLength*.75)/.216;
      rod.position.y=(length+sleeveLength*.75)*.5;
      seat.position.y=wire.position.y=Math.min(.09,length*.48);
      wire.scale.y=length-wire.position.y;
      travel[key]=rest-length;
    }
    return travel;
  };
}
