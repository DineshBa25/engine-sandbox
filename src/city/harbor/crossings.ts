import type { RoadUser } from "../fleet/footprint";
import { crossingCenter, crossingDepth, crownJunction, pierJunctions, type Junction, type Lane } from "../junctions";
import type { Resident } from "../people";
import { curbHeight, curbRamp, rampOffset } from "../paving";
import { halfRoad, type Point } from "../plan";

// Distances follow the footpath from the shops (negative) to the
// promenade or tower (positive). Bend onto the level part of the landings.
// Keep the visitor on the inside edge of the sidewalk, leaving room
// between the visitor and the taxi posts for someone walking straight.
const wait=halfRoad+curbRamp.run+.125, radius=1.35, arc=radius*Math.PI/2;
const ramp=halfRoad+rampOffset;

// A person waiting behind another walker on the far ramp has already
// cleared the road once their trailing foot is past the curb.
const onRoad=(v:number,dir:number)=>v*dir> -wait && v*dir<halfRoad+.32;

// MUTCD 4L.03. Each slot lasts 50 ms. Bit 0 is the driver's left lamp,
// bit 1 the right. The two approaches at a junction share one clock.
const pulses=[1,0,2,0,1,0,2,0,3,0,3,0,0,0,0,0];
const cycle=.8, warning=Math.ceil(2*halfRoad/1.067)+2;

function route(arm:Lane,v:number,side:number) {
  const d=Math.abs(v)-wait;
  const a=Math.max(0,Math.min(Math.PI/2,d/radius));
  const u=ramp+radius*(1-Math.cos(a))+Math.max(0,d-arc);
  const z=wait+Math.min(0,d)+radius*Math.sin(a);
  return {x:arm.from.x+arm.dx*u+side,z:arm.from.z-Math.sign(v)*z,
    angle:-Math.PI/2+arm.dx*Math.sign(v)*a};
}

const buffer=.66;

// The player's pickup has substantially more body behind the rig origin
// than in front. Let a visitor pass the nose of a properly stopped truck.
function clearance(driver:RoadUser,x:number,z:number) {
  const dx=x-driver.x,dz=z-driver.z,f=driver.footprint;
  if(!f)return dx*dx+dz*dz-3.34**2;
  const t=Math.max(f.front,Math.min(f.rear,dx*f.c+dz*f.s));
  return (dx-t*f.c)**2+(dz-t*f.s)**2-(f.radius+buffer)**2;
}

// A driver may stop a little beyond the line for someone already crossing.
// Only move around the stopped vehicle if the whole projected body clears
// the alternate path and both shoulders will stay on the zebra.
function passStopped(driver:RoadUser,x:number,z:number,arm:Lane,dir:number){
  const f=driver.footprint;
  if(!f || Math.abs(driver.x-x)>7 || Math.abs(driver.z-z)>9)return 0;
  const side=driver.x<x ? 1:-1;
  const reach=(driver.x-x)*side+Math.max(f.front*f.c*side,f.rear*f.c*side)+f.radius+buffer;
  const room=Math.min(.92,crossingDepth/2-.32+side*arm.dx*(crossingCenter-ramp));
  if(reach<=0 || reach>room)return 0;
  const a=(z-driver.z-f.front*f.s)*dir,b=(z-driver.z-f.rear*f.s)*dir;
  // Start a couple of strides before the nose. Stay wide until past the tail.
  if(Math.min(a,b)>f.radius+buffer+2 || Math.max(a,b)<-f.radius-buffer)return 0;
  return side*Math.min(room,reach+.24);
}

export function pierCrossings() {
  // Append Crown so the two existing waterfront records keep their
  // positions in the shared traffic snapshot.
  const paths=[
    {node:pierJunctions[0],dx:1,pace:1.07,end:31,rest:11,v:-14},
    {node:pierJunctions[1],dx:-1,pace:1.32,end:42,rest:16,v:24},
    {node:crownJunction,dx:-1,pace:1.25,end:31,rest:13,v:-21},
  ].map(({node,dx,...walk},i)=>({...walk,arm:node.exits.find(e=>e.dx===dx)!,
    id:75303+i,dir:-Math.sign(walk.v),side:0,pause:0,walking:true}));
  const occupied=new Set<Lane>();
  const beacons=pierJunctions.map(node=>({
    node,visitor:paths.find(p=>p.arm.from===node)!,phase:0,remaining:0,sensed:0
  }));
  function lamps(site:number){
    const b=beacons[site];
    return b.remaining>0 ? pulses[Math.floor(b.phase*20+1e-6)%pulses.length]:0;
  }

  function detect(dt:number,walker?:Point){
    for(const b of beacons){
      const {visitor:p,node}=b;
      // Detect a visitor turning onto the landing, or a player on
      // either curb ramp. Through traffic on the sidewalk stays clear.
      const progress=p.dir*p.v;
      const visitor=progress>=-wait-1.25 && progress<halfRoad+.32;
      const player=walker && Math.abs(walker.z-node.z)<=halfRoad+curbRamp.run &&
        Math.abs(Math.abs(walker.x-node.x)-crossingCenter)<=crossingDepth/2;
      const sensed=(visitor ? 1:0)|(player ? 2:0);
      b.phase=b.remaining>0 ? (b.phase+dt)%cycle:0;
      // A second arrival extends the warning without restarting the
      // flash pattern. Slow or waiting pedestrians keep it active.
      b.remaining=sensed & ~b.sensed ? warning:Math.max(sensed ? 1:0,b.remaining-dt);
      b.sensed=sensed;
    }
  }

  function step(dt:number,driver:RoadUser|undefined,walker:Point|undefined,
      clearing:(node:Junction)=>boolean,vx:number,vz:number) {
    occupied.clear();
    for(const p of paths) {
      if(p.pause>0) {
        p.pause=Math.max(0,p.pause-dt);
        p.walking=false;
        continue;
      }
      const {arm,dir,v}=p;
      const x=arm.from.x+arm.dx*ramp,z=arm.from.z;
      let next=v+dir*p.pace*dt;
      if(v*dir<=-wait && next*dir>-wait) {
        // Wait behind the tactile strip for traffic already committed.
        // A moving player also needs time to see the crossing and stop.
        const dx=driver ? driver.x-x:Infinity;
        const approaching=driver && Math.abs(driver.z-z)<halfRoad+3+Math.abs(vz)*2 &&
          Math.abs(dx)<4.25+Math.max(0,-Math.sign(dx)*vx)*2.5;
        if(approaching || clearing(arm.from))next=-dir*wait;
      }
      // Step aside on the landing too. A person waiting for traffic at
      // the top of the ramp must leave room to come up from the road.
      const detour=driver && vx*vx+vz*vz<.01 && Math.abs(v)<halfRoad ?
        passStopped(driver,x,z-v,arm,dir):0;
      let target=detour;
      if(!detour && walker && Math.abs(next)<wait+.9 && Math.abs(walker.x-x)<1.1) {
        const ahead=dir*(z-walker.z-v);
        if(ahead> -1.15 && ahead<3.3)target=(Math.sign(p.side) || (walker.x>=x ? -1:1))*.88;
      }
      const side=p.side+Math.max(-dt,Math.min(dt,target-p.side));
      const pos=route(arm,next,side);
      const previousSide=p.side;
      if(driver && clearance(driver,pos.x,pos.z)<0){
        // If braking stopped both at the same instant, move sideways
        // first. Never reduce the separation to make forward progress.
        next=v;
        if(detour && side!==p.side && clearance(driver,x+side,z-v)>clearance(driver,x+p.side,z-v) &&
          (!walker || (x+side-walker.x)**2+(z-v-walker.z)**2>=.78**2))p.side=side;
      } else if(walker && (pos.x-walker.x)**2+(pos.z-walker.z)**2<.78**2) {
        next=v;
        // A player can approach between traffic ticks. Allow a lateral
        // step that opens the gap even if forward travel is blocked.
        const lateral=route(arm,v,side),across=lateral.x-walker.x;
        if(Math.abs(across)>Math.abs(across+p.side-side) &&
          (!driver || clearance(driver,lateral.x,lateral.z)>=0))p.side=side;
      } else p.side=side;
      p.walking=next!==v || p.side!==previousSide;
      p.v=next;
      if(onRoad(next,dir))occupied.add(arm);
      if(next*dir>=p.end) {
        p.v=dir*p.end;
        p.dir=-dir;
        p.pause=p.rest;
        p.walking=false;
      }
    }
    detect(dt,walker);
  }

  function draw(eye:Point,appear:(p:Resident)=>void) {
    for(const p of paths) {
      if(Math.abs(eye.z-p.arm.from.z)>100 || Math.abs(eye.x-p.arm.from.x)>130)continue;
      const {x,z,angle}=route(p.arm,p.v,p.side);
      const facing=p.pause ? -Math.sign(p.v)*Math.PI/2:angle+(p.dir<0 ? Math.PI:0);
      const rise=Math.min(1,Math.max(0,(Math.abs(p.v)-halfRoad)/curbRamp.run));
      appear({x,z,facing,id:p.id,walking:p.walking,height:.018+curbHeight*rise,coffee:p.arm.dx>0,
        stridePhase:p.v*p.dir*Math.PI/.604});
    }
  }

  const records=4*paths.length;
  function snapshot(){
    const data=new Float32Array(records+3*beacons.length);
    paths.forEach((p,i)=>data.set([p.v,p.dir*(p.walking ? 2:1),p.side,p.pause],4*i));
    beacons.forEach((b,i)=>data.set([b.phase,b.remaining,b.sensed],records+3*i));
    return data;
  }
  function restore(data?:Float32Array) {
    // Older road/flight frames only have the walker records.
    if(!(data instanceof Float32Array) || (data.length!==records && data.length!==records+3*beacons.length))return;
    for(let k=records;k<data.length;k+=3){
      if(!(data[k]>=0 && data[k]<=Math.fround(cycle) && data[k+1]>=0 && data[k+1]<=warning &&
        Number.isInteger(data[k+2]) && data[k+2]>=0 && data[k+2]<=3))return;
    }
    for(const [index,p] of paths.entries()){
      const k=index*4;
      if(!(Math.abs(data[k])<=p.end && [1,2].includes(Math.abs(data[k+1])) &&
        Math.abs(data[k+2])<=.94 && data[k+3]>=0 && data[k+3]<=p.rest &&
        (!data[k+3] || Math.abs(data[k])===p.end)))return;
    }
    occupied.clear();
    for(const [index,p] of paths.entries()) {
      const k=index*4;
      p.v=data[k];p.dir=Math.sign(data[k+1]);p.walking=Math.abs(data[k+1])===2;
      p.side=data[k+2];p.pause=data[k+3];
      if(onRoad(p.v,p.dir))occupied.add(p.arm);
    }
    beacons.forEach((b,i)=>{
      const k=records+i*3;
      b.phase=data[k]??0;b.remaining=data[k+1]??0;b.sensed=data[k+2]??0;
    });
    if(data.length===records)detect(0);
  }
  return {step,draw,occupied,snapshot,restore,lamps};
}
