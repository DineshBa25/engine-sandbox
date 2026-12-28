import {pierZ} from "./causeway";
import type {Block,Passenger,Point} from "./arrivals";

// Region in the same frame as the B2 walker. Flat promenades meet the
// timber landing without a step, with gaps at the street and pier mouths.
export const dock={x:-924.7,z:pierZ};
export const overlook={x:-752,z:pierZ};
export const wharfStalls:Block[]=[];
export const wharfSeats:Block[]=[];
export const wharfTrees:Block[]=[];
export const wharfLights:Block[]=[];
for(const side of [-1,1]){
  for(let j=0;j<(side>0 ? 6:2);j++){
    const z=pierZ+side*(34+j*25);
    wharfStalls.push([-903,z,10.8,16]);
    wharfSeats.push([-892,z,.77,3.4]);
    wharfTrees.push([-918,z,2.32,2.32]);
    wharfLights.push([-924,z+9,.34,.34]);
  }
  for(let j=0;j<7;j++){
    wharfSeats.push([-877+19*j,pierZ+side*10.5,3.4,.77]);
    wharfLights.push([side<0 && j===5 ? -774:-874+19*j,pierZ+side*14.55,.38,.38]);
  }
}
export const canopyFeet:Block[]=[];
for(const x of [-876,-858,-840,-822])for(const side of [-1,1])
  canopyFeet.push([x,pierZ+side*6,.49,.49]);
// Bay Roasters shares the footprint of the fourth market stall. All shop
// dimensions below are relative to its centre, with +X towards the water.
export const roasters=wharfStalls[3];
const [cx,cz,width,depth]=roasters;
export const cafeDoor={x:cx-width/2,z:cz};
export const doorstep={x:cafeDoor.x-1.62,z:cz};
export const counter={x:cx-2.08,z:cz};
export const waterView={x:cx+3.68,z:cz};
export const bar:Block=[-.28,0,1.72,5.7];
export const shelf:Block=[4.86,0,.77,10.2];
export const booths:Block[]=[],stools:Block[]=[],plants:Block[]=[];
const fittings:Block[]=[bar,shelf,[width/2-.1,0,.2,depth]];
for(const s of [-1,1]){
  fittings.push([0,s*(depth/2-.1),width,.2],[-width/2+.1,s*4.65,.2,6.7]);
  for(const x of [-2.6,1.55])booths.push([x,s*6.49,2.83,2.62]);
  for(const z of [1.55,3.4])stools.push([3.98,s*z,.45,.45]);
  plants.push([4.42,s*6.84,.81,.81],[-4.51,s*4.38,.69,.69]);
}
export const indoors=(p:Point)=>Math.abs(p.x-cx)<width/2 && Math.abs(p.z-cz)<depth/2;
export const serving=(p:Passenger)=>p.coffee==="carrying" || p.coffee==="served" ? waterView:counter;
export function atCoffee(p:Passenger){
  const end=serving(p);
  return p.shore && !p.ride && Math.hypot(p.x-end.x,p.z-end.z)<.82;
}
export function useCoffee(p:Passenger){
  if(!atCoffee(p) || p.target || p.phase!=="walking")return;
  if(p.coffee==="empty")p.coffee="brewing";
  else if(p.coffee==="ready")p.coffee="carrying";
  else if(p.coffee==="carrying")p.coffee="served";
  else if(p.coffee==="served"){
    p.coffee="empty";
    p.brew=0;
  }
}
const furniture=[...fittings,...booths,...stools,...plants].map<Block>(([x,z,w,d])=>[x+cx,z+cz,w,d]);
const fixed=[...wharfStalls.filter(stall=>stall!==roasters),...furniture,...wharfSeats,...wharfTrees,...wharfLights,...canopyFeet];
// Index padded footprints once. The sign guide probes clearances on the
// half-metre grid and along each shortcut, as well as on every footstep.
const cells=new Map<number,Block[]>();
const tile=(n:number)=>Math.floor(n/6);
for(const block of fixed){
  const [x,z,w,d]=block;
  for(let i=tile(x-w/2-.37);i<=tile(x+w/2+.37);i++)
    for(let j=tile(z-d/2-.37);j<=tile(z+d/2+.37);j++){
      const key=i*128+j;
      const group=cells.get(key);
      if(group)group.push(block);
      else cells.set(key,[block]);
    }
}
export function onPier(x:number,z:number){
  if(x< -927.3 || x> -748.32 || z<pierZ-79 || z>pierZ+179)return false;
  if(x> -882 && Math.abs(z-pierZ)>16.52)return false;
  const blocks=cells.get(tile(x)*128+tile(z));
  if(!blocks)return true;
  for(const [a,b,l,w] of blocks)
    if(Math.abs(x-a)<l/2+.37 && Math.abs(z-b)<w/2+.37)return false;
  return true;
}
