import type { Resident } from "../people";
import type { Pose } from "../plan";
import { floor, rows, seatBase, seatZ } from "./coach";
import { arrival, curb, doorX, neighborId, stops, type Bus } from "./line";

const riders=[0,1,2,3,5];
export function passengers(buses:Bus[],eye:Pose,appear:(person:Resident)=>void,speaker?:number) {
  if(eye.height>78) return;
  for(const [i,s] of stops.entries()) {
    if(Math.hypot(eye.x-s.x,eye.z-s.z)>93) continue;
    for(const j of [0,1]) appear({...s.point(.14+1.29*j,12.154),id:98200+i*2+j,
      height:.16,seated:true,walking:false,facing:s.heading-Math.PI/2,coffee:j===0,phone:j===1});
  }
  for(const bus of buses) {
    if(Math.hypot(eye.x-bus.x,eye.z-bus.z)>92) continue;
    const {heading:facing}=bus;
    const c=Math.cos(facing),s=Math.sin(facing);
    const pos=(u:number,v:number)=>({x:bus.x+c*u-s*v,z:bus.z+s*u+c*v});
    const first=neighborId(bus);
    appear({...pos(3.016,-.65),height:floor,id:first+8,facing,seated:true,walking:false,shirt:"#2c4875"});
    for(const j of riders) {
      const x=rows[j],id=first+j;
      const side=j===0 || j===1 || j===5 ? 1:-1;
      appear({...pos(x,side*seatZ),id,height:floor+seatBase(x),facing,seated:true,walking:false,
        coffee:j===3,phone:j===1 || j===2,speaking:speaker===id,look:speaker===id ? -.78:undefined});
    }

    // One regular gets off and a new one takes their place. Identity is
    // derived from the route leg so it survives a car/plane handoff.
    const {stop,here}=arrival(bus);
    const time=here ? bus.bus.elapsed:0;
    const index=stops.indexOf(stop);
    const rider=98300+bus.bus.unit*10;
    const slot=(i:number)=>rider+(i+stops.length)%stops.length;
    const seated=(id:number)=>appear({...pos(.27,-seatZ),id,height:floor,facing,walking:false,seated:true});
    if(time<1.1) seated(slot(index-1));
    else if(time>9.22) seated(slot(index));
    if(!here) continue;
    // Waypoints run along the aisle first, then out through the fully open door.
    function walk(t:number,id:number,boarding:boolean) {
      const path=[[.27,-.8],[.44,.045],[doorX,.045],[doorX,1.22],[doorX,2.71],[doorX+(boarding ? -1.81:1.81),4.82]];
      for(let i=1;i<path.length;i++) {
        const [u,v]=path[i-1],du=path[i][0]-u,dv=path[i][1]-v;
        const length=Math.hypot(du,dv);
        if(t>length) {t-=length;continue;}
        const z=v+dv*t/length;
        appear({...pos(u+du*t/length,z),id,walking:true,sheltered:true,
          facing:facing+Math.atan2(dv,du)+(boarding ? Math.PI:0),
          height:floor-(floor-.125)*Math.min(1,Math.max(0,(z+curb-7.46)*1.6))});
        return;
      }
    }
    if(time>=1.1) walk((time-1.1)*1.72,slot(index-1),false);
    if(time<=9.22) walk((9.22-time)*1.72,slot(index),true);
  }
}
