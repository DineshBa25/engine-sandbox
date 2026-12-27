import * as T from "three";
import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {silver,steel,type V} from "./shape";

type Builder=ReturnType<typeof model>;
const rail="#697c8a",cheek="#8194a1",pin="#384553";

// The main leaf carries two slotted cheeks. A roller on the aft leaf
// follows their curved slots. Build the channels from that leaf's actual
// transform, including the swept hinge. All parts batch with their leaf.
export function aftTrack(fixed:Builder,moving:Builder,lower:(u:number)=>V,
  pose:(extension:number)=>T.Matrix4){
  const a=lower(.863),b=lower(.89),c=lower(.931),d=lower(.956);
  const x=c[0]+.011,y=Math.min(a[1],c[1])-.049,z=c[2];
  const roller=new T.Vector3(x,y,z);
  const path=[0,.25,.5,.75,1].map(t=>roller.clone().applyMatrix4(pose(t)));
  const start=path[0],end=path[path.length-1];
  // Offset perpendicular to travel, including at the closed ends.
  // A vertical gap alone pinches the roller where the inboard slot dives.
  const stations=path.map((point,i)=>{
    const next=path[Math.min(i+1,path.length-1)],prev=path[Math.max(0,i-1)];
    const tangent=next.clone().sub(prev).normalize();
    if(point===start || point===end)point=point.clone().addScaledVector(tangent,point===start ? -.016:.016);
    return {point,tangent};
  });
  const plate=(builder:Builder,colour:string,left:V,right:V,
    front:number,back:number,bottom:number,offset:number,width:number)=>{
    const faces=[-1,1].map(sign=>{
      const h=z+offset+sign*width/2;
      const p:V=[left[0],left[1]+.002,h],q:V=[right[0],right[1]+.002,h];
      const r:V=[back,bottom,h],s:V=[front,bottom,h];
      builder.faces(colour,[p,q,r,r,s,p]);
      return [p,q,r,s,p];
    });
    builder.addOwned(loft(faces),colour,[0,0,0]);
  };
  for(const side of [-1,1]){
    const center=side*.033;
    plate(fixed,cheek,a,b,a[0]+.028,start.x-.021,y-.026,center,.014);
    // Keep the slot open between the flanges so the axle can travel.
    for(const sign of [-1,1]){
      const rings=stations.map(({point:p,tangent:v})=>{
        const at=(d:number,h:number):V=>[p.x-sign*h*v.y,p.y+sign*h*v.x,z+center+d];
        return [at(-.007,.016),at(.007,.016),at(.007,.026),at(-.007,.026),at(-.007,.016)];
      });
      fixed.addOwned(loft(rings),rail,[0,0,0]);
    }
    for(const i of [0,stations.length-1]){
      const {point:p,tangent:v}=stations[i],offset=i ? .005:-.005;
      const stop=new T.BoxGeometry(.01,.052,.014).rotateZ(Math.atan2(v.y,v.x));
      fixed.addOwned(stop,rail,[p.x+offset*v.x,p.y+offset*v.y,z+center]);
    }
    moving.addOwned(new T.CylinderGeometry(.021,.021,.009,10).rotateX(Math.PI/2),
      silver,[x,y,z+side*.047]);
    moving.addOwned(new T.CylinderGeometry(.009,.009,.01,6).rotateX(Math.PI/2),
      pin,[x,y,z+side*.052]);
  }
  plate(moving,steel,c,d,x-.009,x+.012,y-.009,0,.041);
  moving.addOwned(new T.CylinderGeometry(.014,.014,.096,10).rotateX(Math.PI/2),pin,[x,y,z]);
  return roller;
}
