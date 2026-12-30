import { crossingCenter, crossingDepth, crossings, hasRamps, junctions, signalCycle, walkCountdown, walkStart, walkTime, walkWindow, type Junction } from "./junctions";
import { bridges, river, type Point } from "./plan";
import type { Resident } from "./people";
import { roadName } from "./streetNames";
import { pierCrossings } from "./harbor/crossings";

const crossing=8.64;
export type WalkPhase="wait"|"walk"|"finish";
export type WalkCue={street:string; phase:WalkPhase; remaining:number};

// u follows the zebra stripes around the signal mast. v is the distance
// from the centreline along the direction in which the person is walking.
function path(node:Junction,v:number) {
  // Use the inner half of each ramp, with 0.8 m to pass a player on
  // the outer half. The old bend led directly through the new landing.
  if(hasRamps(node))return crossingCenter-.25;
  const a=Math.min(1,Math.max(0,(Math.abs(v)-6.4)/2));
  return crossingCenter+1.1*a*a*(3-2*a);
}

// Keep both shoulders on the stripes. Narrow the passing space as the
// route approaches the ramps, or return to the surveyed curve
// before reaching a roadside mast at the older crossings.
function sideRoom(node:Junction,v:number,offset:number,across:number) {
  const half=crossingDepth/2-.32;
  const margin=Math.min(1,Math.max(0,(Math.abs(v)-4.2)/2.2));
  const ramp=hasRamps(node);
  const base=path(node,v);
  const low=(crossingCenter-half-base)*(1-margin)+(ramp ? -.47:0)*margin;
  const high=(crossingCenter+half-base)*(1-margin)+(ramp ? .61:0)*margin;
  const delta=across-base;
  // Once the walker has chosen a side, follow it past the player.
  const sign=offset ? Math.sign(offset) : delta<=0 ? 1:-1;
  const target=Math.min(high,Math.max(low,delta+sign*.96));
  if(offset)return target*offset>=0 ? target:0;
  if(Math.abs(target-delta)>=.8)return target;
  const other=sign>0 ? low:high;
  return Math.abs(other-delta)>=.8 ? other:0;
}

export function crosswalks() {
  const pier=pierCrossings();
  const state=new Uint8Array(junctions.length);
  // A bus finishing a permissive turn in rain can take nearly nine
  // seconds to clear the far stripes. Shift WALK and its clearance
  // together. Retain at least three seconds of the next 12 s green.
  const delays=new Uint8Array(junctions.length);
  const maxDelay=90; // tenths of a second
  function elapsed(node:Junction,seconds:number) {
    const delay=delays[node.index],raw=walkTime(node,seconds);
    // Subtracting fractional seconds can leave a tiny negative value
    // at the exact change of indication. Keep the same frame in flight.
    const t=delay ? Math.round((raw-delay/10)*1e8)/1e8:raw;
    return t < -walkStart ? t+signalCycle:t;
  }
  const held=new Set<number>();
  let lastX=NaN,lastZ=NaN,vx=0,vz=0;
  const groups=crossings.map(node=>{
    // At a bridgehead only the landward zebra connects two full sidewalks.
    const bank=bridges.includes(node.z) && Math.abs(node.x-(river.south+river.north)/2)<100;
    // Wait on the level landing behind the ramp. Leave the perpendicular
    // stream and the approach to the tactile strip clear.
    const curb=hasRamps(node) ? 10.6:12.2;
    const people=node.exits.flatMap(({dx,dz},i)=>{
      if(bank && dx!==Math.sign(node.x-(river.south+river.north)/2)) return [];
      const id=node.index*4+i;
      const pace=1.18+(id%11)*.043;
      const end=23.8+(id%9)*.94;
      const initial=Math.max(-end,-curb-pace*Math.max(0,-walkTime(node,0)-6-(id%9)));
      return [{id,dx,dz,pace,end,delay:(id%8)*.138,
        v:initial,dir:1,walking:false,side:0,turn:0}];
    });
    return {node,people,curb};
  });
  const count=groups.reduce((n,g)=>n+g.people.length,0);
  function phase(node:Junction,seconds:number):WalkPhase {
    const clock=elapsed(node,seconds);
    return clock>=0 && clock<walkWindow && !state[node.index] ? "walk":
      held.has(node.index) || clock>=walkWindow ? "finish":"wait";
  }
  function step(dt:number,seconds:number,driver:Point|undefined,walker:Point|undefined,
      clearing:(node:Junction)=>boolean) {
    held.clear();
    // The same player pose can span several traffic steps. Filter those
    // samples and discard jumps when leaving a vehicle or a building.
    const x=walker?.x??NaN,z=walker?.z??NaN;
    if(dt>0 && Math.abs(x-lastX)<1 && Math.abs(z-lastZ)<1){
      const blend=dt/(.18+dt);
      vx+=((x-lastX)/dt-vx)*blend;
      vz+=((z-lastZ)/dt-vz)*blend;
    }else vx=vz=0;
    lastX=x;lastZ=z;
    for(const {node,people,curb} of groups) {
      // A vehicle admitted on green owns its exit until its rear bumper
      // clears. Don't release a pedestrian into a jammed intersection.
      const raw=walkTime(node,seconds);
      const occupied=raw>=0 && raw<walkWindow+delays[node.index]/10 && clearing(node);
      if(raw>=0 && (occupied || state[node.index])) {
        // The flight handoff stores tenths. Round up so a clear exit
        // between samples cannot consume the first part of WALK.
        delays[node.index]=Math.min(maxDelay,Math.ceil(raw*10-1e-8));
      }
      state[node.index]=Number(occupied);
      const clock=elapsed(node,seconds);
      if(raw<0){
        if(clock>=0)held.add(node.index);
        // A driver on the next approach has only just seen green.
        // Keep its start time through that phase, including on handoff.
        else if(raw>=12-walkStart)delays[node.index]=0;
      }
      const active=clock>=0 && clock<walkWindow;
      const nearCar=driver && Math.abs(driver.x-node.x)<39 && Math.abs(driver.z-node.z)<39;
      const nearPerson=walker && Math.abs(walker.x-node.x)<38 && Math.abs(walker.z-node.z)<38;
      if(nearPerson) {
        const dx=Math.abs(walker.x-node.x),dz=Math.abs(walker.z-node.z);
        if(Math.min(dx,dz)<crossing && Math.max(dx,dz)>8.14 && Math.max(dx,dz)<11.52) held.add(node.index);
      }
      for(const p of people) {
        let next=p.v+dt*p.pace;
        const enter=p.v<=-curb && next>-curb;
        if(enter && (!active || clock<p.delay || occupied)) next=-curb;
        let side=p.side;
        if(nearCar || nearPerson || side) {
          let target=0,across=0,along=0;
          if(nearPerson){
            const x=walker.x-node.x,z=walker.z-node.z;
            across=x*p.dx+z*p.dz;
            along=(z*p.dx-x*p.dz)*p.dir;
            const ahead=along-p.v;
            const crossingSpeed=vx*p.dx+vz*p.dz;
            const forward=(vz*p.dx-vx*p.dz)*p.dir;
            const distance=path(node,p.v)+side-across;
            // A person exiting the far ramp cuts across the perpendicular
            // stream. Slow before their paths meet, then walk behind them.
            if(Math.abs(crossingSpeed)>Math.max(.7,Math.abs(forward))){
              const t=distance/crossingSpeed;
              const remaining=ahead+forward*Math.max(t,0);
              if(t<1.7 && distance*Math.sign(crossingSpeed)>-1 && remaining>0 &&
                Math.abs(remaining-Math.max(0,t)*p.pace)<1.65){
                next=p.v+(next-p.v)*Math.min(1,Math.max(0,(remaining-1.15)/1.1));
              }
            }else if(ahead<5 && ahead>(side ? -1.15:0) && Math.abs(across-path(node,p.v))<(side ? 1.4:.8))
              target=sideRoom(node,next,side,across);
          }
          const lateral=Math.min(dt*1.15,Math.max(-dt*1.15,target-side));
          side+=lateral;
          if(next>p.v && lateral)next=p.v+Math.sqrt(Math.max(0,(next-p.v)**2-lateral*lateral));
          if(nearCar) {
            const du=(driver.x-node.x)*p.dx+(driver.z-node.z)*p.dz;
            const dv=(driver.z-node.z)*p.dx-(driver.x-node.x)*p.dz;
            if(enter && Math.abs(du-crossingCenter)<3.5 && Math.abs(dv)<10.5) next=-curb;
            if((du-path(node,next)-side)**2+(dv-next*p.dir)**2<3.34**2) {next=p.v;side=p.side;}
          }
          if(nearPerson && (across-path(node,next)-side)**2+(along-next)**2<.79**2) {
            // A sudden change of course can close the gap. Pause forward
            // motion but allow a step to the side if that opens space.
            next=p.v;
            if((path(node,p.v)+p.side-across)*lateral<0)side=p.side;
          }
        }
        if(side || p.side || p.turn){
          const turn=-p.dir*Math.atan2(side-p.side,Math.max(next-p.v,dt*.75));
          p.turn+=(turn-p.turn)*Math.min(1,dt*9);
          if(Math.abs(p.turn)<.001)p.turn=0;
        }
        p.walking=next>p.v || side!==p.side;
        p.side=side;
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
    pier.draw(eye,appear);
    for(const {node,people} of groups) {
      if(Math.abs(node.x-eye.x)>120 || Math.abs(node.z-eye.z)>120) continue;
      for(const {id,dx,dz,dir,v,walking,side,turn} of people) {
        const u=path(node,v)+side;
        const x=node.x+dx*u-dz*v*dir,z=node.z+dz*u+dx*v*dir;
        const height=.018+.107*Math.min(1,Math.max(0,(Math.abs(v)-7.78)/.55));
        appear({x,z,id,walking,height,coffee:id%5===0,phone:!walking && id%3===0 && id%5!==0,
          facing:Math.atan2(dx*dir,-dz*dir)+turn,stridePhase:v*Math.PI/.604});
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
      const t=elapsed(node,seconds);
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
        remaining:walkCountdown(t)};
    }
  }
  function snapshot() {
    // Keep the original packet unless someone is actually stepping aside.
    const shifted=groups.some(g=>g.people.some(p=>p.side!==0));
    const data=new Float32Array(count*(shifted ? 3:2));
    let i=0;
    for(const g of groups) for(const p of g.people) {
      data[i++]=p.v;
      data[i++]=p.dir*(p.walking ? 2:1);
      if(shifted)data[i++]=p.side;
    }
    return data;
  }
  function timing() {
    // Preserve a pending wait as well as elapsed tenths. A flight that
    // joins between traffic steps must see the same hand as the driver.
    return Uint8Array.from(crossings,node=>delays[node.index] | (state[node.index]<<7));
  }
  function restore(data:Float32Array,offsets?:Uint8Array,seconds?:number) {
    if(!(data instanceof Float32Array))return;
    const stride=data.length/count;
    if(stride!==2 && stride!==3)return;
    for(let i=0;i<data.length;i+=stride)
      if(!(Math.abs(data[i])<=32) || ![1,2].includes(Math.abs(data[i+1])) ||
        stride===3 && !(Math.abs(data[i+2])<=1.3)) return;
    let i=0;
    held.clear();
    state.fill(0);
    delays.fill(0);
    if(offsets instanceof Uint8Array && offsets.length===crossings.length) {
      for(let j=0;j<offsets.length;j++){
        const node=crossings[j];
        const delay=offsets[j]&127;
        if(delay>maxDelay)continue;
        delays[node.index]=delay;
        state[node.index]=offsets[j]>>7;
        if(seconds!==undefined && walkTime(node,seconds)<0 && elapsed(node,seconds)>=0)held.add(node.index);
      }
    }
    lastX=lastZ=NaN;
    for(const {node,people,curb} of groups) for(const p of people) {
      const v=data[i++];
      p.v=Math.abs(v+curb)<.00001 ? -curb:v;
      p.dir=Math.sign(data[i]);
      p.walking=Math.abs(data[i++])===2;
      p.side=stride===3 ? data[i++]:0;
      p.turn=0;
      if(p.v>-curb && p.v<crossing) held.add(node.index);
    }
  }
  return {step,draw,snapshot,restore,timing,elapsed,phase,held,cue,pier};
}
export type Crosswalks=ReturnType<typeof crosswalks>;
