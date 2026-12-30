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
  let hold=0,remaining=0;
  let alert:FrontAlert|undefined;
  function clear() {
    hold=remaining=0;
    alert=undefined;
  }

  // Predict the swept nose in the current rear-axle turn, and test each
  // person's position at the same instant. Limit sight to the live nearby
  // population. Static buildings and walls mask the line to the chest.
  function conflict(street:Street,trace:SightLine,x:number,z:number,h:number,speed:number,k:number,grip:number) {
    if(!street.people.length)return;
    const c=Math.cos(h),s=Math.sin(h),floor=street.height??0;
    const braking=1.05+.22*speed+speed*speed/(2*(truck ? 5.2:5.7)*grip);
    const reach=Math.min(23,Math.max(braking+1.4,1.55*speed,remaining,hold>0 ? 3.5:0));
    // Include the stopping distance itself. Otherwise a sample just
    // beyond that point can turn a braking decision into a warning.
    const count=Math.ceil(braking/.32),stride=braking/count;
    const crossingReach=Math.min(23,Math.max(reach,2.15*speed));
    let warning=false;
    for(const p of street.people) {
      const dx=p.x-x,dz=p.z-z;
      const ahead=-dx*c-dz*s,side=dz*c-dx*s;
      const height=p.height??0;
      if(ahead<probe || Math.abs(height-floor)>1.2)continue;
      const pace=p.walking ? (p.running ? 2.65:1.3):0;
      if(Math.hypot(dx,dz)>crossingReach+probe+1.6+pace*1.6)continue;
      const facing=(p.facing??h)-h;
      const vx=-pace*Math.cos(facing),vz=pace*Math.sin(facing);
      const across=Math.abs(vz)>Math.abs(vx);
      const range=across ? crossingReach:reach;
      const last=Math.ceil(range/stride);
      // Once held, require the pedestrian to actually clear the lane.
      const waiting=hold>0 && speed<minimum;
      for(let i=0;i<=last;i++) {
        const d=Math.min(range,i*stride);
        const arrival=waiting ? 0:d/speed;
        const t=Math.min(1.6,arrival);
        const yaw=k*d,sn=Math.sin(yaw),cs=Math.cos(yaw);
        const forward=(k ? sn/k:d)+arm*cs-rear;
        const left=(k ? (cs-1)/k:0)-arm*sn;
        const u=ahead+vx*t-forward,v=side+vz*t-left;
        // Include the 1.2 m contact radius, the walker and a small margin.
        // Under braking the predicted stopping distance shrinks much
        // faster than the distance to a crossing. Keep checking the
        // remaining path for someone who is physically still in the lane.
        const occupied=d<=remaining && hold>0 && (ahead-forward)**2+(side-left)**2<=1.6**2;
        if(!occupied && u*u+v*v>1.6*1.6){
          // A crossing walker can hesitate for half a second. Give the
          // driver an amber cue for a narrow miss. Keep testing the real
          // trajectory so a later sample can still demand braking.
          if(across && !warning && !hold && arrival>.05){
            const delayed=Math.max(0,arrival-.55);
            const du=ahead+vx*delayed-forward,dv=side+vz*delayed-left;
            if(du*du+dv*dv<=1.6**2){
              if(trace(x,floor+1,z,p.x,height+1,p.z)<1)break;
              warning=true;
            }
          }
          continue;
        }
        if(trace(x,floor+1,z,p.x,height+1,p.z)<1)break;
        if(occupied || waiting || i<=count){
          remaining=Math.max(remaining,braking+1.4);
          return "Brake";
        }
        warning=true;
        break;
      }
    }
    return warning ? "Ahead":undefined;
  }

  function update(street:Street|undefined,trace:SightLine|undefined,dt:number,x:number,z:number,h:number,
    forward:boolean,speed:number,curvature:number,grip:number) {
    // At most 25 mph. Keep the brake applied as speed falls below
    // the activation threshold if someone is still crossing the nose.
    if(!forward || !street || !trace || (!hold && (speed<minimum || speed>25*.44704))) {
      clear();
      return;
    }
    remaining=Math.max(0,remaining-speed*dt);
    const next=conflict(street,trace,x,z,h,speed,curvature,grip);
    // Keep pressure through a brief loss of sight. The power cut also
    // requires fresh throttle before the car can accelerate again.
    hold=next==="Brake" ? .45:Math.max(0,hold-dt);
    if(!hold)remaining=0;
    alert=hold ? "Brake":next;
    return alert;
  }
  return {update,clear,get alert(){return alert;}};
}
