import type {Point,Pose} from "../plan";
import {atStadium,gate,pitch} from "../ballpark/shootout";
import {ramp,surveyCabins} from "../highlands/landing/quays";
import {jetty} from "../highlands/landing/cruise";
import {lodge,groundAt} from "../highlands/route";
import {homesteads,waterButt} from "../aviation/farmGround";
import {forecourt} from "../crown/visit";
import {entrance} from "../motors/lot";
import {garageStops,terraceStops} from "../parking/sites";
import {stops} from "../rail/line";
import {approach,type Address} from "./addresses";

export const cabins=surveyCabins().map(c=>({...c,ramp:ramp(c)}));
export type Cabin=typeof cabins[number];

export function pierHeight(c:Cabin,x:number,z:number) {
  const d=Math.abs(z-c.z);
  if(x>=c.x-5.94 && x<c.x-3.81 && d<4.13)return c.y;
  if(x>=c.tip-.87 && x<=c.tip+1.393 && d<3.07 && (d<.76 || Math.abs(x-c.tip-.403)>.58))return 9.448;
  if(d>.647 || x>c.x-5.94)return;
  for(let i=1;i<c.ramp.length;i++){
    const a=c.ramp[i-1],b=c.ramp[i];
    if(x>=b.x)return b.y+(a.y-b.y)*(x-b.x)/(a.x-b.x);
  }
}

export function stadiumHeight(x:number,z:number){
  const u=x-pitch.x,v=Math.abs(z-pitch.z);
  if(Math.abs(u)>56.8 || v>32.49)return;
  if(v<=24.38){
    if(v<4.04 && Math.abs(u)>47.61 && Math.abs(u)<50.05)return;
    return Math.abs(u)>51.2 ? 0:pitch.y;
  }
  const aisle=6.26+12.6*Math.round((u-6.26)/12.6);
  if(Math.abs(aisle)>56 || Math.abs(u-aisle)>.334)return;
  return Math.min(6.77,Math.max(pitch.y,1.17+(v-25.57)*.7/.86));
}

export type Trip={name:string;entry:Pose;address?:Address};
const jettyStep=approach(jetty.x-9,jetty.z+.94,-Math.PI/2,jetty.y);
const [orchard,ridge]=homesteads;
export const landmarks:Trip[]=[
  {name:"The Glasshouse",entry:approach(lodge.x-10,lodge.z+1.9,-Math.PI/2,groundAt(lodge.x,lodge.z))},
  {name:"Lake Alder / Cabin shuttle",entry:jettyStep},
  {name:"Alder FC / Gate 04",entry:approach(gate.x,gate.z+1.48,0)},
  {name:"Crown Center / Observation lift",entry:approach(forecourt.x,forecourt.z,0)},
  {name:"Alder Motors / Showroom",entry:approach(entrance.x,entrance.z+2,0)},
  {name:"Orchard Farm / South Inlet",entry:approach(orchard.x,orchard.z-17,Math.PI,orchard.level)},
  // Stand on the flagstones just beyond the tap, looking down the path.
  {name:"Alder Ridge Farm / Rose Walk",entry:approach(ridge.x+waterButt.x,
    ridge.z+(waterButt.z+1.82)*ridge.side,ridge.side<0 ? 0:Math.PI,ridge.level)},
  ...stops.map(s=>({name:s.name+" station",entry:approach(s.x,s.z+4.32,0)})),
  ...[...garageStops,...terraceStops].map(s=>({name:s.name+" / Parking",
    entry:{...s,height:groundAt(s.x,s.z),pitch:0,bank:0}})),
];
export function byFerry(p:Pose) {
  return Math.abs(p.height-jetty.y)<.5 && Math.hypot(p.x-jettyStep.x,p.z-jettyStep.z)<4.9;
}
export const byField=(p:Pose)=>atStadium(p) && p.height<.32;

// Distance-limited substeps also handle diagonals and slow frames on stairs.
export function advance(p:Pose,keys:Set<string>,dt:number,at:(x:number,z:number)=>number|undefined){
  const down=(k:string)=>Number(keys.has(k));
  p.heading+=dt*1.8*(down("arrowright")-down("arrowleft"));
  const f=down("w")+down("arrowup")-down("s")-down("arrowdown"),r=down("d")-down("a");
  if(!f && !r)return;
  const distance=(keys.has("shift") ? 4.6:2.35)*Math.min(.16,dt)/Math.hypot(f,r);
  const c=Math.cos(p.heading),s=Math.sin(p.heading);
  const n=Math.max(1,Math.ceil(distance*Math.hypot(f,r)/.098));
  const dx=distance*(-f*c+r*s)/n,dz=distance*(-f*s-r*c)/n;
  for(let i=0;i<n;i++){
    const y=at(p.x+dx,p.z);
    if(y!==undefined){p.x+=dx;p.height=y;}
    const h=at(p.x,p.z+dz);
    if(h!==undefined){p.z+=dz;p.height=h;}
  }
}

export function choices(p:Point,all:Address[],query:string,shuttle=false){
  const q=query.trim().toLowerCase();
  const list:Trip[]=shuttle ? []:landmarks.slice();
  for(const a of all){
    if(shuttle && a.levels[0].use!=="cabin")continue;
    if(q && !(a.name+" "+a.number).toLowerCase().includes(q) &&
      !a.levels.some(f=>(f.use+" "+f.title).toLowerCase().includes(q)))continue;
    list.push({name:a.name,entry:a.entry,address:a});
  }
  const d=(t:Trip)=>(p.x-t.entry.x)**2+(p.z-t.entry.z)**2;
  return list.filter(t=>t.address||t.name.toLowerCase().includes(q)).sort((a,b)=>d(a)-d(b));
}
