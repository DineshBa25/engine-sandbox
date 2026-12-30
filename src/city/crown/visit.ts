import { pier, type Point, type Pose } from "../plan";
import { wheel } from "../harbor/ride";

export const crown={x:-1055,z:-564,level:210,rail:22.4,core:8.6,lift:24.2};
export const courts=[-1,1].map(side=>({x:crown.x+15*side,z:crown.z+30,side}));
export const spray={jetStart:6.64,landing:3.74,row:1.85,surface:.495};
export const forecourt={x:crown.x,z:crown.z+34};
export const entryFloor=.13;
export const canopy={x:crown.x,z:forecourt.z-3.24,length:9.38,width:9.78,top:3.87};
export function underRoof(p:Pose){
  if(Math.abs(p.x-crown.x)>canopy.length/2)return false;
  return (p.height<canopy.top && Math.abs(p.z-canopy.z)<canopy.width/2) ||
    (Math.abs(p.x-crown.x)<1.54 && Math.abs(p.z-crown.z-crown.lift)<1.42 && p.height<=crown.level);
}
export const coffeeBar={x:crown.x-11.4,z:crown.z};
export function atCrown(p:Point) {
  return Math.abs(p.x-forecourt.x)<4.6 && p.z>crown.z+25.6 && p.z<crown.z+40;
}
export function overlook(a:number,r:number) {
  return {x:crown.x+Math.cos(a)*r,z:crown.z+Math.sin(a)*r};
}

export const stations=[
  {title:"Red Bridge",angle:.29,fov:11,target:{x:-705,z:-420,y:6}},
  {title:"Runway 36",angle:.56,fov:2.4,target:{x:-6,z:0,y:1}},
  {title:"Alder Eye",angle:-Math.PI/2,fov:7,target:{x:pier.x,z:pier.wheelZ,y:wheel.hub}},
  {title:"Bay ferry",angle:-1.04,fov:4,target:null},
];

export function scope(index:number,ferry:Point) {
  const station=stations[index];
  const pos=overlook(station.angle,crown.rail+.09);
  const target=station.target ?? {...ferry,y:2.5};
  const dx=pos.x-target.x,dz=pos.z-target.z;
  const h=target.y-crown.level-1.64;
  return {...pos,heading:Math.atan2(dz,dx),pitch:Math.atan2(h,Math.hypot(dx,dz)),
    distance:Math.hypot(h,dx,dz),fov:station.fov};
}

export type Run={started:number;down:boolean};
export const duration=15;
const smooth=(x:number)=>x*x*(3-2*x);
// Two seconds of constant acceleration, cruise, then the mirrored brake.
// The lift pauses for the sliding doors before anyone walks out.
export function liftAt(run:Run|undefined,seconds:number) {
  if(!run) return {height:entryFloor,open:1,done:true};
  const t=Math.max(0,seconds-run.started);
  const travel=duration-2, ramp=2.2;
  const u=Math.max(0,Math.min(travel,t-1));
  const a=Math.min(u,travel-u);
  const distance=(a<ramp ? a*a/(2*ramp):a-ramp*.5)/(travel-ramp);
  const up=u<travel*.5 ? distance:1-distance;
  const fraction=run.down ? 1-up:up;
  const open=smooth(Math.max(0,1-Math.min(t,Math.max(0,duration-t))));
  return {height:entryFloor+(crown.level-entryFloor)*fraction,open,done:t>=duration};
}

export type Visit={
  origin:Pose;
  run:Run;
  deck:boolean;
  lens?:number;
  returnTo?:Pose;
  zoom:boolean;
  distance?:number;
  descend?:boolean;
  pan?:{heading:number;pitch:number};
};
export function arrival(p:Pose) {
  Object.assign(p,{x:crown.x+8,z:crown.z+19.1,height:crown.level,heading:Math.PI+.56,pitch:-.31});
}
export function insideDeck(x:number,z:number) {
  const r=Math.hypot(x-crown.x,z-crown.z);
  if(r<crown.core+.45 || r>crown.rail-.48) return false;
  if(Math.abs(x-coffeeBar.x)<.92 && Math.abs(z-coffeeBar.z)<3.54) return false;
  for(const {angle} of stations) {
    const mount=overlook(angle,21.41);
    if(Math.hypot(x-mount.x,z-mount.z)<.63) return false;
  }
  return true;
}
