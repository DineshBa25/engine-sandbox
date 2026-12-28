import {pierZ} from "./causeway";
import type {Block} from "./arrivals";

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
    wharfLights.push([-874+19*j,pierZ+side*14.55,.38,.38]);
  }
}
export const canopyFeet:Block[]=[];
for(const x of [-876,-858,-840,-822])for(const side of [-1,1])
  canopyFeet.push([x,pierZ+side*6,.49,.49]);
const fixed=[...wharfStalls,...wharfSeats,...wharfTrees,...wharfLights,...canopyFeet];
export function onPier(x:number,z:number){
  if(x< -927.3 || x> -748.32 || z<pierZ-79 || z>pierZ+179)return false;
  if(x> -882 && Math.abs(z-pierZ)>16.52)return false;
  for(const [a,b,l,w] of fixed)
    if(Math.abs(x-a)<l/2+.37 && Math.abs(z-b)<w/2+.37)return false;
  return true;
}
