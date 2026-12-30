import * as T from "three";
import {farmRoad} from "../../city/aviation/farmGround";
import {edge,groundAt} from "../../city/highlands/route";
import {grooveContact,grooveStart,grooveEnd,highwaySlope} from "../../city/highlands/highway";
import {parkingY} from "../../city/parking/sites";
import {unitsPerMetre as scale,type RoadLayout} from "./layout";
import {bridgeJoint} from "./suspension";
import type {Chassis} from "./dynamics";

// Local -X is forward and +Z is left. The rigid body follows a damped
// plane through the four contacts. Each wheel still follows its own rut.
export function terrainRide(layout:RoadLayout,c:Chassis,paving?:(x:number,z:number,radius:number)=>number|undefined) {
  const f=layout.frontAxleX/scale,r=layout.rearAxleX/scale,w=layout.wheelCenterZ/scale;
  const rear=(layout.rearTrackHalf??layout.wheelCenterZ)/scale;
  const radius=layout.rollingRadius/scale;
  // The flat portion of the tread is narrower than the sidewalls. At an
  // oblique driveway approach one shoulder climbs before the centreline.
  const tread=radius*.24;
  const mid=(f+r)*.5;
  const lifts={fl:0,fr:0,rl:0,rr:0};
  const axis=new T.Vector3(),pt=new T.Vector3(),rotation=new T.Quaternion();
  const angles=new T.Euler(0,0,0,"ZXY");
  const height=()=>({value:0,rate:0});
  const pitch=height(),bank=height(),bounce=height();
  const grooves={left:0,right:0,alignment:0};
  const groundPlane={height:0,dx:0,dz:0,warp:0};
  const result={pitch:0,bank:0,height:0,grade:0,lifts,grooves,groundPlane};
  let previous=0,verticalSpeed=0;
  const limit=c.cg>.7 ? .151:.087;

  function spring(state:ReturnType<typeof height>,target:number,omega:number,t:number) {
    state.rate+=((target-state.value)*omega*omega-1.43*omega*state.rate)*t;
    state.value+=state.rate*t;
  }
  let x=0,z=0,cos=1,sin=0,reference=0;
  function contact(u:number,v:number) {
    return grooveContact(x+cos*u+sin*v,z+cos*v-sin*u,tread);
  }
  function sample(u:number,v:number) {
    const px=x+cos*u+sin*v,pz=z+cos*v-sin*u;
    const floor=parkingY(px,pz,reference);
    if(floor!==undefined)return floor;
    const base=farmRoad(px,pz)??(pz>=edge ? groundAt(px,pz):bridgeJoint(px,pz));
    if(!paving)return base;
    const dx=sin*tread,dz=cos*tread;
    return Math.max(base,paving(px,pz,radius)??base,
      paving(px+dx,pz+dz,radius)??base,paving(px-dx,pz-dz,radius)??base);
  }
  function lift(u:number,v:number) {
    pt.set(u,0,v).applyQuaternion(rotation);
    let offset=0;
    // Match the rotated contact points on steep, off-camber surfaces.
    for(let i=0;i<5;i++) {
      const next=(sample(pt.x+offset*axis.x,pt.z+offset*axis.z)-pt.y-result.height)/axis.y;
      if(Math.abs(next-offset)<.0005) return next;
      offset=next;
    }
    return offset;
  }
  return (px:number,pz:number,yaw:number,dt:number,reset=false,height=reset ? groundAt(px,pz):result.height)=>{
    reference=height;
    x=px;z=pz;cos=Math.cos(yaw);sin=Math.sin(yaw);
    if(z>=grooveStart-5 && z<grooveEnd+5) {
      const dx=highwaySlope(z);
      grooves.alignment=Math.abs(sin-cos*dx)/Math.hypot(1,dx);
      grooves.left=(contact(f,w)+contact(r,rear))*.5;
      grooves.right=(contact(f,-w)+contact(r,-rear))*.5;
    } else grooves.left=grooves.right=grooves.alignment=0;
    const fl=sample(f,w),fr=sample(f,-w),rl=sample(r,rear),rr=sample(r,-rear);
    const grade=(rl+rr-fl-fr)/2/(r-f);
    const slope=Math.atan(grade);
    const crossfall=(fl+rl-fr-rr)/(2*(w+rear));
    const camber=Math.atan(-crossfall);
    const average=(fl+fr+rl+rr)*.25;
    // Keep the actual ground under the axle midpoint separate from sprung
    // height. The corner residual detects a wheel climbing a kerb or rut.
    groundPlane.height=average;
    groundPlane.dx=grade;
    groundPlane.dz=crossfall;
    groundPlane.warp=Math.abs((fl-fr)*.5-w*crossfall);
    if(reset) {
      pitch.value=slope;bank.value=camber;
      pitch.rate=bank.rate=bounce.value=bounce.rate=verticalSpeed=0;
    } else if(dt>0) {
      const n=Math.ceil(dt*150),t=dt/n,omega=c.hz*Math.PI*2;
      // Excite the body with changes in the road's vertical velocity, not
      // absolute altitude: a constant uphill grade doesn't compress the car.
      const rise=(average-previous)/dt;
      bounce.rate+=verticalSpeed-rise;
      verticalSpeed=rise;
      for(let i=0;i<n;i++) {
        spring(pitch,slope,omega*1.26,t);
        spring(bank,camber,omega*1.14,t);
        spring(bounce,0,omega,t);
      }
    }
    previous=average;
    const clamp=T.MathUtils.clamp;
    bounce.value=clamp(bounce.value,-limit*.54,limit*.54);
    result.pitch=clamp(pitch.value,slope-.048,slope+.048);
    result.bank=clamp(bank.value,camber-.074,camber+.074);
    result.height=average+bounce.value-mid*Math.sin(result.pitch);
    result.grade=-Math.sin(slope);
    rotation.setFromEuler(angles.set(result.bank,0,result.pitch));
    axis.set(0,1,0).applyQuaternion(rotation);
    lifts.fl=lift(f,w);lifts.fr=lift(f,-w);lifts.rl=lift(r,rear);lifts.rr=lift(r,-rear);
    return result;
  };
}

export type WheelLifts=ReturnType<ReturnType<typeof terrainRide>>["lifts"];
export type GroundPlane=ReturnType<ReturnType<typeof terrainRide>>["groundPlane"];
