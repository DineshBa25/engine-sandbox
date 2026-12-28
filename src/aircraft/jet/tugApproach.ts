import {serviceBay} from "../gannet";
import {tugBay} from "../taxiways";
import {clamp} from "./engines";
import type {Jet} from "./flight";
import type {Tug} from "./pushback";
import {noseStation} from "./taxi";

export const rearAxle=5.402,frontAxle=8.376;
const runIn=3.8,arm=7;

// Drive the rear axle through an S bend from the bay to a point ahead
// of the real tow pin. Both endpoint tangents are straight. The tractor
// then reverses down the last 3.8 m at coupling speed.
function path(s:Jet,u:number){
  const a=1-u,cos=Math.cos(s.heading),sin=Math.sin(s.heading);
  const ahead=rearAxle+runIn-noseStation;
  const bay=s.tug?.b2 ? serviceBay:tugBay;
  // Initial direction out of the equipment box, then tangent to the pin.
  const fx=bay===serviceBay ? 1:0,fz=bay===serviceBay ? 0:-1;
  const x0=bay.x+fx*rearAxle,z0=bay.z+fz*rearAxle;
  const x3=s.x-ahead*cos,z3=s.z-ahead*sin;
  const x2=x3+arm*cos,z2=z3+arm*sin;
  const x=x0+3*a*a*u*arm*fx+a*u*u*3*(x2-x0)+u*u*u*(x3-x0);
  const z=z0+3*a*a*u*arm*fz+a*u*u*3*(z2-z0)+u*u*u*(z3-z0);
  const dx=3*a*a*arm*fx+6*a*u*(x2-x0-arm*fx)+3*u*u*(x3-x2);
  const dz=3*a*a*arm*fz+6*a*u*(z2-z0-arm*fz)+3*u*u*(z3-z2);
  return {x,z,angle:Math.atan2(-dz,-dx),rate:Math.hypot(dx,dz)};
}

export function approachTug(s:Jet,t:Tug,dt:number){
  if(t.phase==="wait"){
    // A switch at cutoff does not mean the fans have coasted down.
    if(s.engines.some(e=>e.n1>1 || e.n2>5))return;
    t.phase="approach";
  }
  if(t.phase==="approach"){
    const rate=path(s,t.progress).rate;
    const left=(1-t.progress)*rate;
    const speed=Math.min(1.55,Math.sqrt(.96*left),t.speed+.48*dt);
    t.progress=Math.min(1,t.progress+speed*dt/rate);
    const p=path(s,t.progress);
    const distance=Math.hypot(p.x-t.x+rearAxle*Math.cos(t.heading),p.z-t.z+rearAxle*Math.sin(t.heading));
    const yaw=Math.atan2(Math.sin(p.angle-t.heading),Math.cos(p.angle-t.heading));
    t.roll+=distance;
    t.speed=distance/dt;
    t.steer=Math.atan((frontAxle-rearAxle)*yaw/Math.max(distance,.00001));
    t.heading=p.angle;
    t.x=p.x+rearAxle*Math.cos(p.angle);
    t.z=p.z+rearAxle*Math.sin(p.angle);
    if(t.progress===1){
      t.phase="check";t.speed=0;t.wait=0;t.steer=0;t.progress=0;
    }
    return;
  }
  if(t.phase==="check"){
    t.wait+=dt;
    if(t.wait>=1.6){t.phase="couple";t.wait=0;}
    return;
  }
  if(t.phase==="couple"){
    const left=runIn-t.progress;
    const target=Math.min(.51,Math.sqrt(.6*left),.12+.54*left);
    t.speed+=clamp(target-t.speed,-.32*dt,.28*dt);
    const distance=Math.min(left,dt*t.speed);
    t.progress+=distance;t.roll-=distance;
    const station=noseStation-(runIn-t.progress);
    t.x=s.x+station*Math.cos(s.heading);
    t.z=s.z+station*Math.sin(s.heading);
    if(distance===left){t.phase="secure";t.speed=0;}
    return;
  }
  t.wait+=dt;
  if(t.wait>=3){t.wait=0;t.phase="ready";}
}
