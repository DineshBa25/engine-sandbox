import { laneCenter, type Point } from "../plan";

// All dimensions and times are shared by both views. The shuttle reverses
// without turning; it never teleports back to the first station.
export const line={z:-420,rail:9.85,deck:10.82,porch:-432.66,dwell:12,run:34,ramp:8,door:1.15};
export const stops=[
  {name:"Market Street",x:-420,z:line.porch},
  {name:"Crown Exchange",x:-1055,z:line.porch},
] as const;
export type Stop=typeof stops[number];
export const railStops=stops.map(s=>({x:s.x,z:line.z-laneCenter(true,line.z),heading:0,name:s.name+" station"}));
export const leg=line.dwell+line.run;
export const cycle=leg*2;
export const speed=(stops[0].x-stops[1].x)/(line.run-line.ramp);
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x));

export function passage(seconds:number) {
  const t=(seconds%cycle+cycle)%cycle;
  const index=Number(t>=leg);
  const from=stops[index],to=stops[1-index];
  const dir=index ? 1:-1;
  const local=t-index*leg;
  const moving=local-line.dwell;
  const ramp=line.ramp;
  const end=line.run-moving;
  const v=speed*clamp(Math.min(moving,end)/ramp);
  const x=moving<0 ? from.x : moving<ramp ? from.x+dir*v*moving/2 :
    end<ramp ? to.x-dir*v*end/2 : from.x+dir*speed*(moving-ramp/2);
  const open=ease(Math.min(local,line.dwell-local)/line.door);
  return {x,z:line.z,from,to,dir,v,open,closing:moving<0 && moving>=-line.door,depart:seconds-moving,arrival:seconds+end};
}
export type Passage=ReturnType<typeof passage>;
export const timetable={seconds:0};

export function hitsTrain(x:number,z:number,height:number,radius:number,train:Passage) {
  return height+radius>=line.rail && height<line.deck+3.04 &&
    Math.abs(x-train.x)<16.68+radius && Math.abs(z-train.z)<1.58+radius;
}

export function entry(p:Point) {
  return stops.find(s=>Math.abs(s.x-p.x)<3.18 && p.z>s.z+.95 && p.z<s.z+5.12);
}
export function other(s:Stop) {return stops[s===stops[0] ? 1:0];}
export function nextBoarding(s:Stop,seconds:number) {
  const t=passage(seconds);
  const start=t.depart-line.dwell;
  if(t.from===s && seconds<=t.depart-line.door) return Math.max(seconds,start+line.door);
  return start+(s===t.from ? cycle:leg)+line.door;
}

export type Transit={
  station:Stop; phase:"rising"|"platform"|"riding"|"arrived"|"descending";
  started:number; countdown:number; direction:number; speed:number;
  view:number; leave?:boolean;
  chatted?:number; reply?:string; until?:number;
};
