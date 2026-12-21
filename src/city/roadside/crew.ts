import type { Resident } from "../people";
import type { Point } from "../plan";
import type { Encounter } from "../sidewalks";
import { clearAt, offset, seatedAt, walkTime, type Call } from "./dispatch";
import { faults } from "./faults";

export function atWork(call:Call) {
  return call.work>=walkTime && call.work<clearAt;
}

// Leave the passenger side of the patrol, round the parked car on the
// sidewalk and face its radiator. Reverse the walk before releasing traffic.
export function mechanic({site,unit,work}:Call):Resident {
  const returning=work>=clearAt;
  const t=returning ? walkTime+clearAt-work:Math.min(work,walkTime);
  let u=-7.9,v=-1.73,yaw=0;
  const front=site.shape.length/2+.43;
  if(t<2.1) u+=3.09*t/2.1;
  else if(t<4.2) {
    u=-4.81;
    v+=3.08*(t-2.1)/2.1;
    yaw=Math.PI/2;
  } else {
    u=-4.81+(front+4.81)*Math.min(1,(t-4.2)/4.2);
    v=1.35-1.08*Math.max(0,(t-8.4)/.6);
    if(t>8.4) yaw=-Math.PI/2;
    if(t===walkTime) yaw=-Math.PI+.34;
  }
  const walking=t<walkTime;
  return {...offset(site,u,v),height:v>1.25 ? .125:.02,id:3001+unit.id*15,
    facing:yaw+(site.dir<0 ? Math.PI:0)+(returning ? Math.PI:0),
    shirt:"#f8bf25",mechanic:true,walking,stridePhase:t*7.1,
    repairHeight:walking ? undefined:site.shape.height*.56};
}

export function crew(call:Call,eye:Point,appear:(p:Resident)=>void,say:(e:Encounter)=>void) {
  const {site,work,helped}=call;
  if(Math.hypot(site.x-eye.x,site.z-eye.z)>96) return;
  if(work>=0) appear(mechanic(call));
  if(work>=seatedAt) return;
  const id=site.id+9000;
  if(work>clearAt+1.1) {
    // Wait for the mechanic to pass, then go around the nose. The patrol
    // keeps the travel lane protected until the driver is in the seat.
    const t=(work-clearAt-1.1)/(seatedAt-clearAt-1.1)*3;
    const front=site.shape.length/2+.62;
    const u=t<1 ? .48+(front-.48)*t:t<2 ? front:front-(front-.12)*(t-2);
    const v=t<1 ? 1.94:t<2 ? 1.94-(t-1)*3.37:-1.43;
    const facing=(site.dir<0 ? Math.PI:0)+(t<1 ? 0:t<2 ? -Math.PI/2:Math.PI);
    appear({...offset(site,u,v),id,facing,walking:true,height:v>1.4 ? .125:.02,
      coffee:!!call.drink,drink:call.drink,stridePhase:t*14});
    return;
  }
  const owner=offset(site,.48,1.94);
  const near=Math.hypot(owner.x-eye.x,owner.z-eye.z)<5.5;
  const working=atWork(call),clear=work>=clearAt;
  appear({...owner,walking:false,facing:near ? Math.atan2(eye.z-owner.z,eye.x-owner.x):
    Math.atan2(-site.dir,site.dir),id,phone:work<0 && !call.drink,
    coffee:!!call.drink,drink:call.drink,speaking:near && (!call.drink || Math.sin(call.elapsed)>.4)});
  if(!near) return;
  const name=["Mina","Luis","Harper","Imani","Kit"][site.id%5];
  const fault=faults[site.fault];
  const [line,action]=clear ? ["We're good to go. Thanks for stopping!","Say goodbye"]:
    helped ? [fault.progress,"Check progress"]:
    working ? [fault.issue,fault.action]:
    work<0 ? [fault.waiting,"Check on driver"]:
    ["There's our mechanic. Give them a second to get set up.","Check on driver"];
  say({...owner,name,line,action,reply:"",aid:site.id,acceptsCoffee:!call.drink});
}

export function visit(call:Call,driver:Point,blocked:(x:number,z:number,height:number,r:number)=>boolean) {
  const bay=offset(call.site,9,0);
  if(Math.hypot(driver.x-bay.x,driver.z-bay.z)>3.5) return;
  for(const [u,v] of [[3.62,3.1],[3.03,3.62],[2.7,2.85],[3.8,4.1]]) {
    const p=offset(call.site,u,v);
    if(!blocked(p.x,p.z,0,.39)) {
      const target=offset(call.site,1.08,1.48);
      return {...p,heading:Math.atan2(p.z-target.z,p.x-target.x),pitch:-.18};
    }
  }
}
