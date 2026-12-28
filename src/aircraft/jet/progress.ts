import {strip} from "../flight";
import {atBay,bay} from "../gannet";
import {cruiseHeight,intercept,topOfDescent} from "./crossing";
import {clamp} from "./engines";
import type {Jet} from "./flight";
import {harborTurn} from "./guidance";
import {homeRoute,homeStation,inlet,join,turn} from "./homeCourse";

type Point={x:number;z:number};
type Fix=Point & {name:string};

// Sample the departure bend from the map once. Measure back from the
// threshold, including the long S bend and the quarter circle onto 36.
export const outboundRoute=[
  [strip.start,0],
  ...Array.from({length:17},(_,i)=>{
    const t=i/16;
    return [bay.x+(harborTurn-bay.x)*(1-t)**2,-2100*t*t];
  }),
  [bay.x,bay.z]
];

function plan(path:number[][],fixes:Fix[]){
  let distance=0;
  const segments=path.slice(0,-1).map(([x,z],i)=>{
    const dx=path[i+1][0]-x,dz=path[i+1][1]-z;
    const length=Math.hypot(dx,dz);
    distance+=length;
    return {x,z,dx:dx/length,dz:dz/length,length,end:distance};
  });
  function project(p:Point){
    let error2=Infinity,remaining=0,dx=0,dz=0;
    for(const seg of segments){
      const x=p.x-seg.x,z=p.z-seg.z;
      const along=clamp(x*seg.dx+z*seg.dz,0,seg.length);
      const e=(x-along*seg.dx)**2+(z-along*seg.dz)**2;
      if(e>=error2)continue;
      error2=e;
      remaining=distance-seg.end+(seg.length-along);
      dx=seg.dx;dz=seg.dz;
    }
    return {remaining,error2,dx,dz};
  }
  return {project,fixes:fixes.map(f=>({...f,station:project(f).remaining}))};
}

export const crossings={
  outbound:plan(outboundRoute,[
    {name:"HARBOR",x:harborTurn,z:0},{name:"SOUND",x:bay.x,z:-2100},
    {name:"T/D",x:bay.x,z:bay.z+topOfDescent},{name:"INTC",x:bay.x,z:bay.z+intercept},
    {name:"RW09L",x:bay.x,z:bay.z}
  ]),
  home:plan(homeRoute,[
    {name:"SOUND",x:bay.x,z:bay.z},{name:"T/D",...homeStation(topOfDescent)},
    {name:"INTC",...homeStation(intercept)},{name:"INLET",x:inlet,z:-turn},
    {name:"RW36",x:strip.start,z:0}
  ])
};

// Independent of the CMD switches and simulation rate. Don't sequence a
// crossing solely because a missed approach happens to pass a waypoint.
export function routePosition(s:Jet){
  if(s.missed || !(s.gannet || s.returning) || !s.height || s.landingTime>=0 || s.failed || s.fd.flyover)return;
  const leg=s.fd.leg??s.leg;
  if(leg==="Go-around" || leg==="Harbor turn" || leg==="City" || leg==="Base turn" ||
    (s.gannet && leg==="Climb" && atBay(s)))return;
  const {fixes,project}=s.returning ? crossings.home:crossings.outbound;
  const {remaining,error2,dx,dz}=project(s);
  const heading=s.heading-s.slip;
  if(remaining<.01 || error2>1852**2 || -dx*Math.cos(heading)-dz*Math.sin(heading)<.5)return;
  const index=fixes.findIndex(f=>f.station<remaining);
  if(index<0)return;
  return {fixes,index,remaining,to:fixes[index],distance:remaining-fixes[index].station};
}
export type Position=NonNullable<ReturnType<typeof routePosition>>;

// Estimated true m/s and combined kg/h for this simulator's two-engine
// descent schedule. Idle deceleration is slower on the straight crossing.
// Gear and landing flap drag require power again on final.
function descent(d:number,home:boolean){
  if(d>31000)return [home ? 122:124,635];
  if(d>21000)return [home ? 105:108,650];
  if(d>17000)return [home ? 93:95,700];
  if(d>13300)return [86,1150];
  if(d>10600)return [80,1670];
  return [71,1820];
}

// Integrate through the remaining fixes. Blend measured speed and flow
// into the near leg only, so an idle descent never predicts idle to land.
export function forecast(s:Jet,p:Position){
  const horizontal=Math.sqrt(Math.max(0,s.speed**2-s.climb**2));
  const flow=s.engines[0].flow+s.engines[1].flow;
  const valid=horizontal>40 && !s.stalled && s.engines.every(e=>e.lit && e.enabled);
  const td=p.fixes.find(f=>f.name==="T/D")!.station;
  const climbEnd=Math.max(td,p.remaining-Math.max(0,cruiseHeight-s.height)/.116);
  let d=p.remaining,seconds=0,fuel=s.fuel;
  return p.fixes.slice(p.index).map(f=>{
    while(d>f.station){
      const length=Math.min(500,d-f.station);
      const mid=d-length/2;
      const [speed,burn]=mid>climbEnd ? [clamp(horizontal+(p.remaining-mid)*.0035,92,131),4410]:
        mid>td ? [132,1640]:descent(mid,s.returning);
      const live=clamp(1-(p.remaining-mid)/2200);
      // Westbound tailwind becomes a crosswind as the jet turns north.
      const along=s.returning ? clamp((mid-(join-strip.start))/turn): -1;
      const dt=length/Math.max(30,speed+(horizontal-speed)*live+s.windZ*along);
      seconds+=dt;
      fuel-=dt*(burn+(flow-burn)*live)/3600;
      d-=length;
    }
    return {name:f.name,nm:(p.remaining-f.station)/1852,seconds:valid ? seconds:undefined,
      fuel:valid ? Math.max(0,fuel):undefined};
  });
}
