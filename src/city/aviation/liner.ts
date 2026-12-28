import type * as T from "three";
import {jetFlight,leadingTarget,type Jet} from "../../aircraft/jet/flight";
import {airliner} from "../../aircraft/jet/airframe";
import {clamp,rpm} from "../../aircraft/jet/engines";
import type {Pose} from "../plan";
import {flightLine,type Track} from "./pattern";

const straight=3750,r=942,arc=Math.PI*r,v=79;
export const lap=2*(straight+arc)/v;
// The demonstration pass stays above runway traffic, climbing before
// the harbor turn. A live jet takes its place when a pilot joins.
export function overflight(s:Jet,t:number){
  const d=(t*v+620)%(lap*v);
  const leg=d%(straight+arc),back=d>=straight+arc;
  const a=Math.max(0,leg-straight)/r;
  const sign=back ? -1:1;
  s.x=(back ? -2350:1400)-sign*(Math.min(straight,leg)+r*Math.sin(a));
  s.z=-r*(1-sign*Math.cos(a));
  s.heading=(back ? Math.PI:0)+a;
  s.bank=.594*clamp(Math.min(leg-straight,straight+arc-leg)/191);
  const phase=2*Math.PI*(d-1170)/(lap*v);
  s.height=102+192*(1-Math.cos(phase));
  s.climb=192*Math.sin(phase)*2*Math.PI/lap;
  s.pitch=.064+s.climb/v;
  s.speed=Math.hypot(v,s.climb);s.elapsed=t;s.lampTime=t;
  s.flaps=s.flapAngle=10;
  s.leading=leadingTarget(s.flapAngle);
  for(const e of s.engines){
    e.n1=73+s.climb*2.4;e.n2=88+s.climb;
    e.fanAngle=(t*.73+s.height*.024)*rpm.fan*Math.PI/30;
  }
  return s;
}
export function linerTraffic(root:T.Group,tracks:Track[]){
  let model:ReturnType<typeof airliner>|undefined;
  const standby=jetFlight("city");
  return (eye:Pose,t:number,night:number,live?:Jet,spotting=false)=>{
    const s=live??overflight(standby,t);
    const id=flightLine.length;
    const {x,z,height,pitch,bank,heading,speed}=s;
    tracks[id]={id,x,z,height,pitch,bank,heading,speed,missed:false,power:s.engines[0].n1/100,
      phase:live ? s.auto ? s.leg:"Pilot":height<127 ? "Low pass":s.climb>0 ? "Climb":"Approach"};
    const range=Math.hypot(s.x-eye.x,s.height-eye.height,s.z-eye.z);
    if(range<2450 || spotting){
      if(!model){
        model=airliner(true);
        root.add(model.plane);
      }
      model.plane.visible=true;
      model.update(s,false,false,night);
      model.plane.position.x+=s.x;
      model.plane.position.y+=s.height;
      model.plane.position.z+=s.z;
    }else if(model)model.plane.visible=false;
    return s;
  };
}
