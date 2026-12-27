import { fuelPad as pad, station } from "./fuel";
import type { Pose } from "./plan";
import type { WheelStations } from "./weather/shelter";

export type JointHit={side:number;front:boolean;steel:boolean;speed:number;delay:number};
export type WheelPath={u:number;v:number;continuous:boolean};
export type ApronContact={concrete:number;hits:JointHit[];wheels:WheelPath[]};

// Max 100 ms of travel. Sweep the leading and trailing wheels across
// both lips of each drain so even fast passes catch the narrow slots.
export function forecourtRide(axles:WheelStations) {
  const wheels=[axles.front,axles.rear].flatMap((x,i)=>[-1,1].map(side=>({
    x,z:side*axles.half,side,front:i===0,u:0,v:0,continuous:false,
  })));
  const state:ApronContact={concrete:0,hits:[],wheels};
  let ready=false;
  return (driver:Pose,dt:number,speed:number)=>{
    const x=driver.x-station.x,z=driver.z-station.z;
    if(Math.abs(x)>19 || Math.abs(z)>18 || driver.height>1) {
      ready=false;
      return;
    }
    const c=Math.cos(driver.heading),s=Math.sin(driver.heading);
    state.concrete=state.hits.length=0;
    for(const w of wheels) {
      const u=x+c*w.x-s*w.z,v=z+s*w.x+c*w.z;
      if(Math.abs(u)<pad.halfX && Math.abs(v)<pad.halfZ)state.concrete+=.25;
      const du=u-w.u,dv=v-w.v;
      const distance=du*du+dv*dv;
      // Ignore spawn, warp, parked suspension movement and teleports.
      w.continuous=ready && distance<(.28+Math.min(.1,dt)*speed*1.6)**2;
      if(w.continuous && dt>0 && speed>.25) {
        const cross=(a:number,da:number,b:number,db:number,line:number,limit:number,steel=false)=>{
          if((a<line)===(a+da<line))return;
          const t=(line-a)/da;
          if(Math.abs(b+t*db)>limit)return;
          const normal=Math.abs(da)/Math.min(.1,dt);
          if(normal>.25)state.hits.push({side:w.side,front:w.front,steel,
            speed:Math.min(normal,speed),delay:t*Math.min(.036,dt)});
        };
        for(const end of [-pad.halfX,pad.halfX]) {
          cross(w.u,du,w.v,dv,end-pad.grate,pad.end,true);
          cross(w.u,du,w.v,dv,end+pad.grate,pad.end,true);
        }
        for(let i=-2;i<=2;i++) {
          cross(w.u,du,w.v,dv,i*pad.jointX,pad.halfZ);
          cross(w.v,dv,w.u,du,i*pad.jointZ,pad.halfX-pad.grate);
        }
      }
      w.u=u;
      w.v=v;
    }
    ready=true;
    return state;
  };
}
