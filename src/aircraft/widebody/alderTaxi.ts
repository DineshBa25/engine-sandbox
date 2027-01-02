import {release18,southPath,standArc,standPath,tugHome,wideStand} from "../alderStand";
import {length,noseGear} from "./dimensions";
import {pivot} from "./taxiPath";

export const standStop=standArc+wideStand.stop-wideStand.radius+noseGear-pivot;
export const pushStop=standStop+wideStand.backtrack;
type Pose={u:number;v:number;yaw:number};
const halfTurn=Math.PI/2;

// Rejoin from the pilot's actual position. Blend lateral displacement
// and track error out before the first bend or the final parking mark.
export function joinStand({u,v,yaw}:Pose,speed:number){
  const {radius:r,x}=wideStand;
  const tangent=x+r;
  if(speed>10 || v> -600)return;
  let start:number,end:number;
  if(v>=tangent){
    start=tangent-v;
    if(speed**2>4.5**2-.9*start)return;
    end=Math.min(start+120,0);
  }else if(u<r){
    // A handoff in the bend may resume along the same arc.
    start=r*Math.atan2(tangent-v,r-u);
    end=standArc;
    if(speed>4.6)return;
  }else{
    start=standArc+u-r;
    end=standStop;
    if(speed>4.6 || speed**2>.96*(end-start))return;
  }
  const ref=standPath(start);
  const offset=(u-ref.u)*Math.cos(ref.yaw)-(v-ref.v)*Math.sin(ref.yaw);
  const error=yaw-ref.yaw;
  if(Math.abs(offset)>(start<0 ? 9:2) || Math.cos(error)<.995 || start>=standStop-.05)return;
  const slope=-Math.tan(error),length=end-start;
  // Reject a late join requiring more curvature than the nose wheels
  // can provide. The main gear arc already uses some steering authority.
  const radius=start>=0 && start<standArc ? 160:50;
  if(length<Math.sqrt(6*radius*Math.abs(offset))+4*radius*Math.abs(slope))return;
  function pose(d:number){
    const p=standPath(d);
    if(d>=end)return p;
    const t=(d-start)/length,a=1-t;
    const shift=a*a*(offset*(1+2*t)+slope*length*t);
    const gradient=a*(slope*(1-3*t)-6*offset*t/length);
    const along=d>=0 && d<standArc ? 1-shift/r:1;
    return {u:p.u+shift*Math.cos(p.yaw),v:p.v-shift*Math.sin(p.yaw),
      yaw:p.yaw-Math.atan2(gradient,along)};
  }
  return {label:"Taxi D to W1",start,pose,phase:"inbound" as const};
}

export function onStand({u,v,yaw}:Pose){
  return Math.abs(u-(wideStand.stop+noseGear-pivot))<.3 &&
    Math.abs(v-wideStand.x)<.4 && Math.cos(yaw+halfTurn)>.99999;
}

// Stop the tail three metres before the solid runway holding bar.
export const tailHold=wideStand.stop+noseGear-length-wideStand.hold-3;
const wheelbase=pivot-noseGear;
const turnRadius=12;
const lead=wideStand.x-release18-wheelbase-turnRadius;
const bend=halfTurn*turnRadius;
const returnLength=lead+bend+tugHome-turnRadius;
// Ease away from the nose gear and stop in the box. The cubic easing
// peaks at 1.5 times the average speed, just under 6.6 m/s.
export const tugClearTime=Math.ceil(returnLength/4.35),hookTime=12;

// Preserve the pilot's original pose and yaw revolution on coupling.
// Take out a small manual parking error before reaching the bend.
export function pushFromStand(start:Pose){
  const p=southPath(standStop),turn=Math.round((start.yaw-p.yaw)/(2*Math.PI))*2*Math.PI;
  const du=start.u-p.u,dv=start.v-p.v,angle=start.yaw-p.yaw-turn;
  return (distance:number)=>{
    const pose=southPath(standStop-distance);
    const t=Math.min(1,distance/36),blend=(1-t)**2*(1+2*t);
    return {u:pose.u+blend*du,v:pose.v+blend*dv,yaw:pose.yaw+turn+blend*angle};
  };
}

// The drawbar pivots at the nose gear. After release the tug drives
// straight, turns onto D, then returns to the same marked equipment box.
export function tractorPose(s:Pose & {phase:string;steering:number;tow:number;distance:number}){
  if(s.phase==="release"){
    const d=s.tow*returnLength,a=Math.min(halfTurn,Math.max(0,(d-lead)/turnRadius));
    return {u:turnRadius*(1-Math.cos(a))+Math.max(0,d-lead-bend),
      v:wideStand.x-turnRadius+Math.min(0,d-lead)+turnRadius*Math.sin(a),
      yaw:-Math.PI+a,roll:d-pushStop,steer:a>0 && a<halfTurn ? .24:0};
  }
  if(s.tow>=1)return {u:tugHome,v:wideStand.x,yaw:-halfTurn,roll:0,steer:0};
  const u=s.u-wheelbase*Math.sin(s.yaw),v=s.v-wheelbase*Math.cos(s.yaw);
  return {u:u+(tugHome-u)*s.tow,v:v+(wideStand.x-v)*s.tow,
    yaw:s.yaw+s.steering,roll:(tugHome-wideStand.stop)*s.tow-s.distance,steer:0};
}
