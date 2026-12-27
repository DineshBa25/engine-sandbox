import { crossingCenter, crossings, junctions, pineAvenue, walkTime, type Junction } from "./junctions";
import { bridges, river, type Point } from "./plan";
import type { Resident } from "./people";
import { roadName } from "./streetNames";

const curb=12.2;
const crossing=8.64;
export const lastEntry=2.5;
export type WalkPhase="wait"|"walk"|"finish";
export type WalkCue={street:string; phase:WalkPhase; remaining:number};

// u follows the zebra stripes around the signal mast. v is the distance
// from the centreline along the direction in which the person is walking.
function path(node:Junction,v:number) {
  // Use the inner half of each ramp, with 0.8 m to pass a player on
  // the outer half. The old bend led directly through the new landing.
  if(node.z===pineAvenue)return crossingCenter-.25;
  const a=Math.min(1,Math.max(0,(Math.abs(v)-6.4)/2));
  return crossingCenter+1.1*a*a*(3-2*a);
}

export function crosswalks() {
  const state=new Uint8Array(junctions.length);
  const held=new Set<number>();
  const groups=crossings.map(node=>{
    // At a bridgehead only the landward zebra connects two full sidewalks.
    const bank=bridges.includes(node.z) && Math.abs(node.x-(river.south+river.north)/2)<100;
    const people=node.exits.flatMap(({dx,dz},i)=>{
      if(bank && dx!==Math.sign(node.x-(river.south+river.north)/2)) return [];
      const id=node.index*4+i;
      const pace=1.31+(id%11)*.039;
      const end=23.8+(id%9)*.94;
      const initial=Math.max(-end,-curb-pace*Math.max(0,-walkTime(node,0)-6-(id%9)));
      return [{id,dx,dz,pace,end,speed:1.82+(id%7)*.064,delay:(id%8)*.138,
        v:initial,dir:1,walking:false}];
    });
    return {node,people};
  });
  const count=groups.reduce((n,g)=>n+g.people.length,0);
  function phase(node:Junction,seconds:number):WalkPhase {
    const clock=walkTime(node,seconds);
    return clock>=0 && clock<lastEntry && !state[node.index] ? "walk":
      held.has(node.index) || clock>=lastEntry ? "finish":"wait";
  }
  function step(dt:number,seconds:number,driver:Point|undefined,walker:Point|undefined,
      clearing:(node:Junction)=>boolean) {
    held.clear();
    for(const {node,people} of groups) {
      const clock=walkTime(node,seconds);
      const active=clock>=0 && clock<lastEntry;
      // A vehicle admitted on green owns its exit until its rear bumper
      // clears. Don't release a pedestrian into a jammed intersection.
      const occupied=active && clearing(node);
      state[node.index]=Number(occupied);
      const nearCar=driver && Math.abs(driver.x-node.x)<39 && Math.abs(driver.z-node.z)<39;
      const nearPerson=walker && Math.abs(walker.x-node.x)<38 && Math.abs(walker.z-node.z)<38;
      if(nearPerson) {
        const dx=Math.abs(walker.x-node.x),dz=Math.abs(walker.z-node.z);
        if(Math.min(dx,dz)<crossing && Math.max(dx,dz)>8.14 && Math.max(dx,dz)<11.52) held.add(node.index);
      }
      for(const p of people) {
        const onRoad=p.v>=-curb && p.v<curb;
        const advance=dt*(onRoad ? p.speed:p.pace);
        let next=p.v+advance;
        const enter=p.v<=-curb && next>-curb;
        if(enter && (!active || clock<p.delay || occupied)) next=-curb;
        if(nearCar || nearPerson) {
          const u=path(node,next);
          const x=node.x+p.dx*u-p.dz*next*p.dir,z=node.z+p.dz*u+p.dx*next*p.dir;
          if(nearCar) {
            const du=(driver.x-node.x)*p.dx+(driver.z-node.z)*p.dz;
            const dv=(driver.z-node.z)*p.dx-(driver.x-node.x)*p.dz;
            if(enter && Math.abs(du-crossingCenter)<3.5 && Math.abs(dv)<10.5) next=-curb;
            if((driver.x-x)**2+(driver.z-z)**2<3.34**2) next=p.v;
          }
          if(nearPerson && (walker.x-x)**2+(walker.z-z)**2<.79**2) next=p.v;
        }
        p.walking=next>p.v;
        p.v=next;
        if(p.v>=p.end) {
          p.v-=2*p.end;
          p.dir=-p.dir;
        }
        if(p.v>-curb && p.v<crossing) held.add(node.index);
      }
    }
  }
  function draw(eye:Point,appear:(p:Resident)=>void) {
    for(const {node,people} of groups) {
      if(Math.abs(node.x-eye.x)>120 || Math.abs(node.z-eye.z)>120) continue;
      for(const {id,dx,dz,dir,v,walking} of people) {
        const u=path(node,v);
        const x=node.x+dx*u-dz*v*dir,z=node.z+dz*u+dx*v*dir;
        const height=.018+.107*Math.min(1,Math.max(0,(Math.abs(v)-7.78)/.55));
        appear({x,z,id,walking,height,coffee:id%5===0,phone:!walking && id%3===0 && id%5!==0,
          facing:Math.atan2(dx*dir,-dz*dir),stridePhase:v*Math.PI/.604});
      }
    }
  }
  function cue(eye:Point & {heading?:number},seconds:number):WalkCue|undefined {
    for(const node of crossings) {
      const x=eye.x-node.x,z=eye.z-node.z;
      if(Math.max(Math.abs(x),Math.abs(z))>13.3) continue;
      // Two stripes meet at a corner. Indicate the street in the walker's
      // line of travel, not whichever approach was built first.
      const acrossX=Math.abs(Math.cos(eye.heading??0))>Math.SQRT1_2;
      const stripes=node.exits.filter(l=>Math.abs(l.dx*x+l.dz*z-crossingCenter)<1.52);
      const lane=stripes.find(l=>!!l.dz===acrossX) ?? stripes[0];
      if(!lane) continue;
      const t=walkTime(node,seconds);
      const onStreet=Math.abs(lane.dz*x-lane.dx*z)<crossing;
      // Keep the countdown while looking around on the road. Once off
      // it, show the signal only when facing back toward the crossing.
      if(!onStreet && eye.heading!==undefined){
        const toward=lane.dz ? Math.cos(eye.heading)*Math.sign(x):Math.sin(eye.heading)*Math.sign(z);
        if(toward<.35)continue;
      }
      const status=phase(node,seconds);
      // A countdown is a clearance interval, not an invitation to start.
      return {street:roadName(lane),phase:status==="finish" && !onStreet ? "wait":status,
        remaining:t>=0 ? Math.ceil(13-t):0};
    }
  }
  function snapshot() {
    const data=new Float32Array(count*2);
    let i=0;
    for(const g of groups) for(const p of g.people) {
      data[i++]=p.v;
      data[i++]=p.dir*(p.walking ? 2:1);
    }
    return data;
  }
  function restore(data:Float32Array) {
    if(!(data instanceof Float32Array) || data.length!==count*2) return;
    for(let i=0;i<data.length;i+=2)
      if(!(Math.abs(data[i])<=32) || ![1,2].includes(Math.abs(data[i+1]))) return;
    let i=0;
    held.clear();
    for(const {node,people} of groups) for(const p of people) {
      const v=data[i++];
      p.v=Math.abs(v+curb)<.00001 ? -curb:v;
      p.dir=Math.sign(data[i]);
      p.walking=Math.abs(data[i++])===2;
      if(p.v>-curb && p.v<crossing) held.add(node.index);
    }
  }
  return {step,draw,snapshot,restore,phase,held,cue};
}
export type Crosswalks=ReturnType<typeof crosswalks>;
