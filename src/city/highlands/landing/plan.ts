// Metres from the front hall. The flights keep a continuous walking
// surface, with a level rest at every change of pitch.
export const stair={start:46.8,z:-17.78,half:1.49,flights:5,steps:20,length:9.6,rest:1.85,fall:3.456};
const pitch=stair.length+stair.rest;
export const pier={start:stair.start+(stair.flights-1)*pitch+stair.length,edge:114,half:6.78,tip:125.2,neck:1.65,
  level:-stair.flights*stair.fall};
export const platform={x:111.35,z:10.4,half:7.5,walk:1.318};
export const flightStart=(i:number)=>stair.start+i*pitch;
export function terraceHeight(x:number) {
  if(x<=stair.start)return 0;
  if(x>=pier.start)return pier.level;
  const i=Math.floor((x-stair.start)/pitch);
  return -stair.fall*(i+Math.min(1,(x-flightStart(i))/stair.length));
}
export function onLanding(x:number,z:number) {
  if(x<stair.start-2 || x>pier.tip)return false;
  if(Math.abs(x-platform.x)<platform.walk && z>stair.z && z<platform.z-4.59)return true;
  const half=x<pier.start ? stair.half:x>pier.edge ? pier.neck:pier.half;
  return Math.abs(z-stair.z)<half;
}
