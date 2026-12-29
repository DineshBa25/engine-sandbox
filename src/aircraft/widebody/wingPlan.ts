import {span} from "./dimensions";
import type {V} from "../jet/shape";

export type Section=[number,number,number,number,number];
// The last rib sits inside the fence. Leave room for its rounded skin.
export const lastRib=span/2-.082;
// Span station, leading and trailing edge, chord datum and half-thickness.
export const sections:Section[]=[
  [2.3,21.2,46.6,4.15,1.58],[5.8,23.1,45,4.02,1.29],[11.4,26.2,43.74,4.89,1.06],
  [15,28.4,43.61,5.37,.93],[21.5,32.52,44.56,5.95,.66],
  [26,35.72,45.71,6.26,.52],[32,40.19,46.85,6.47,.36],
  [37.3,44.64,48.31,6.48,.203],[lastRib,47.03,49.2,6.37,.118]
];

export function section(z:number,table=sections):Section{
  const i=table.findIndex(s=>s[0]>=z);
  if(i===0)return table[0];
  if(i<0)return table[table.length-1];
  const a=table[i-1],b=table[i],t=(z-a[0])/(b[0]-a[0]);
  return a.map((v,j)=>v+t*(b[j]-v)) as Section;
}

export function skin(s:Section,u:number,side:number,face=1):V{
  const [z,x,end,y,t]=s;
  const thickness=t*(.026+2.56*Math.sqrt(u)*(1-u));
  return [x+u*(end-x),y+(.5-u)*t*.48+face*thickness,z*side];
}

export const travelScale=(z:number)=>1.31-.022*Math.abs(z);
export const trackDrop=.135,flapHinge=.832;
// The first part of the stroke adds chord. Camber continues to increase
// as the carriage slows towards the landing stop.
const strokeBias=.68;
export const initialStrokeRate=1+strokeBias;
export const fowler=(f:number)=>f*(1+strokeBias*(1-f));
export const flapSpans=[[5.86,11.72],[11.78,18.54],[18.6,26]] as const;
// Track 1 is at the root. Tracks 2–6 have external fairings. The second
// and third columns give the exposed tail length and final fairing angle.
export const flapTracks=[
  [6.24,0,0],[9.9,1.09,.45],[13.35,1.14,.46],[16.2,1.72,.47],[20.75,2.24,.48],[24.72,2.26,.51]
] as const;

// Leave a fixed carry-through section at the wing gear. The quadratic
// bend carries the leading edge, flaps, fences, pylons and engines together.
const rootSpan=7.7,beam=lastRib-rootSpan;
export const deflection=(z:number)=>(Math.max(0,Math.abs(z)-rootSpan)/beam)**2;
export const gradient=(z:number)=>Math.sign(z)*2*Math.sqrt(deflection(z))/beam;

// Treat distance along the unloaded spar as arc length. Its vertical
// derivative is sin(theta), so bending the spar draws the tip inboard.
// Rotate the section about its datum instead of shearing vertical parts.
export class WingBend{
  private readonly rise:number;
  private readonly slope:number;
  private readonly datum:number;
  private readonly arm:number;
  sin=0;
  cos=1;
  private offset=0;
  private spanwise:number;

  constructor(readonly station:number){
    this.rise=deflection(station);
    this.slope=gradient(station);
    this.datum=section(Math.abs(station))[3];
    this.arm=Math.sign(station)*Math.max(0,Math.abs(station)-rootSpan);
    this.spanwise=station;
  }
  set(tip:number){
    const sin=this.sin=Math.max(-1,Math.min(1,this.slope*tip));
    const q=sin*sin;
    this.cos=Math.sqrt(1-q);
    this.offset=tip*this.rise+this.datum*(1-this.cos);
    // Integral of 1 - sqrt(1 - sin²) along the quadratic beam,
    // expanded through sixth order in the local slope.
    this.spanwise=this.station-this.arm*q*(1/6+q*(1/40+q/112))+this.datum*sin;
    return this;
  }
  y(y:number){return this.offset+this.cos*y;}
  z(y:number){return this.spanwise-this.sin*y;}
}

// The model and the aeroacoustic sources use the same panel areas,
// positions and deflection limits. Stations run from the root outwards.
export const spoilerPanels=[[5.9,9.52],[9.58,13.38],[13.44,17.11],[17.17,20.56],
  [20.62,23.92],[23.98,26.96],[27.02,29.54],[29.60,31.94]].map(([a,b],i)=>{
    const [z,lead,end,y,t]=section((a+b)/2);
    const chord=(end-lead)*(.714-.542);
    return {a,b,index:i+1,limit:i<2 ? .76:.91,x:lead+.628*(end-lead),y:y+.69*t,z,chord,area:chord*(b-a)};
  });
