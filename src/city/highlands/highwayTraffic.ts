import { lanes, junctions, reverseLane, ridgeJunction, tangent, type Junction, type Lane } from "../junctions";
import { medianOffset } from "../plan";
import type { Motorist } from "../mobility";
import type { RoadUser } from "../fleet/footprint";
import { center, groundAt } from "./route";
import { highwayOffset, passTurn, speedChange } from "./highway";

const start=ridgeJunction.z,step=2;
const radius=passTurn.radius,quarter=Math.PI*radius/2;

// Sample in survey order, in both directions. Integrate *each* lane so the
// inside car on a curve travels the same distance its wheels report.
function track(side:number) {
  const n=(passTurn.z-start)/step;
  const x=new Float64Array(n+1),s=new Float64Array(n+1),yaw=new Float64Array(n+1);
  for(let i=0;i<=n;i++) {
    const z=start+i*step;
    const offset=z<=start+tangent ? medianOffset:highwayOffset(z);
    x[i]=center(z)+side*offset;
    if(i)s[i]=s[i-1]+Math.hypot(step,x[i]-x[i-1]);
  }
  for(let i=1;i<n;i++)yaw[i]=Math.atan2(step*2,x[i+1]-x[i-1]);
  yaw[0]=yaw[n]=Math.PI/2;
  return {x,s,yaw,n,length:s[n]+quarter};
}
const ascent=track(-1),descent=track(1);

// Only ordinary motorists can take the pass. Keep this pair out of the
// rectangular street grid used for construction, transit and dispatch.
const apex:Junction={x:ridgeJunction.x,z:passTurn.z+radius,index:junctions.length,exits:[],signal:false,offset:0};
export const uphill:Lane={index:lanes.length,from:ridgeJunction,to:apex,dx:0,dz:1,
  length:ascent.length,offset:medianOffset,busy:false,pairedBay:false};
export const downhill:Lane={...uphill,index:lanes.length+1,from:apex,to:ridgeJunction,dz:-1,length:descent.length};
apex.exits.push(downhill);
export const trafficLanes=[...lanes,uphill,downhill];
const westview=[...ridgeJunction.exits,uphill];
export const trafficExits=(node:Junction)=>node===ridgeJunction ? westview:node.exits;
export const opposite=(lane:Lane)=>lane===downhill ? uphill:lane===uphill ? downhill:reverseLane(lane);

// Signed metres relative to the apex. The lane handover happens one
// junction tangent after zero, exactly as for a straight street crossing.
const station=(c:Motorist)=>c.lane===uphill ? c.distance-uphill.length:c.distance;
export function passSignal(c:Motorist) {
  const u=station(c);
  return u>=-quarter-32 && u<quarter ? -1:0;
}

export function locateHighway(c:Motorist) {
  const u=station(c),a=Math.abs(u);
  const motion=c.motion??(c.motion={pitch:0,roll:0,bend:0});
  if(a<quarter) {
    c.heading=-u/radius;
    c.x=apex.x-radius*Math.sin(c.heading);
    c.z=passTurn.z+radius*Math.cos(c.heading);
    motion.bend=-1/radius;
  } else {
    const {x,s,yaw,n,length}=u<0 ? ascent:descent;
    const distance=length-a;
    let i=0,hi=n;
    while(hi-i>1) {
      const mid=(hi+i)>>1;
      if(s[mid]>distance)hi=mid;
      else i=mid;
    }
    const ds=s[i+1]-s[i],t=(distance-s[i])/ds;
    c.x=x[i]+t*(x[i+1]-x[i]);
    c.z=start+(i+t)*step;
    c.heading=yaw[i]+t*(yaw[i+1]-yaw[i])-(u<0 ? 0:Math.PI);
    motion.bend=(yaw[i+1]-yaw[i])/ds*(u<0 ? 1:-1);
  }
  // The roadbed has a level transverse section at each survey row.
  // Resolve its grade into the car's own longitudinal and lateral axes.
  c.floor=groundAt(c.x,c.z);
  const slope=(groundAt(c.x,c.z+2)-groundAt(c.x,c.z-2))/4;
  motion.pitch=Math.atan(slope*Math.sin(c.heading));
  motion.roll=Math.atan(slope*Math.cos(c.heading));
}

export function highwaySpeed(c:Motorist,front:number,grip=1,pace=1) {
  const up=c.lane===uphill;
  const sign=up ? c.z-speedChange:c.z-speedChange-front;
  const urban=25*.44704*pace;
  const posted=sign<=0 ? urban:Math.min(35*.44704*pace,up ? Infinity:Math.sqrt(urban**2+4*grip*sign));
  // Limit lateral acceleration on the turnaround to 2.1 m/s² in the dry.
  const u=station(c);
  const turn=u>quarter ? Infinity:Math.sqrt(grip*(2.1*radius+4*Math.max(0,-u-quarter)));
  return Math.min((c.cruise+4)*pace,posted,turn);
}

// Project a road user onto the curved path, not the follower's tangent.
// The latter misses stopped cars beyond bends and sees oncoming cars as
// obstacles in its own lane. Include both ends of a long pickup.
export function highwayGap(c:Motorist,target:RoadUser,width:number) {
  let gap=Infinity;
  const origin=station(c),shape=target.footprint;
  function sample(x:number,z:number) {
    const dz=z-passTurn.z;
    if(dz>0) {
      const dx=x-apex.x;
      const ahead=Math.atan2(dx,dz)*radius-origin;
      if(ahead>0 && Math.abs(Math.hypot(dx,dz)-radius)<width)gap=Math.min(gap,ahead);
    } else {
      if(z<start)return;
      const index=(z-start)/step,i=Math.min(ascent.n-1,Math.floor(index)),t=index-i;
      for(const lane of [ascent,descent]) {
        const dx=x-lane.x[i]-t*(lane.x[i+1]-lane.x[i]);
        const angle=lane.yaw[i]+t*(lane.yaw[i+1]-lane.yaw[i]);
        if(Math.abs(dx*Math.sin(angle))>=width)continue;
        const s=lane.s[i]+t*(lane.s[i+1]-lane.s[i])+dx*Math.cos(angle);
        const ahead=(lane===ascent ? s-lane.length:lane.length-s)-origin;
        if(ahead>0)gap=Math.min(gap,ahead);
      }
    }
  }
  sample(target.x,target.z);
  if(shape)for(const d of [shape.front,shape.rear])sample(target.x+shape.c*d,target.z+shape.s*d);
  return gap;
}
