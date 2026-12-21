import {groundAt,lodge} from "./route";
import {onLanding,terraceHeight} from "./landing/plan";
import {arch,bridgeHeight} from "./lotus/plan";

// All dimensions are local to the entrance. The cutout in the slab and
// both handrails use the same run as the pedestrian contact surface.
export const upper=4.48;
export const veranda={edge:-4.21,half:4,doorX:.506,doorHalf:1.5};
export const flight={start:2,end:10.4,z:-3.13,width:2.25,steps:26};
export const rooftop=9.23;
export const skyFlight={start:14.56,end:21.21,z:8.695,width:2.04,steps:24};
export const roofEdge={left:1.08,right:23.97,near:-11.89,far:11.86};

export function walkingSurface(x:number,z:number,previous:number) {
  const ground=groundAt(x,z);
  const u=x-lodge.x,v=z-lodge.z;
  if(onLanding(u,v))return groundAt(lodge.x,lodge.z)+terraceHeight(u);
  if(Math.abs(v-arch.z)<arch.half)return ground+bridgeHeight(u);
  if(u< -1.4) {
    if(u>=veranda.edge && Math.abs(v)<=veranda.half && Math.abs(previous-ground-upper)<.4)
      return ground+upper;
    return ground;
  }
  if(u>29 || Math.abs(v)>16) return ground;
  const level=previous-ground;
  if(level>upper-.4) {
    const {start,end,z:centre,width}=skyFlight;
    if(Math.abs(v-centre)<=width/2 && u>=start && u<=end)
      return ground+upper+(rooftop-upper)*(u-start)/(end-start);
    if(level>(upper+rooftop)/2)return ground+rooftop;
  }
  const {start,end,width}=flight;
  if(Math.abs(v-flight.z)<=width/2 && u>=start && u<=end)
    return ground+upper*(u-start)/(end-start);
  return ground+(previous>ground+upper/2 ? upper:0);
}
