import {lodge,groundAt} from "../route";
import {platform,pier} from "../landing/plan";

const x=lodge.x+platform.x,z=lodge.z+platform.z;
const dx=-303-x,dz=1919.4-z;
export const run=Math.hypot(dx,dz);
export const bearing=Math.atan2(dz,dx);
const along=dx/run,across=dz/run;
export const boarding={x,z:z-5.42,height:groundAt(lodge.x,lodge.z)+pier.level};
export const track=2.33;
// The underframe is 59 cm below the cabin floor. Keep it clear of the
// landing boards and align the grip with the cable on either carriage.
export const hanger=4.04,platformClearance=4.65,deckOffset=platformClearance-hanger;
// Measured along the level projection of the rope. Each pair of saddles
// bounds a parabolic span. The hanger and the wire share the same profile.
export const towers=[
  [0,boarding.height+platformClearance],[9,boarding.height+platformClearance],[54,34.4],[152,48.6],[277,62.7],
  [385,83.6],[464,119.8],[530,162.9],[run-13,175.7],[run,175.7],
] as const;

export function cable(s:number){
  for(let i=1;i<towers.length;i++){
    const [end,high]=towers[i];
    if(s>end)continue;
    const [start,low]=towers[i-1],gap=end-start;
    const f=Math.max(0,(s-start)/gap);
    const sag=gap>14 ? gap*gap*.000275:0;
    return low+(high-low)*f-sag*4*f*(1-f);
  }
  return towers[towers.length-1][1];
}
export function at(s:number,v:number){
  return {x:x+along*s-across*v,z:z+across*s+along*v};
}
export function treesClear(u:number,v:number){
  const s=(u-x)*along+(v-z)*across;
  const offset=Math.abs((v-z)*along-(u-x)*across);
  return s< -15 || s>run+25 || offset>(s>run-20 ? 23:13.7);
}

// Integrate horizontal and vertical travel once so climbing a steep
// span doesn't speed up the car. Each trip uses a cosine start and stop.
const samples=Math.ceil(run*2);
const metres=[0];
for(let i=1;i<=samples;i++){
  const step=run/samples;
  metres.push(metres[i-1]+Math.hypot(step,cable(i*step)-cable((i-1)*step)));
}
export const distance=metres[samples];
const acceleration=4,speed=10.7;
export const ascent=distance/speed+acceleration,rest=9,period=2*ascent+rest;
function ramp(t:number){
  return speed*(t-acceleration*Math.sin(Math.PI*t/acceleration)/Math.PI)*.5;
}
function coordinate(d:number){
  let a=0,b=samples;
  while(b-a>1){
    const i=(a+b)>>1;
    if(metres[i]<d)a=i;else b=i;
  }
  return run*(a+(d-metres[a])/(metres[b]-metres[a]))/samples;
}
export function travel(seconds:number){
  const downhill=seconds>ascent+rest;
  const t=Math.max(0,Math.min(ascent,downhill ? period-seconds:seconds));
  const d=t<acceleration ? ramp(t):t>ascent-acceleration ? distance-ramp(ascent-t):speed*(t-acceleration*.5);
  const s=coordinate(d);
  const y=cable(s);
  return {s,y,opposite:coordinate(distance-d),metres:d,downhill,summit:t===ascent};
}
