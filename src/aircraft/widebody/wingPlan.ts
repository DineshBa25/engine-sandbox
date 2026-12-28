import {span} from "./dimensions";

export type Section=[number,number,number,number,number];
// Span station, leading and trailing edge, chord datum and half-thickness.
export const sections:Section[]=[
  [2.3,21.2,46.6,4.15,1.58],[5.8,23.1,45,4.02,1.29],[11.4,26.2,43.74,4.89,1.06],
  [15,28.4,43.61,5.37,.93],[21.5,32.52,44.56,5.95,.66],
  [26,35.72,45.71,6.26,.52],[32,40.19,46.85,6.47,.36],
  [37.3,44.64,48.31,6.48,.203],[span/2,47.03,49.2,6.37,.118]
];

export function section(z:number,table=sections):Section{
  const i=table.findIndex(s=>s[0]>=z);
  if(i===0)return table[0];
  if(i<0)return table[table.length-1];
  const a=table[i-1],b=table[i],t=(z-a[0])/(b[0]-a[0]);
  return a.map((v,j)=>v+t*(b[j]-v)) as Section;
}

// Leave a fixed carry-through section at the wing gear. The quadratic
// bend carries the leading edge, flaps, fences, pylons and engines together.
const rootSpan=7.7,beam=span/2-rootSpan;
export const deflection=(z:number)=>(Math.max(0,Math.abs(z)-rootSpan)/beam)**2;
export const gradient=(z:number)=>Math.sign(z)*2*Math.sqrt(deflection(z))/beam;

// The model and the aeroacoustic sources use the same panel areas,
// positions and deflection limits. Stations run from the root outwards.
export const spoilerPanels=[[5.9,9.52],[9.58,13.38],[13.44,17.11],[17.17,20.56],
  [20.62,23.92],[23.98,26.96],[27.02,29.54],[29.60,31.94]].map(([a,b],i)=>{
    const [z,lead,end,y,t]=section((a+b)/2);
    const chord=(end-lead)*(.714-.542);
    return {a,b,index:i+1,limit:i<2 ? .76:.91,x:lead+.628*(end-lead),y:y+.69*t,z,chord,area:chord*(b-a)};
  });
