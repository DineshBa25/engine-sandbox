import type {ParkingSpace} from "../fleet";
import type {Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {floorY,villa,worldPoint} from "./sites";
import type {KeyFob} from "./keys";

export const exhibits=[
  {u:-5,display:"bronco",paint:"#38867c",heading:2.58,stamp:"01    BRONCO",spec:"TRAIL SERIES   /   FOUR WHEEL DRIVE"},
  {u:8,display:"carrera",paint:"#cf2822",heading:.59,stamp:"02    911 CARRERA",spec:"REAR ENGINE   /   FLAT SIX"},
  {u:21,display:"mustang",paint:"#edab33",heading:2.61,stamp:"03    MUSTANG",spec:"GRAND TOURING   /   FASTBACK"},
] as const;
export const plinth={v:16,r:3.64,height:.177};
export const lounge={u:27.52,v:37,offset:3.17};
export const archiveBays=[4.64,13,21.36];

export function inExhibit(u:number,v:number,r:number) {
  if(exhibits.some(e=>Math.hypot(e.u-u,plinth.v-v)<plinth.r+.16+r))return true;
  if(v>4-r && v<5.42+r && archiveBays.some(x=>Math.abs(Math.abs(x-u)-3.32)<.365+r))return true;
  const dx=Math.abs(Math.abs(u-lounge.u)-lounge.offset);
  return dx<1.45+r && v>lounge.v-3.05-r;
}

export function turntables() {
  const drives=exhibits.map(e=>({
    e,spinning:false,car:{...worldPoint(villa,e.u,plinth.v),floor:floorY(villa,1)+plinth.height,
      display:e.display,paint:e.paint,heading:Number(e.heading)},
  }));
  let last=0;
  function animate(time:number) {
    const dt=Math.min(.12,Math.max(0,time-last));
    last=time;
    for(const d of drives)if(d.spinning)d.car.heading=(d.car.heading+.29*dt)%(2*Math.PI);
  }
  function prompt(p:Pose,loan?:KeyFob):Encounter|undefined {
    if(Math.abs(p.height-floorY(villa,1))>.26)return;
    for(const d of drives) {
      const {car,e}=d;
      if(Math.hypot(p.x-car.x,p.z-car.z)>plinth.r+1.86)continue;
      if(e===loan)return {x:car.x,z:car.z,name:e.stamp,line:"Out on the road",action:"Check keys",reply:"Your car is in use. Press F to return."};
      return {x:car.x,z:car.z,name:e.stamp,line:e.spec,fob:e,action:d.spinning ? "Stop turntable":"Rotate car",reply:"",
        use:()=>{
          d.spinning=!d.spinning;
          return d.spinning ? e.spec:"Turntable stopped";
        }};
    }
  }
  const cars:ParkingSpace[]=drives.map(d=>d.car);
  return {cars,animate,prompt};
}
