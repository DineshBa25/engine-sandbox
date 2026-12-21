import { paws, type Point, type Pose } from "../plan";

export const gate={x:paws.x,z:-231};
export const windowSeat={x:gate.x-8,z:gate.z+.53};
export const baseline={x:gate.x,z:gate.z-2.3};
export const ringRadius=1.8;
export const rings=[{x:0,z:-14},{x:-5.6,z:-17},{x:5.6,z:-21}];
export const first=8, last=25;
export type Toss={time:number;range:number;ring:number};
export type FetchVisit={
  origin:Pose;start:number;throws:number;hits:number;ring:number;range:number;
  toss?:Toss;phase:Phase;result?:boolean;leave?:boolean;
};
type Phase="Ready"|"Chasing"|"Caught"|"Returning";
export function atPark(p:Point) {
  return Math.abs(p.x-gate.x)<60 && p.z>-315 && p.z<-224;
}
export function atGate(p:Point) {
  return Math.abs(p.x-gate.x)<2.8 && p.z<gate.z+6.6 && p.z>gate.z-4.8;
}
export function towardGate(p:Point) {
  return Math.atan2(p.z-gate.z+3,p.x-gate.x);
}
export function validToss(t:Toss) {
  return Number.isFinite(t?.time) && Number.isInteger(t.ring) && !!rings[t.ring] &&
    Number.isFinite(t.range) && t.range>=first && t.range<=last;
}
export function bullseye(ring:number) {
  return Math.hypot(rings[ring].x,rings[ring].z);
}
export function landing(ring:number,range:number) {
  const scale=range/bullseye(ring);
  return {x:baseline.x+rings[ring].x*scale,z:baseline.z+rings[ring].z*scale};
}

const ease=(n:number)=>n<=0 ? 0:n>=1 ? 1:n*n*(3-2*n);
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
const floor=.218;
export const ready={x:baseline.x+.64,z:baseline.z-2.86};

// Derive the dog, ball and score from one throw, so a low flyover can replay
// the same catch with only a timestamp, ring index and throw distance.
export function retrieve(toss:Toss|undefined,seconds:number) {
  const waiting={...ready,facing:1.78,gait:0,dip:0,phase:"Ready" as Phase,ball:undefined as
    (Point & {height:number})|undefined};
  if(!toss || seconds<toss.time) return waiting;
  const t=seconds-toss.time;
  const hit=landing(toss.ring,toss.range);
  const a=Math.atan2(hit.z-ready.z,hit.x-ready.x);
  const dx=Math.cos(a),dz=Math.sin(a);
  const run=Math.hypot(hit.x-ready.x,hit.z-ready.z)-.588;
  const flight=.65+.024*toss.range;
  const pickup=Math.max(.4+run/7,flight+.36);
  const returning=pickup+.68;
  const delivery=returning+run/6.1;
  if(t>=delivery+.25) return waiting;
  const turn=ease((t-pickup-.18)/.5);
  const facing=lerp(lerp(1.78,a+Math.PI*2,ease(t/.4))-turn*Math.PI,1.78,ease((t-delivery)/.25));
  const step=Math.min(run,Math.max(0,(t-.4)/(pickup-.4)*run),Math.max(0,(delivery-t)*6.1));
  const x=ready.x+step*dx,z=ready.z+step*dz;
  const dip=ease((t-pickup+.28)/.28)*(1-ease((t-pickup)/.21));
  const gait=step>0 && step<run ? Math.sin(t*16):0;
  const phase:Phase=t<pickup ? "Chasing":t<returning ? "Caught":"Returning";
  const dog={x,z,facing,gait,dip,phase};
  if(t>=pickup) {
    const drop=ease((t-delivery)/.25);
    const ball={x:lerp(x+.588*Math.cos(facing),ready.x-.26,drop),
      z:lerp(z+.588*Math.sin(facing),ready.z+.62,drop),height:lerp(.663-.445*dip,.224,drop)};
    return {...dog,ball};
  }
  const u=Math.min(1,t/flight),bounce=Math.min(1,Math.max(0,(t-flight)/.34));
  // The second impact is the landing mark. End the bounce before pickup.
  const travel=.93*u+.07*bounce;
  return {...dog,ball:{
    x:lerp(baseline.x+.18,hit.x,travel),z:lerp(baseline.z-.68,hit.z,travel),
    height:floor+1.21*(1-u)+4*2.04*u*(1-u)+1.09*bounce*(1-bounce),
  }};
}

export function startFetch(origin:Pose,start:number):FetchVisit {
  return {origin:{...origin},start,ring:0,throws:0,hits:0,range:first,phase:"Ready"};
}

export function play(visit:FetchVisit,t:number,throwBall:boolean) {
  const state=retrieve(visit.toss,t);
  visit.phase=state.phase;
  if(state.phase!=="Ready") return;
  if(visit.toss) {
    visit.toss=undefined;
    visit.start=t;
    visit.ring=visit.throws%rings.length;
  }
  const cycle=((t-visit.start)/2.25)%2;
  visit.range=first+(last-first)*(1-Math.abs(1-cycle));
  if(!throwBall) return;
  visit.toss={time:t,ring:visit.ring,range:visit.range};
  visit.throws++;
  visit.result=Math.abs(visit.range-bullseye(visit.ring))<=ringRadius;
  if(visit.result) visit.hits++;
  visit.phase="Chasing";
  return visit.toss;
}
