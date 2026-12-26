import type { Point } from "../../city/plan";
import type { Resident } from "../../city/people";
import type { RoadModel } from "../../city/fleet/specs";

type Walker=Point & Partial<Pick<Resident,"height"|"walking"|"running"|"facing">>;
type Street={height?:number; people:readonly Walker[]};
type SightLine=(x:number,y:number,z:number,ex:number,ey:number,ez:number)=>number;
export type FrontAlert="Ahead"|"Brake";

// The reference cars share the city's front contact circle. Its centre
// differs between the truck chassis and the centred Integra body. Distances
// below are metres in the road frame, including the rear axle offset.
export function pedestrianBrake(model:RoadModel,rear:number) {
  const truck=model==="sierra";
  const probe=truck ? 1:1.45;
  const arm=rear+probe;
  const minimum=(truck ? 5:3)*.44704;
  let hold=0;
  let alert:FrontAlert|undefined;
  function clear() {
    hold=0;
    alert=undefined;
  }

  // Predict the swept nose in the current rear-axle turn, and test each
  // person's position at the same instant. Limit sight to the live nearby
  // population. Static buildings and walls mask the line to the chest.
  function conflict(street:Street,trace:SightLine,x:number,z:number,h:number,speed:number,k:number,grip:number) {
    if(!street.people.length)return;
    const c=Math.cos(h),s=Math.sin(h),floor=street.height??0;
    const braking=1.05+.22*speed+speed*speed/(2*(truck ? 5.2:5.7)*grip);
    const reach=Math.min(10,Math.max(braking+1.4,1.55*speed,hold>0 ? 3.5:0));
    // Include the stopping distance itself. Otherwise a sample just
    // beyond that point can turn a braking decision into a warning.
    const count=Math.ceil(braking/.32),stride=braking/count;
    const last=Math.ceil(reach/stride);
    let warning=false;
    for(const p of street.people) {
      const dx=p.x-x,dz=p.z-z;
      const ahead=-dx*c-dz*s,side=dz*c-dx*s;
      const height=p.height??0;
      if(ahead<probe || Math.abs(height-floor)>1.2)continue;
      const pace=p.walking ? (p.running ? 2.65:1.3):0;
      const facing=(p.facing??h)-h;
      const vx=-pace*Math.cos(facing),vz=pace*Math.sin(facing);
      // Once held, require the pedestrian to actually clear the lane.
      const waiting=hold>0 && speed<minimum;
      for(let i=0;i<=last;i++) {
        const d=Math.min(reach,i*stride);
        const t=waiting ? 0:Math.min(1.6,d/speed);
        const yaw=k*d,sn=Math.sin(yaw),cs=Math.cos(yaw);
        const forward=(k ? sn/k:d)+arm*cs-rear;
        const left=(k ? (cs-1)/k:0)-arm*sn;
        const u=ahead+vx*t-forward,v=side+vz*t-left;
        // Include the 1.2 m contact radius, the walker and a small margin.
        if(u*u+v*v>1.6*1.6)continue;
        if(trace(x,floor+1,z,p.x,height+1,p.z)<1)break;
        if(waiting || i<=count)return "Brake";
        warning=true;
        break;
      }
    }
    return warning ? "Ahead":undefined;
  }

  function update(street:Street|undefined,trace:SightLine|undefined,dt:number,x:number,z:number,h:number,
    forward:boolean,speed:number,curvature:number,grip:number) {
    // At most 25 mph. The nearby collision list only extends to 11 m.
    if(!forward || !street || !trace || (!hold && (speed<minimum || speed>25*.44704))) {
      clear();
      return;
    }
    const next=conflict(street,trace,x,z,h,speed,curvature,grip);
    // Keep pressure through a brief loss of sight. The power cut also
    // requires fresh throttle before the car can accelerate again.
    hold=next==="Brake" ? .45:Math.max(0,hold-dt);
    alert=hold ? "Brake":next;
    return alert;
  }
  return {update,clear,get alert(){return alert;}};
}
